import { db, initSchema, resetData } from './db.js';

initSchema();
resetData();

const clinics = [
  {
    id: 'clinic-orchard',
    name: 'Nuri Family Clinic @ Orchard',
    address: '391 Orchard Rd, #05-12 Ngee Ann City, Singapore 238873',
    area: 'Orchard',
    lat: 1.3039, lng: 103.8318,
    phone: '+65 6733 1010',
    opening_hours: { mon_fri: '08:30–20:00', sat: '09:00–17:00', sun: '09:00–13:00' },
    specialties: ['General Practice', 'Chronic Disease', 'Health Screening', 'Vaccination'],
    insurers: ['AIA', 'Great Eastern', 'Prudential', 'NTUC Income', 'Integrated Shield'],
    rating: 4.8, review_count: 1243,
    image: 'orchard',
  },
  {
    id: 'clinic-tampines',
    name: 'Nuri Family Clinic @ Tampines',
    address: '10 Tampines Central 1, #02-08 Tampines One, Singapore 529536',
    area: 'Tampines',
    lat: 1.3536, lng: 103.9448,
    phone: '+65 6788 2020',
    opening_hours: { mon_fri: '08:00–21:00', sat: '08:00–18:00', sun: '09:00–14:00' },
    specialties: ['General Practice', 'Paediatrics', 'Women’s Health', 'Minor Surgery'],
    insurers: ['AIA', 'Great Eastern', 'AXA', 'Integrated Shield'],
    rating: 4.7, review_count: 986,
    image: 'tampines',
  },
  {
    id: 'clinic-jurong',
    name: 'Nuri Family Clinic @ Jurong East',
    address: '50 Jurong Gateway Rd, #03-15 JEM, Singapore 608549',
    area: 'Jurong East',
    lat: 1.3331, lng: 103.7429,
    phone: '+65 6566 3030',
    opening_hours: { mon_fri: '08:30–20:00', sat: '09:00–17:00', sun: 'Closed' },
    specialties: ['General Practice', 'Geriatric Care', 'Chronic Disease', 'Wound Care'],
    insurers: ['Prudential', 'NTUC Income', 'AXA', 'Integrated Shield'],
    rating: 4.6, review_count: 742,
    image: 'jurong',
  },
  {
    id: 'clinic-bishan',
    name: 'Nuri Family Clinic @ Bishan',
    address: '9 Bishan Place, #04-02 Junction 8, Singapore 579837',
    area: 'Bishan',
    lat: 1.3509, lng: 103.8486,
    phone: '+65 6355 4040',
    opening_hours: { mon_fri: '09:00–19:00', sat: '09:00–15:00', sun: 'Closed' },
    specialties: ['General Practice', 'Paediatrics', 'Travel Medicine', 'Vaccination'],
    insurers: ['AIA', 'Great Eastern', 'Prudential', 'Integrated Shield'],
    rating: 4.9, review_count: 1502,
    image: 'bishan',
  },
];

const doctors = [
  { id: 'doc-tan', clinic_id: 'clinic-orchard', name: 'Dr. Rachel Tan', specialty: 'Family Physician' },
  { id: 'doc-lim', clinic_id: 'clinic-orchard', name: 'Dr. Marcus Lim', specialty: 'Chronic Disease' },
  { id: 'doc-wong', clinic_id: 'clinic-tampines', name: 'Dr. Sarah Wong', specialty: 'Paediatrics' },
  { id: 'doc-kumar', clinic_id: 'clinic-tampines', name: 'Dr. Anand Kumar', specialty: 'Family Physician' },
  { id: 'doc-ng', clinic_id: 'clinic-jurong', name: 'Dr. Grace Ng', specialty: 'Geriatric Care' },
  { id: 'doc-chua', clinic_id: 'clinic-jurong', name: 'Dr. Daniel Chua', specialty: 'Family Physician' },
  { id: 'doc-goh', clinic_id: 'clinic-bishan', name: 'Dr. Emily Goh', specialty: 'Paediatrics' },
  { id: 'doc-raj', clinic_id: 'clinic-bishan', name: 'Dr. Priya Raj', specialty: 'Family Physician' },
];

// A family: primary account holder + dependents, plus a few unrelated patients for clinic queue realism.
const patients = [
  { id: 'pat-daniel', name: 'Daniel Ong', nric_masked: 'S••••567A', phone: '+65 9123 4567', email: 'daniel.ong@example.com', dob: '1985-04-12', gender: 'Male', is_dependent: 0, guardian_id: null, relationship: 'Self', avatar: 'daniel' },
  { id: 'pat-mary', name: 'Mary Ong', nric_masked: 'S••••221B', phone: '+65 9123 4568', email: 'daniel.ong@example.com', dob: '1952-09-03', gender: 'Female', is_dependent: 1, guardian_id: 'pat-daniel', relationship: 'Mother', avatar: 'mary' },
  { id: 'pat-ethan', name: 'Ethan Ong', nric_masked: 'T••••889C', phone: '+65 9123 4567', email: 'daniel.ong@example.com', dob: '2016-11-20', gender: 'Male', is_dependent: 1, guardian_id: 'pat-daniel', relationship: 'Son', avatar: 'ethan' },
  { id: 'pat-sophie', name: 'Sophie Ong', nric_masked: 'T••••102D', phone: '+65 9123 4567', email: 'daniel.ong@example.com', dob: '2019-02-14', gender: 'Female', is_dependent: 1, guardian_id: 'pat-daniel', relationship: 'Daughter', avatar: 'sophie' },
  // Walk-in / other patients (populate clinic queue)
  { id: 'pat-john', name: 'John Lee', nric_masked: 'S••••334E', phone: '+65 9880 1122', email: 'john.lee@example.com', dob: '1978-06-30', gender: 'Male', is_dependent: 0, guardian_id: null, relationship: 'Self', avatar: 'john' },
  { id: 'pat-aisha', name: 'Aisha Rahman', nric_masked: 'S••••771F', phone: '+65 9770 8899', email: 'aisha.r@example.com', dob: '1990-12-05', gender: 'Female', is_dependent: 0, guardian_id: null, relationship: 'Self', avatar: 'aisha' },
  { id: 'pat-wei', name: 'Tan Wei Ming', nric_masked: 'S••••448G', phone: '+65 9665 4433', email: 'weiming@example.com', dob: '1965-03-18', gender: 'Male', is_dependent: 0, guardian_id: null, relationship: 'Self', avatar: 'wei' },
];

const insClinic = db.prepare(`INSERT INTO clinics (id,name,address,area,lat,lng,phone,opening_hours,specialties,insurers,rating,review_count,image)
  VALUES (@id,@name,@address,@area,@lat,@lng,@phone,@opening_hours,@specialties,@insurers,@rating,@review_count,@image)`);
for (const c of clinics) {
  insClinic.run({ ...c, opening_hours: JSON.stringify(c.opening_hours), specialties: JSON.stringify(c.specialties), insurers: JSON.stringify(c.insurers) });
}

const insDoc = db.prepare(`INSERT INTO doctors (id,clinic_id,name,specialty,photo) VALUES (@id,@clinic_id,@name,@specialty,@photo)`);
for (const d of doctors) insDoc.run({ photo: null, ...d });

// Patient-reported + demographic profile (patient-editable fields + blood type / language).
const PROFILE = {
  'pat-daniel': {
    blood_type: 'O+', preferred_language: 'English / Mandarin',
    allergies: ['Penicillin (rash)'],
    conditions: ['High cholesterol', 'Borderline hypertension'],
    current_meds: ['Atorvastatin 20mg nightly', 'Amlodipine 5mg morning'],
    emergency_contact: { name: 'Mary Ong', relationship: 'Mother', phone: '+65 9123 4568' },
  },
  'pat-mary': {
    blood_type: 'A+', preferred_language: 'Mandarin / Hokkien',
    allergies: ['Sulfa drugs'],
    conditions: ['Type 2 Diabetes', 'Hypertension'],
    current_meds: ['Metformin 850mg twice daily', 'Lisinopril 10mg daily', 'Aspirin 100mg daily'],
    emergency_contact: { name: 'Daniel Ong', relationship: 'Son', phone: '+65 9123 4567' },
  },
  'pat-ethan': {
    blood_type: 'O+', preferred_language: 'English',
    allergies: ['None known'], conditions: ['Asthma (mild, well-controlled)'],
    current_meds: ['Salbutamol inhaler PRN'],
    emergency_contact: { name: 'Daniel Ong', relationship: 'Father', phone: '+65 9123 4567' },
  },
};
const insPat = db.prepare(`INSERT INTO patients
  (id,name,nric_masked,phone,email,dob,gender,is_dependent,guardian_id,relationship,avatar,blood_type,preferred_language,allergies,conditions,current_meds,emergency_contact)
  VALUES (@id,@name,@nric_masked,@phone,@email,@dob,@gender,@is_dependent,@guardian_id,@relationship,@avatar,@blood_type,@preferred_language,@allergies,@conditions,@current_meds,@emergency_contact)`);
for (const p of patients) {
  const prof = PROFILE[p.id] || {};
  insPat.run({
    ...p,
    blood_type: prof.blood_type || null,
    preferred_language: prof.preferred_language || 'English',
    allergies: JSON.stringify(prof.allergies || []),
    conditions: JSON.stringify(prof.conditions || []),
    current_meds: JSON.stringify(prof.current_meds || []),
    emergency_contact: JSON.stringify(prof.emergency_contact || null),
  });
}

// ---- Seed today's appointments + a live queue at the Orchard clinic ----
function todayAt(h, m) {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}
const insAppt = db.prepare(`INSERT INTO appointments
  (id,clinic_id,doctor_id,patient_id,booked_by_patient_id,type,reason,scheduled_at,queue_number,status,checked_in_at,called_at,started_at,completed_at)
  VALUES (@id,@clinic_id,@doctor_id,@patient_id,@booked_by_patient_id,@type,@reason,@scheduled_at,@queue_number,@status,@checked_in_at,@called_at,@started_at,@completed_at)`);

const seedAppts = [
  // Completed earlier today
  { id: 'appt-1', clinic_id: 'clinic-orchard', doctor_id: 'doc-tan', patient_id: 'pat-wei', booked_by_patient_id: 'pat-wei', type: 'appointment', reason: 'Hypertension review', scheduled_at: todayAt(9, 0), queue_number: 1, status: 'completed', checked_in_at: todayAt(8, 55), called_at: todayAt(9, 2), started_at: todayAt(9, 3), completed_at: todayAt(9, 20) },
  // In consultation now
  { id: 'appt-2', clinic_id: 'clinic-orchard', doctor_id: 'doc-tan', patient_id: 'pat-john', booked_by_patient_id: 'pat-john', type: 'walkin', reason: 'Cough & fever', scheduled_at: todayAt(9, 30), queue_number: 2, status: 'in_consultation', checked_in_at: todayAt(9, 25), called_at: todayAt(9, 32), started_at: todayAt(9, 34), completed_at: null },
  // Waiting
  { id: 'appt-3', clinic_id: 'clinic-orchard', doctor_id: 'doc-tan', patient_id: 'pat-aisha', booked_by_patient_id: 'pat-aisha', type: 'appointment', reason: 'Migraine follow-up', scheduled_at: todayAt(10, 0), queue_number: 3, status: 'checked_in', checked_in_at: todayAt(9, 50), called_at: null, started_at: null, completed_at: null },
  { id: 'appt-4', clinic_id: 'clinic-orchard', doctor_id: 'doc-lim', patient_id: 'pat-mary', booked_by_patient_id: 'pat-daniel', type: 'appointment', reason: 'Diabetes review', scheduled_at: todayAt(10, 15), queue_number: 4, status: 'checked_in', checked_in_at: todayAt(10, 5), called_at: null, started_at: null, completed_at: null },
  // Booked but not yet checked in (upcoming for the demo patient family)
  { id: 'appt-5', clinic_id: 'clinic-orchard', doctor_id: 'doc-tan', patient_id: 'pat-daniel', booked_by_patient_id: 'pat-daniel', type: 'appointment', reason: 'Annual health screening', scheduled_at: todayAt(11, 0), queue_number: null, status: 'booked', checked_in_at: null, called_at: null, started_at: null, completed_at: null },
  { id: 'appt-6', clinic_id: 'clinic-bishan', doctor_id: 'doc-goh', patient_id: 'pat-ethan', booked_by_patient_id: 'pat-daniel', type: 'appointment', reason: 'Childhood vaccination (MMR)', scheduled_at: todayAt(15, 30), queue_number: null, status: 'booked', checked_in_at: null, called_at: null, started_at: null, completed_at: null },
];
for (const a of seedAppts) insAppt.run(a);

// ---- Seed clinical history (encounters, vitals, prescriptions, documents) ----
function daysAgoISO(n, h = 10, m = 30) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}
function daysAheadDate(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

const insEnc = db.prepare(`INSERT INTO encounters
  (id,appointment_id,patient_id,clinic_id,doctor_id,visit_date,subjective,objective,assessment,plan,diagnosis,follow_up_plan,follow_up_date,status,created_at,updated_at)
  VALUES (@id,@appointment_id,@patient_id,@clinic_id,@doctor_id,@visit_date,@subjective,@objective,@assessment,@plan,@diagnosis,@follow_up_plan,@follow_up_date,'final',@visit_date,@visit_date)`);
const insVital = db.prepare(`INSERT INTO vitals
  (id,patient_id,encounter_id,recorded_by,bp_systolic,bp_diastolic,heart_rate,temperature,spo2,resp_rate,height_cm,weight_kg,bmi,pain_score,recorded_at)
  VALUES (@id,@patient_id,@encounter_id,@recorded_by,@bp_systolic,@bp_diastolic,@heart_rate,@temperature,@spo2,@resp_rate,@height_cm,@weight_kg,@bmi,@pain_score,@recorded_at)`);
const insRx = db.prepare(`INSERT INTO prescriptions
  (id,patient_id,encounter_id,clinic_id,doctor_id,drug_name,dose,frequency,duration,instructions,refills,status,created_at)
  VALUES (@id,@patient_id,@encounter_id,@clinic_id,@doctor_id,@drug_name,@dose,@frequency,@duration,@instructions,@refills,@status,@created_at)`);
const insDocm = db.prepare(`INSERT INTO documents
  (id,patient_id,encounter_id,clinic_id,type,title,detail,issued_by,issued_at)
  VALUES (@id,@patient_id,@encounter_id,@clinic_id,@type,@title,@detail,@issued_by,@issued_at)`);

const bmi = (w, h) => +(w / ((h / 100) ** 2)).toFixed(1);

// Daniel — URTI visit 21 days ago
insEnc.run({ id: 'enc-d1', appointment_id: null, patient_id: 'pat-daniel', clinic_id: 'clinic-orchard', doctor_id: 'doc-tan', visit_date: daysAgoISO(21),
  subjective: 'Cough and sore throat x3 days. No fever. No breathlessness.',
  objective: 'Throat mildly injected. Chest clear. Temp 37.1°C. SpO2 99%.',
  assessment: 'Acute viral upper respiratory tract infection.',
  plan: 'Symptomatic treatment. Rest and hydration. Return if fever or breathlessness.',
  diagnosis: 'Acute URTI (J06.9)', follow_up_plan: 'PRN — return if not improving in 5 days', follow_up_date: null });
insVital.run({ id: 'vt-d1', patient_id: 'pat-daniel', encounter_id: 'enc-d1', recorded_by: 'clinic', bp_systolic: 128, bp_diastolic: 82, heart_rate: 76, temperature: 37.1, spo2: 99, resp_rate: 16, height_cm: 174, weight_kg: 78, bmi: bmi(78, 174), pain_score: 2, recorded_at: daysAgoISO(21) });
insRx.run({ id: 'rx-d1', patient_id: 'pat-daniel', encounter_id: 'enc-d1', clinic_id: 'clinic-orchard', doctor_id: 'doc-tan', drug_name: 'Atorvastatin', dose: '20 mg', frequency: 'Once daily at night', duration: 'Ongoing', instructions: 'Take with or without food, at night.', refills: 2, status: 'active', created_at: daysAgoISO(21) });
insRx.run({ id: 'rx-d2', patient_id: 'pat-daniel', encounter_id: 'enc-d1', clinic_id: 'clinic-orchard', doctor_id: 'doc-tan', drug_name: 'Amlodipine', dose: '5 mg', frequency: 'Once daily, morning', duration: 'Ongoing', instructions: 'For blood pressure. Take in the morning.', refills: 1, status: 'active', created_at: daysAgoISO(21) });
insDocm.run({ id: 'doc-d1', patient_id: 'pat-daniel', encounter_id: 'enc-d1', clinic_id: 'clinic-orchard', type: 'Medical Certificate', title: 'Medical certificate — 2 days', detail: 'Unfit for work for 2 days from date of consultation.', issued_by: 'Dr. Rachel Tan', issued_at: daysAgoISO(21) });

// Mary — diabetes review 35 days ago
insEnc.run({ id: 'enc-m1', appointment_id: null, patient_id: 'pat-mary', clinic_id: 'clinic-jurong', doctor_id: 'doc-ng', visit_date: daysAgoISO(35),
  subjective: 'Routine diabetes review. Reports good compliance. Occasional giddiness in the morning.',
  objective: 'BP 138/84. Weight stable. Feet: no ulcers, pulses intact. HbA1c 7.2%.',
  assessment: 'Type 2 Diabetes — fair control. Hypertension — adequately controlled.',
  plan: 'Continue Metformin. Reinforce diet + foot care. Refer for annual diabetic eye screening.',
  diagnosis: 'Type 2 Diabetes Mellitus (E11.9); Essential hypertension (I10)', follow_up_plan: 'Review in 3 months with repeat HbA1c', follow_up_date: daysAheadDate(55) });
insVital.run({ id: 'vt-m1', patient_id: 'pat-mary', encounter_id: 'enc-m1', recorded_by: 'clinic', bp_systolic: 138, bp_diastolic: 84, heart_rate: 72, temperature: 36.8, spo2: 98, resp_rate: 15, height_cm: 158, weight_kg: 62, bmi: bmi(62, 158), pain_score: 0, recorded_at: daysAgoISO(35) });
insRx.run({ id: 'rx-m1', patient_id: 'pat-mary', encounter_id: 'enc-m1', clinic_id: 'clinic-jurong', doctor_id: 'doc-ng', drug_name: 'Metformin', dose: '850 mg', frequency: 'Twice daily', duration: 'Ongoing', instructions: 'Take with meals to reduce stomach upset.', refills: 3, status: 'active', created_at: daysAgoISO(35) });
insRx.run({ id: 'rx-m2', patient_id: 'pat-mary', encounter_id: 'enc-m1', clinic_id: 'clinic-jurong', doctor_id: 'doc-ng', drug_name: 'Lisinopril', dose: '10 mg', frequency: 'Once daily', duration: 'Ongoing', instructions: 'For blood pressure.', refills: 2, status: 'active', created_at: daysAgoISO(35) });
insDocm.run({ id: 'doc-m1', patient_id: 'pat-mary', encounter_id: 'enc-m1', clinic_id: 'clinic-jurong', type: 'Referral Letter', title: 'Referral — Ophthalmology (diabetic eye screening)', detail: 'Kindly review for annual diabetic retinopathy screening.', issued_by: 'Dr. Grace Ng', issued_at: daysAgoISO(35) });

// A couple of patient-logged home vitals for Daniel (recorded_by patient)
insVital.run({ id: 'vt-dh1', patient_id: 'pat-daniel', encounter_id: null, recorded_by: 'patient', bp_systolic: 124, bp_diastolic: 79, heart_rate: 70, temperature: null, spo2: null, resp_rate: null, height_cm: null, weight_kg: 77.5, bmi: null, pain_score: null, recorded_at: daysAgoISO(3, 8, 0) });

// ---- Seed a couple of messages + notifications ----
const insMsg = db.prepare(`INSERT INTO messages (id,patient_id,clinic_id,sender,body,created_at,read_by_patient,read_by_clinic)
  VALUES (@id,@patient_id,@clinic_id,@sender,@body,@created_at,@read_by_patient,@read_by_clinic)`);
insMsg.run({ id: 'msg-1', patient_id: 'pat-daniel', clinic_id: 'clinic-orchard', sender: 'patient', body: 'Hi Dr Tan, should I take the statin with food?', created_at: daysAgoISO(1, 20, 40), read_by_patient: 1, read_by_clinic: 1 });
insMsg.run({ id: 'msg-2', patient_id: 'pat-daniel', clinic_id: 'clinic-orchard', sender: 'clinic', body: 'Hi Daniel, you can take it with or without food, but at night is best. Let us know if you notice any muscle aches.', created_at: daysAgoISO(1, 21, 5), read_by_patient: 1, read_by_clinic: 1 });

const insNotif = db.prepare(`INSERT INTO notifications (id,patient_id,kind,title,body,link,read,created_at)
  VALUES (@id,@patient_id,@kind,@title,@body,@link,@read,@created_at)`);
insNotif.run({ id: 'ntf-1', patient_id: 'pat-daniel', kind: 'Appointment', title: 'Upcoming health screening', body: 'Fast for 8 hours before your visit at Nuri @ Orchard.', link: '/patient/appointments', read: 0, created_at: daysAgoISO(0, 8, 0) });
insNotif.run({ id: 'ntf-2', patient_id: 'pat-daniel', kind: 'Medication', title: 'Refill reminder', body: 'Amlodipine has 1 refill left. Request a refill soon.', link: '/patient/medications', read: 0, created_at: daysAgoISO(1, 9, 0) });

console.log(`Seeded ${clinics.length} clinics, ${doctors.length} doctors, ${patients.length} patients, ${seedAppts.length} appointments, + clinical history.`);
console.log('Done.');
