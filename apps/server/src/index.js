import express from 'express';
import cors from 'cors';
import http from 'http';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import { Server } from 'socket.io';
import { nanoid } from 'nanoid';
import { db, initSchema } from './db.js';

initSchema();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const AVG_CONSULT_MIN = 12;

// ---------- serialization helpers ----------
function serializeClinic(c) {
  if (!c) return c;
  return {
    ...c,
    opening_hours: safeParse(c.opening_hours, {}),
    specialties: safeParse(c.specialties, []),
    insurers: safeParse(c.insurers, []),
  };
}
function safeParse(v, fallback) {
  try { return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}

function isoDate(iso) {
  return (iso || '').slice(0, 10);
}
function todayISODate() {
  return new Date().toISOString().slice(0, 10);
}

const ACTIVE_QUEUE_STATUSES = ['checked_in', 'called', 'in_consultation', 'completed', 'skipped'];

function getQueue(clinicId, date = todayISODate()) {
  const rows = db.prepare(
    `SELECT * FROM appointments WHERE clinic_id = ? ORDER BY COALESCE(queue_number, 9999), scheduled_at`
  ).all(clinicId);
  const forDate = rows.filter((r) => isoDate(r.scheduled_at) === date || isoDate(r.checked_in_at) === date);
  const enrich = (r) => {
    const patient = db.prepare('SELECT id,name,nric_masked,gender,dob,avatar,relationship FROM patients WHERE id = ?').get(r.patient_id);
    const doctor = r.doctor_id ? db.prepare('SELECT id,name,specialty FROM doctors WHERE id = ?').get(r.doctor_id) : null;
    return { ...r, patient, doctor };
  };
  const active = forDate.filter((r) => ACTIVE_QUEUE_STATUSES.includes(r.status)).map(enrich);
  const expected = forDate.filter((r) => r.status === 'booked').map(enrich);
  const waitingCount = active.filter((r) => r.status === 'checked_in').length;
  return {
    clinicId,
    date,
    active,
    expected,
    stats: {
      waiting: waitingCount,
      inConsultation: active.filter((r) => r.status === 'in_consultation').length,
      completed: active.filter((r) => r.status === 'completed').length,
      expected: expected.length,
      estimatedWaitMin: waitingCount * AVG_CONSULT_MIN,
    },
  };
}

function emitQueue(clinicId) {
  io.to(`clinic:${clinicId}`).emit('queue:updated', getQueue(clinicId));
}
function emitPatient(patientId) {
  if (!patientId) return;
  const appts = getPatientAppointments(patientId);
  io.to(`patient:${patientId}`).emit('appointment:updated', appts);
}

function getAppointment(id) {
  const r = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
  if (!r) return null;
  const clinic = serializeClinic(db.prepare('SELECT * FROM clinics WHERE id = ?').get(r.clinic_id));
  const doctor = r.doctor_id ? db.prepare('SELECT id,name,specialty FROM doctors WHERE id = ?').get(r.doctor_id) : null;
  const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(r.patient_id);
  // position in queue (how many checked_in ahead of this one)
  let position = null, estimatedWaitMin = null, nowServing = null;
  if (['checked_in', 'called', 'in_consultation'].includes(r.status)) {
    const q = getQueue(r.clinic_id, isoDate(r.checked_in_at || r.scheduled_at));
    const ahead = q.active.filter(
      (a) => a.doctor_id === r.doctor_id && a.queue_number < r.queue_number && ['checked_in', 'called', 'in_consultation'].includes(a.status)
    ).length;
    position = ahead + 1;
    estimatedWaitMin = ahead * AVG_CONSULT_MIN;
    if (r.status === 'in_consultation') {
      nowServing = r.queue_number;
    } else {
      const serving = q.active.find((a) => a.doctor_id === r.doctor_id && a.status === 'in_consultation');
      nowServing = serving ? serving.queue_number : null;
    }
  }
  return { ...r, clinic, doctor, patient, position, estimatedWaitMin, nowServing };
}

function getPatientAppointments(patientId) {
  // appointments where the patient IS the subject, or booked BY them (for dependents)
  const rows = db.prepare(
    `SELECT * FROM appointments WHERE patient_id = ? OR booked_by_patient_id = ? ORDER BY scheduled_at DESC`
  ).all(patientId, patientId);
  return rows.map((r) => getAppointment(r.id));
}

// ---------- routes ----------
app.get('/api/health', (req, res) => res.json({ ok: true }));

// ---------- feature flags ----------
// Each feature is ON by default; set FEATURE_<NAME>=off (or false/0/no) to disable.
// Toggle on Render via env vars + restart — no rebuild needed.
const TOGGLEABLE_FEATURES = ['insurance', 'emr', 'payments', 'messaging', 'medications', 'map', 'reports'];
function isOff(v) {
  return ['off', 'false', '0', 'no', 'disabled'].includes(String(v || '').trim().toLowerCase());
}
function getFeatures() {
  const features = {};
  for (const name of TOGGLEABLE_FEATURES) {
    const env = process.env[`FEATURE_${name.toUpperCase()}`];
    features[name] = env === undefined ? true : !isOff(env);
  }
  return features;
}
app.get('/api/config', (req, res) => {
  res.json({ features: getFeatures() });
});

app.get('/api/patients', (req, res) => {
  const rows = db.prepare('SELECT * FROM patients ORDER BY is_dependent, name').all();
  res.json(rows);
});

app.get('/api/clinics', (req, res) => {
  const { q, area, insurer } = req.query;
  let rows = db.prepare('SELECT * FROM clinics ORDER BY rating DESC').all().map(serializeClinic);
  if (q) {
    const needle = String(q).toLowerCase();
    rows = rows.filter((c) => c.name.toLowerCase().includes(needle) || c.area.toLowerCase().includes(needle) || c.specialties.some((s) => s.toLowerCase().includes(needle)));
  }
  if (area) rows = rows.filter((c) => c.area.toLowerCase() === String(area).toLowerCase());
  if (insurer) rows = rows.filter((c) => c.insurers.some((i) => i.toLowerCase().includes(String(insurer).toLowerCase())));
  // attach doctors
  rows = rows.map((c) => ({ ...c, doctors: db.prepare('SELECT id,name,specialty FROM doctors WHERE clinic_id = ?').all(c.id) }));
  res.json(rows);
});

app.get('/api/clinics/:id', (req, res) => {
  const c = serializeClinic(db.prepare('SELECT * FROM clinics WHERE id = ?').get(req.params.id));
  if (!c) return res.status(404).json({ error: 'Clinic not found' });
  c.doctors = db.prepare('SELECT id,name,specialty FROM doctors WHERE clinic_id = ?').all(c.id);
  res.json(c);
});

// Available slots for a clinic (optionally a doctor) on a date
app.get('/api/clinics/:id/slots', (req, res) => {
  const clinicId = req.params.id;
  const date = req.query.date || todayISODate();
  const doctorId = req.query.doctorId || null;
  const startHour = 8, endHour = 24, stepMin = 15;
  const slots = [];
  for (let h = startHour; h < endHour; h++) {
    for (let m = 0; m < 60; m += stepMin) {
      slots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
  }
  const booked = db.prepare(
    `SELECT scheduled_at, doctor_id FROM appointments WHERE clinic_id = ? AND status NOT IN ('cancelled','no_show')`
  ).all(clinicId).filter((a) => isoDate(a.scheduled_at) === date);
  const takenTimes = new Set(
    booked.filter((a) => !doctorId || a.doctor_id === doctorId).map((a) => a.scheduled_at.slice(11, 16))
  );
  // If "today", block slots already in the past
  const now = new Date();
  const isToday = date === todayISODate();
  const available = slots.map((t) => {
    const [hh, mm] = t.split(':').map(Number);
    const past = isToday && (hh < now.getHours() || (hh === now.getHours() && mm <= now.getMinutes()));
    return { time: t, available: !takenTimes.has(t) && !past };
  });
  res.json({ clinicId, date, doctorId, slots: available });
});

// Book an appointment
app.post('/api/appointments', (req, res) => {
  const { clinicId, doctorId, patientId, bookedByPatientId, date, time, reason, type } = req.body;
  if (!clinicId || !patientId || !date || !time) {
    return res.status(400).json({ error: 'clinicId, patientId, date and time are required' });
  }
  const scheduled_at = new Date(`${date}T${time}:00`).toISOString();
  const id = `appt-${nanoid(8)}`;
  db.prepare(
    `INSERT INTO appointments (id,clinic_id,doctor_id,patient_id,booked_by_patient_id,type,reason,scheduled_at,status)
     VALUES (?,?,?,?,?,?,?,?, 'booked')`
  ).run(id, clinicId, doctorId || null, patientId, bookedByPatientId || patientId, type || 'appointment', reason || '', scheduled_at);
  emitQueue(clinicId);
  emitPatient(patientId);
  emitPatient(bookedByPatientId);
  res.status(201).json(getAppointment(id));
});

// Patient appointments
app.get('/api/appointments', (req, res) => {
  const { patientId } = req.query;
  if (!patientId) return res.status(400).json({ error: 'patientId required' });
  res.json(getPatientAppointments(patientId));
});

app.get('/api/appointments/:id', (req, res) => {
  const a = getAppointment(req.params.id);
  if (!a) return res.status(404).json({ error: 'Appointment not found' });
  res.json(a);
});

// Check in -> assigns next queue number for the clinic that day
app.post('/api/appointments/:id/checkin', (req, res) => {
  const appt = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
  if (!appt) return res.status(404).json({ error: 'Appointment not found' });
  const date = isoDate(appt.scheduled_at);
  const maxRow = db.prepare(
    `SELECT MAX(queue_number) as maxNum FROM appointments WHERE clinic_id = ? AND queue_number IS NOT NULL`
  ).get(appt.clinic_id);
  const nextNum = (maxRow?.maxNum || 0) + 1;
  db.prepare(
    `UPDATE appointments SET status='checked_in', queue_number=?, checked_in_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`
  ).run(nextNum, appt.id);
  emitQueue(appt.clinic_id);
  emitPatient(appt.patient_id);
  emitPatient(appt.booked_by_patient_id);
  res.json(getAppointment(appt.id));
});

// Cancel
app.post('/api/appointments/:id/cancel', (req, res) => {
  const appt = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
  if (!appt) return res.status(404).json({ error: 'Appointment not found' });
  db.prepare(`UPDATE appointments SET status='cancelled' WHERE id=?`).run(appt.id);
  emitQueue(appt.clinic_id);
  emitPatient(appt.patient_id);
  emitPatient(appt.booked_by_patient_id);
  res.json(getAppointment(appt.id));
});

// Clinic queue actions: call / in_consultation / completed / skip / recall / no_show
const STATUS_TIMESTAMP = {
  called: 'called_at',
  in_consultation: 'started_at',
  completed: 'completed_at',
};
app.post('/api/appointments/:id/status', (req, res) => {
  const { status } = req.body;
  const valid = ['called', 'in_consultation', 'completed', 'skipped', 'no_show', 'checked_in'];
  if (!valid.includes(status)) return res.status(400).json({ error: `invalid status: ${status}` });
  const appt = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
  if (!appt) return res.status(404).json({ error: 'Appointment not found' });
  const tsField = STATUS_TIMESTAMP[status];
  if (tsField) {
    db.prepare(`UPDATE appointments SET status=?, ${tsField}=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`).run(status, appt.id);
  } else {
    db.prepare(`UPDATE appointments SET status=? WHERE id=?`).run(status, appt.id);
  }
  emitQueue(appt.clinic_id);
  emitPatient(appt.patient_id);
  emitPatient(appt.booked_by_patient_id);
  res.json(getAppointment(appt.id));
});

// Queue snapshot (REST)
app.get('/api/clinics/:id/queue', (req, res) => {
  res.json(getQueue(req.params.id, req.query.date || todayISODate()));
});

// Register a walk-in directly at the clinic (creates + checks in)
app.post('/api/clinics/:id/walkin', (req, res) => {
  const clinicId = req.params.id;
  const { patientId, doctorId, reason } = req.body;
  if (!patientId) return res.status(400).json({ error: 'patientId required' });
  const id = `appt-${nanoid(8)}`;
  const scheduled_at = new Date().toISOString();
  const maxRow = db.prepare(`SELECT MAX(queue_number) as maxNum FROM appointments WHERE clinic_id = ? AND queue_number IS NOT NULL`).get(clinicId);
  const nextNum = (maxRow?.maxNum || 0) + 1;
  db.prepare(
    `INSERT INTO appointments (id,clinic_id,doctor_id,patient_id,booked_by_patient_id,type,reason,scheduled_at,queue_number,status,checked_in_at)
     VALUES (?,?,?,?,?, 'walkin', ?, ?, ?, 'checked_in', strftime('%Y-%m-%dT%H:%M:%fZ','now'))`
  ).run(id, clinicId, doctorId || null, patientId, patientId, reason || 'Walk-in', scheduled_at, nextNum);
  emitQueue(clinicId);
  emitPatient(patientId);
  res.status(201).json(getAppointment(id));
});

// ======================================================================
//  EMR · Prescriptions · Vitals · Documents · Messages · Notifications
// ======================================================================

function serializePatient(p) {
  if (!p) return p;
  return {
    ...p,
    allergies: safeParse(p.allergies, []),
    conditions: safeParse(p.conditions, []),
    current_meds: safeParse(p.current_meds, []),
    emergency_contact: safeParse(p.emergency_contact, null),
  };
}

function getEncounter(id) {
  const enc = db.prepare('SELECT * FROM encounters WHERE id = ?').get(id);
  if (!enc) return null;
  const doctor = enc.doctor_id ? db.prepare('SELECT id,name,specialty FROM doctors WHERE id = ?').get(enc.doctor_id) : null;
  const clinic = enc.clinic_id ? db.prepare('SELECT id,name FROM clinics WHERE id = ?').get(enc.clinic_id) : null;
  const vitals = db.prepare('SELECT * FROM vitals WHERE encounter_id = ?').all(id);
  const prescriptions = db.prepare('SELECT * FROM prescriptions WHERE encounter_id = ?').all(id);
  const documents = db.prepare('SELECT * FROM documents WHERE encounter_id = ?').all(id);
  return { ...enc, doctor, clinic, vitals, prescriptions, documents };
}

function getEMR(patientId) {
  const patient = serializePatient(db.prepare('SELECT * FROM patients WHERE id = ?').get(patientId));
  if (!patient) return null;
  const encRows = db.prepare('SELECT * FROM encounters WHERE patient_id = ? ORDER BY visit_date DESC').all(patientId);
  const encounters = encRows.map((e) => getEncounter(e.id));
  const vitals = db.prepare('SELECT * FROM vitals WHERE patient_id = ? ORDER BY recorded_at DESC').all(patientId);
  const prescriptions = db.prepare('SELECT * FROM prescriptions WHERE patient_id = ? ORDER BY created_at DESC').all(patientId).map((rx) => {
    const doctor = rx.doctor_id ? db.prepare('SELECT name FROM doctors WHERE id = ?').get(rx.doctor_id) : null;
    const clinic = rx.clinic_id ? db.prepare('SELECT name FROM clinics WHERE id = ?').get(rx.clinic_id) : null;
    return { ...rx, doctorName: doctor?.name || null, clinicName: clinic?.name || null };
  });
  const documents = db.prepare('SELECT * FROM documents WHERE patient_id = ? ORDER BY issued_at DESC').all(patientId);
  const today = todayISODate();
  const followUps = encRows
    .filter((e) => e.follow_up_date && e.follow_up_date >= today)
    .map((e) => ({ encounterId: e.id, date: e.follow_up_date, plan: e.follow_up_plan, clinic_id: e.clinic_id }));
  return { patient, encounters, vitals, prescriptions, documents, followUps };
}

function emitEMR(patientId) {
  if (!patientId) return;
  const emr = getEMR(patientId);
  io.to(`patient:${patientId}`).emit('emr:updated', emr);
}

function createNotification(patientId, kind, title, body, link) {
  if (!patientId) return null;
  const id = `ntf-${nanoid(8)}`;
  db.prepare(`INSERT INTO notifications (id,patient_id,kind,title,body,link,read) VALUES (?,?,?,?,?,?,0)`)
    .run(id, patientId, kind, title, body, link || null);
  const row = db.prepare('SELECT * FROM notifications WHERE id = ?').get(id);
  io.to(`patient:${patientId}`).emit('notification:new', row);
  return row;
}

function getMessages(patientId, clinicId) {
  return db.prepare('SELECT * FROM messages WHERE patient_id = ? AND clinic_id = ? ORDER BY created_at').all(patientId, clinicId);
}

// ---- Patient (single, serialized) + EMR bundle ----
app.get('/api/patients/:id', (req, res) => {
  const p = serializePatient(db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id));
  if (!p) return res.status(404).json({ error: 'Patient not found' });
  res.json(p);
});

app.get('/api/patients/:id/emr', (req, res) => {
  const emr = getEMR(req.params.id);
  if (!emr) return res.status(404).json({ error: 'Patient not found' });
  res.json(emr);
});

// Patient-reported fields (patient-editable)
app.put('/api/patients/:id/reported', (req, res) => {
  const p = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Patient not found' });
  const { allergies, conditions, current_meds, emergency_contact, blood_type, preferred_language } = req.body;
  const sets = [], vals = [];
  const setJson = (col, v) => { sets.push(`${col} = ?`); vals.push(JSON.stringify(v)); };
  const setStr = (col, v) => { sets.push(`${col} = ?`); vals.push(v); };
  if (allergies !== undefined) setJson('allergies', allergies);
  if (conditions !== undefined) setJson('conditions', conditions);
  if (current_meds !== undefined) setJson('current_meds', current_meds);
  if (emergency_contact !== undefined) setJson('emergency_contact', emergency_contact);
  if (blood_type !== undefined) setStr('blood_type', blood_type);
  if (preferred_language !== undefined) setStr('preferred_language', preferred_language);
  if (sets.length) {
    db.prepare(`UPDATE patients SET ${sets.join(', ')} WHERE id = ?`).run(...vals, p.id);
  }
  emitEMR(p.id);
  res.json(serializePatient(db.prepare('SELECT * FROM patients WHERE id = ?').get(p.id)));
});

// Log vitals (patient home vitals default; clinic can pass recorded_by 'clinic')
app.post('/api/patients/:id/vitals', (req, res) => {
  const p = db.prepare('SELECT id FROM patients WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Patient not found' });
  const b = req.body || {};
  const id = `vt-${nanoid(8)}`;
  const height = b.height_cm ?? null, weight = b.weight_kg ?? null;
  const computedBmi = b.bmi ?? (height && weight ? +(weight / ((height / 100) ** 2)).toFixed(1) : null);
  db.prepare(`INSERT INTO vitals
    (id,patient_id,encounter_id,recorded_by,bp_systolic,bp_diastolic,heart_rate,temperature,spo2,resp_rate,height_cm,weight_kg,bmi,pain_score,recorded_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))`).run(
    id, p.id, b.encounter_id || null, b.recorded_by || 'patient',
    b.bp_systolic ?? null, b.bp_diastolic ?? null, b.heart_rate ?? null, b.temperature ?? null,
    b.spo2 ?? null, b.resp_rate ?? null, height, weight, computedBmi, b.pain_score ?? null
  );
  emitEMR(p.id);
  res.status(201).json(db.prepare('SELECT * FROM vitals WHERE id = ?').get(id));
});

// ---- Encounters: the "complete consultation" write ----
app.post('/api/encounters', (req, res) => {
  const b = req.body || {};
  if (!b.patientId) return res.status(400).json({ error: 'patientId required' });
  const id = `enc-${nanoid(8)}`;
  const visitDate = new Date().toISOString();
  db.prepare(`INSERT INTO encounters
    (id,appointment_id,patient_id,clinic_id,doctor_id,visit_date,subjective,objective,assessment,plan,diagnosis,follow_up_plan,follow_up_date,status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?, 'final')`).run(
    id, b.appointmentId || null, b.patientId, b.clinicId || null, b.doctorId || null, visitDate,
    b.subjective || '', b.objective || '', b.assessment || '', b.plan || '', b.diagnosis || '',
    b.followUpPlan || '', b.followUpDate || null
  );

  // nested vitals
  if (b.vitals && Object.values(b.vitals).some((v) => v !== null && v !== '' && v !== undefined)) {
    const v = b.vitals;
    const vid = `vt-${nanoid(8)}`;
    const bmiVal = v.bmi ?? (v.height_cm && v.weight_kg ? +(v.weight_kg / ((v.height_cm / 100) ** 2)).toFixed(1) : null);
    db.prepare(`INSERT INTO vitals (id,patient_id,encounter_id,recorded_by,bp_systolic,bp_diastolic,heart_rate,temperature,spo2,resp_rate,height_cm,weight_kg,bmi,pain_score,recorded_at)
      VALUES (?,?,?, 'clinic', ?,?,?,?,?,?,?,?,?,?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))`).run(
      vid, b.patientId, id, v.bp_systolic ?? null, v.bp_diastolic ?? null, v.heart_rate ?? null,
      v.temperature ?? null, v.spo2 ?? null, v.resp_rate ?? null, v.height_cm ?? null, v.weight_kg ?? null, bmiVal, v.pain_score ?? null
    );
  }

  // nested prescriptions
  const rxStmt = db.prepare(`INSERT INTO prescriptions (id,patient_id,encounter_id,clinic_id,doctor_id,drug_name,dose,frequency,duration,instructions,refills,status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?, 'active')`);
  for (const rx of b.prescriptions || []) {
    if (!rx.drug_name) continue;
    rxStmt.run(`rx-${nanoid(8)}`, b.patientId, id, b.clinicId || null, b.doctorId || null,
      rx.drug_name, rx.dose || '', rx.frequency || '', rx.duration || '', rx.instructions || '', rx.refills ?? 0);
  }

  // nested documents
  const docStmt = db.prepare(`INSERT INTO documents (id,patient_id,encounter_id,clinic_id,type,title,detail,issued_by)
    VALUES (?,?,?,?,?,?,?,?)`);
  for (const d of b.documents || []) {
    if (!d.title && !d.type) continue;
    docStmt.run(`doc-${nanoid(8)}`, b.patientId, id, b.clinicId || null, d.type || 'Document', d.title || d.type, d.detail || '', d.issued_by || 'Clinic');
  }

  // finalize the appointment (marks visit completed + advances queue)
  if (b.appointmentId && b.finalize !== false) {
    const appt = db.prepare('SELECT * FROM appointments WHERE id = ?').get(b.appointmentId);
    if (appt) {
      db.prepare(`UPDATE appointments SET status='completed', completed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`).run(appt.id);
      emitQueue(appt.clinic_id);
      emitPatient(appt.patient_id);
      emitPatient(appt.booked_by_patient_id);
    }
  }

  // notifications to the patient
  createNotification(b.patientId, 'Records', 'Visit summary ready', 'Your consultation notes and records are now available.', '/patient/records');
  for (const rx of b.prescriptions || []) {
    if (rx.drug_name) createNotification(b.patientId, 'Medication', 'New prescription', `${rx.drug_name} ${rx.dose || ''} — ${rx.frequency || ''}`.trim(), '/patient/medications');
  }
  if (b.followUpDate) {
    createNotification(b.patientId, 'Follow-up', 'Follow-up scheduled', `${b.followUpPlan || 'Follow-up visit'} on ${b.followUpDate}.`, '/patient/appointments');
  }

  emitEMR(b.patientId);
  res.status(201).json(getEncounter(id));
});

app.get('/api/encounters/:id', (req, res) => {
  const e = getEncounter(req.params.id);
  if (!e) return res.status(404).json({ error: 'Encounter not found' });
  res.json(e);
});

app.put('/api/encounters/:id', (req, res) => {
  const e = db.prepare('SELECT * FROM encounters WHERE id = ?').get(req.params.id);
  if (!e) return res.status(404).json({ error: 'Encounter not found' });
  const b = req.body || {};
  const fields = ['subjective', 'objective', 'assessment', 'plan', 'diagnosis', 'follow_up_plan', 'follow_up_date'];
  const sets = [], vals = [];
  for (const f of fields) {
    const key = f === 'follow_up_plan' ? 'followUpPlan' : f === 'follow_up_date' ? 'followUpDate' : f;
    if (b[key] !== undefined) { sets.push(`${f} = ?`); vals.push(b[key]); }
  }
  if (sets.length) db.prepare(`UPDATE encounters SET ${sets.join(', ')}, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`).run(...vals, e.id);
  emitEMR(e.patient_id);
  res.json(getEncounter(e.id));
});

// ---- Prescriptions ----
app.post('/api/prescriptions', (req, res) => {
  const b = req.body || {};
  if (!b.patientId || !b.drug_name) return res.status(400).json({ error: 'patientId and drug_name required' });
  const id = `rx-${nanoid(8)}`;
  db.prepare(`INSERT INTO prescriptions (id,patient_id,encounter_id,clinic_id,doctor_id,drug_name,dose,frequency,duration,instructions,refills,status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?, 'active')`).run(
    id, b.patientId, b.encounterId || null, b.clinicId || null, b.doctorId || null,
    b.drug_name, b.dose || '', b.frequency || '', b.duration || '', b.instructions || '', b.refills ?? 0);
  createNotification(b.patientId, 'Medication', 'New prescription', `${b.drug_name} ${b.dose || ''}`.trim(), '/patient/medications');
  emitEMR(b.patientId);
  res.status(201).json(db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(id));
});

app.post('/api/prescriptions/:id/refill-request', (req, res) => {
  const rx = db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(req.params.id);
  if (!rx) return res.status(404).json({ error: 'Prescription not found' });
  db.prepare(`UPDATE prescriptions SET refill_requested=1 WHERE id=?`).run(rx.id);
  createNotification(rx.patient_id, 'Medication', 'Refill requested', `Your refill request for ${rx.drug_name} has been sent to the clinic.`, '/patient/medications');
  emitEMR(rx.patient_id);
  res.json(db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(rx.id));
});

app.post('/api/prescriptions/:id/refill', (req, res) => {
  const rx = db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(req.params.id);
  if (!rx) return res.status(404).json({ error: 'Prescription not found' });
  const newRefills = (rx.refills || 0) + (req.body?.add ?? 1);
  db.prepare(`UPDATE prescriptions SET refill_requested=0, refills=? WHERE id=?`).run(newRefills, rx.id);
  createNotification(rx.patient_id, 'Medication', 'Refill approved', `${rx.drug_name} refill approved. You may collect it at the clinic.`, '/patient/medications');
  emitEMR(rx.patient_id);
  res.json(db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(rx.id));
});

// ---- Documents ----
app.post('/api/documents', (req, res) => {
  const b = req.body || {};
  if (!b.patientId) return res.status(400).json({ error: 'patientId required' });
  const id = `doc-${nanoid(8)}`;
  db.prepare(`INSERT INTO documents (id,patient_id,encounter_id,clinic_id,type,title,detail,issued_by) VALUES (?,?,?,?,?,?,?,?)`)
    .run(id, b.patientId, b.encounterId || null, b.clinicId || null, b.type || 'Document', b.title || b.type, b.detail || '', b.issued_by || 'Clinic');
  createNotification(b.patientId, 'Records', 'New document', `${b.title || b.type} is available in your records.`, '/patient/records');
  emitEMR(b.patientId);
  res.status(201).json(db.prepare('SELECT * FROM documents WHERE id = ?').get(id));
});

// ---- Messages (Ask My Clinic) ----
app.get('/api/messages', (req, res) => {
  const { patientId, clinicId } = req.query;
  if (!patientId || !clinicId) return res.status(400).json({ error: 'patientId and clinicId required' });
  // mark read for the reader
  if (req.query.as === 'patient') db.prepare(`UPDATE messages SET read_by_patient=1 WHERE patient_id=? AND clinic_id=?`).run(patientId, clinicId);
  if (req.query.as === 'clinic') db.prepare(`UPDATE messages SET read_by_clinic=1 WHERE patient_id=? AND clinic_id=?`).run(patientId, clinicId);
  res.json(getMessages(patientId, clinicId));
});

// Thread lists
app.get('/api/messages/threads', (req, res) => {
  const { patientId, clinicId } = req.query;
  if (patientId) {
    const rows = db.prepare(`SELECT DISTINCT clinic_id FROM messages WHERE patient_id = ?`).all(patientId);
    const threads = rows.map((r) => {
      const clinic = db.prepare('SELECT id,name FROM clinics WHERE id = ?').get(r.clinic_id);
      const last = db.prepare('SELECT * FROM messages WHERE patient_id=? AND clinic_id=? ORDER BY created_at DESC LIMIT 1').get(patientId, r.clinic_id);
      const unread = db.prepare('SELECT COUNT(*) c FROM messages WHERE patient_id=? AND clinic_id=? AND sender=\'clinic\' AND read_by_patient=0').get(patientId, r.clinic_id).c;
      return { clinic, last, unread };
    });
    return res.json(threads);
  }
  if (clinicId) {
    const rows = db.prepare(`SELECT DISTINCT patient_id FROM messages WHERE clinic_id = ?`).all(clinicId);
    const threads = rows.map((r) => {
      const patient = db.prepare('SELECT id,name,avatar,dob,nric_masked FROM patients WHERE id = ?').get(r.patient_id);
      const last = db.prepare('SELECT * FROM messages WHERE patient_id=? AND clinic_id=? ORDER BY created_at DESC LIMIT 1').get(r.patient_id, clinicId);
      const unread = db.prepare('SELECT COUNT(*) c FROM messages WHERE patient_id=? AND clinic_id=? AND sender=\'patient\' AND read_by_clinic=0').get(r.patient_id, clinicId).c;
      return { patient, last, unread };
    });
    return res.json(threads);
  }
  res.status(400).json({ error: 'patientId or clinicId required' });
});

app.post('/api/messages', (req, res) => {
  const { patientId, clinicId, sender, body } = req.body || {};
  if (!patientId || !clinicId || !sender || !body) return res.status(400).json({ error: 'patientId, clinicId, sender, body required' });
  const id = `msg-${nanoid(8)}`;
  const read_by_patient = sender === 'patient' ? 1 : 0;
  const read_by_clinic = sender === 'clinic' ? 1 : 0;
  db.prepare(`INSERT INTO messages (id,patient_id,clinic_id,sender,body,read_by_patient,read_by_clinic) VALUES (?,?,?,?,?,?,?)`)
    .run(id, patientId, clinicId, sender, body, read_by_patient, read_by_clinic);
  const msg = db.prepare('SELECT * FROM messages WHERE id = ?').get(id);
  io.to(`patient:${patientId}`).emit('message:new', msg);
  io.to(`clinic:${clinicId}`).emit('message:new', msg);
  if (sender === 'clinic') {
    const clinic = db.prepare('SELECT name FROM clinics WHERE id = ?').get(clinicId);
    createNotification(patientId, 'Message', `New message from ${clinic?.name || 'your clinic'}`, body.slice(0, 80), '/patient/messages');
  }
  res.status(201).json(msg);
});

// ---- Notifications ----
app.get('/api/notifications', (req, res) => {
  const { patientId } = req.query;
  if (!patientId) return res.status(400).json({ error: 'patientId required' });
  res.json(db.prepare('SELECT * FROM notifications WHERE patient_id = ? ORDER BY created_at DESC').all(patientId));
});
app.post('/api/notifications/:id/read', (req, res) => {
  db.prepare('UPDATE notifications SET read=1 WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});
app.post('/api/notifications/read-all', (req, res) => {
  const { patientId } = req.body || {};
  if (!patientId) return res.status(400).json({ error: 'patientId required' });
  db.prepare('UPDATE notifications SET read=1 WHERE patient_id=?').run(patientId);
  res.json({ ok: true });
});

// ---------- socket.io ----------
io.on('connection', (socket) => {
  socket.on('join:clinic', (clinicId) => {
    socket.join(`clinic:${clinicId}`);
    socket.emit('queue:updated', getQueue(clinicId));
  });
  socket.on('join:patient', (patientId) => {
    socket.join(`patient:${patientId}`);
    socket.emit('appointment:updated', getPatientAppointments(patientId));
  });
  socket.on('leave:clinic', (clinicId) => socket.leave(`clinic:${clinicId}`));
  socket.on('leave:patient', (patientId) => socket.leave(`patient:${patientId}`));
});

// ---------- serve the built web app (single-origin, no vite/proxy needed) ----------
function resolveWebDist() {
  if (process.env.NURI_WEB_DIST) return process.env.NURI_WEB_DIST;
  let here;
  try { here = dirname(fileURLToPath(import.meta.url)); } catch { here = process.cwd(); }
  // works from src/ (../../web/dist) and from bundled dist/ (../../web/dist)
  const candidates = [
    join(here, '..', '..', 'web', 'dist'),
    join(process.cwd(), 'apps', 'web', 'dist'),
  ];
  return candidates.find((p) => fs.existsSync(join(p, 'index.html')));
}
const WEB_DIST = resolveWebDist();
if (WEB_DIST) {
  app.use(express.static(WEB_DIST));
  // SPA fallback for client-side routes (anything not /api or /socket.io)
  app.get(/^(?!\/(api|socket\.io)).*/, (req, res) => {
    res.sendFile(join(WEB_DIST, 'index.html'));
  });
}

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Nuri Care server listening on http://localhost:${PORT}`);
  if (WEB_DIST) console.log(`  Web app served from ${WEB_DIST}`);
  else console.log('  (web build not found — run: npm run build)');
});
