import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Loader2, Phone, Mail, Languages, ShieldAlert, HeartPulse,
  User, Stethoscope, Activity, Pill, FlaskConical, Scan, Syringe,
  FileText, History, AlertTriangle, Cigarette, Wine, Users,
  CalendarDays, Download, Droplet, Printer, Plus, Trash2, Save, X, Check,
} from 'lucide-react';
import { Card, Avatar, Badge, MockBadge } from '../ui';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';
import { useApp } from '../lib/store';
import type { EMR, Encounter, Vital, Prescription, Appointment } from '../lib/types';
import { age, fmtDate, fmtDateLong, fmtTime } from '../lib/format';

/* Demo-only data for tabs we did not make functional (labs/imaging/immunisations/audit). */
const DEMO = {
  labs: [
    { panel: 'Lipid Panel', test: 'Total Cholesterol', value: '5.6', unit: 'mmol/L', ref: '<5.2', flag: 'H', date: '', status: 'Completed' },
    { panel: 'Lipid Panel', test: 'LDL', value: '3.6', unit: 'mmol/L', ref: '<3.4', flag: 'H', date: '', status: 'Completed' },
    { panel: 'Lipid Panel', test: 'HDL', value: '1.2', unit: 'mmol/L', ref: '>1.0', flag: 'N', date: '', status: 'Completed' },
    { panel: 'Full Blood Count', test: 'Haemoglobin', value: '14.8', unit: 'g/dL', ref: '13–17', flag: 'N', date: '', status: 'Completed' },
    { panel: 'Renal Panel', test: 'Creatinine', value: '—', unit: 'µmol/L', ref: '65–125', flag: 'N', date: '', status: 'Pending' },
  ],
  imaging: [
    { modality: 'X-Ray', study: 'Chest PA', date: '', doctor: 'Dr. Rachel Tan', impression: 'Clear lung fields. No focal consolidation.' },
    { modality: 'ECG', study: '12-lead ECG', date: '', doctor: 'Dr. Marcus Lim', impression: 'Sinus rhythm. No acute changes.' },
  ],
  immunisations: [
    { vaccine: 'Influenza (2025/26)', date: '', dose: 'Annual', status: 'Given' },
    { vaccine: 'COVID-19 booster', date: '', dose: 'Bivalent', status: 'Given' },
    { vaccine: 'Tdap', date: '', dose: '10-yearly', status: 'Due' },
  ],
};

const TABS = [
  'Overview', 'Medical Summary', 'Encounters', 'Vitals', 'Medications',
  'Labs', 'Imaging', 'Immunisations', 'Documents', 'Follow-ups', 'Audit Trail',
] as const;
type Tab = typeof TABS[number];

export default function PatientEMR() {
  const { id } = useParams();
  const { activeClinicId } = useApp();
  const [emr, setEmr] = useState<EMR | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [tab, setTab] = useState<Tab>('Overview');
  const [appt, setAppt] = useState<Appointment | null>(null);
  const [consultOpen, setConsultOpen] = useState(false);

  const load = () => {
    if (!id) return;
    api.emr(id).then(setEmr).catch(() => setNotFound(true));
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  // live EMR + find an in-consultation appointment for this patient at this clinic
  useEffect(() => {
    if (!id) return;
    const s = getSocket();
    s.emit('join:patient', id);
    const onEmr = (next: EMR) => { if (next.patient?.id === id) setEmr(next); };
    s.on('emr:updated', onEmr);
    api.appointments(id).then((appts) => {
      const active = appts.find((a) => a.status === 'in_consultation' && a.clinic_id === activeClinicId)
        || appts.find((a) => a.status === 'in_consultation');
      setAppt(active || null);
    });
    return () => { s.off('emr:updated', onEmr); };
  }, [id, activeClinicId]);

  if (notFound) {
    return (
      <Card className="max-w-md mx-auto mt-10 text-center">
        <div className="text-navy-deep font-bold">Patient not found</div>
        <Link to="/clinic/patients" className="btn-primary btn-sm mt-3 inline-flex">Back to patients</Link>
      </Card>
    );
  }
  if (!emr) return <div className="py-20 text-center text-slate-400"><Loader2 className="h-5 w-5 animate-spin inline" /> Loading record…</div>;

  const p = emr.patient;
  const latestVital = emr.vitals[0];
  const activeMeds = emr.prescriptions.filter((rx) => rx.status === 'active');

  return (
    <div>
      <Link to="/clinic/patients" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy mb-3"><ArrowLeft className="h-4 w-4" /> All patients</Link>

      {/* Patient banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 sticky top-0 z-10">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <Avatar name={p.name} seed={p.id} size={56} />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-extrabold text-navy-deep">{p.name}</h1>
                {p.blood_type && <Badge className="bg-rose-50 text-rose-600 border-rose-200"><Droplet className="h-3 w-3" /> {p.blood_type}</Badge>}
              </div>
              <div className="text-sm text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                <span>{age(p.dob)}y · {p.gender}</span>
                <span>DOB {fmtDate(p.dob)}</span>
                <span>NRIC {p.nric_masked}</span>
                <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {p.phone}</span>
                <span className="inline-flex items-center gap-1"><Languages className="h-3.5 w-3.5" /> {p.preferred_language || 'English'}</span>
              </div>
              {/* risk alerts from real allergies */}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {(p.allergies || []).filter((a) => a && !/^none/i.test(a)).map((a) => (
                  <Badge key={a} className="bg-rose-50 text-rose-700 border-rose-200"><ShieldAlert className="h-3 w-3" /> Allergy: {a}</Badge>
                ))}
                {(p.conditions || []).map((c) => (
                  <Badge key={c} className="bg-amber-50 text-amber-700 border-amber-200"><AlertTriangle className="h-3 w-3" /> {c}</Badge>
                ))}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="btn-outline btn-sm"><Printer className="h-4 w-4" /> Print</button>
            {appt ? (
              <button className="btn-primary btn-sm" onClick={() => setConsultOpen(true)}><Stethoscope className="h-4 w-4" /> Start / edit consultation</button>
            ) : (
              <button className="btn-primary btn-sm" onClick={() => setConsultOpen(true)}><Plus className="h-4 w-4" /> New encounter</button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${tab === t ? 'bg-nuri-500 text-white' : 'bg-white border border-slate-200 text-navy/70 hover:border-nuri-300'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {tab === 'Overview' && <Overview emr={emr} />}
        {tab === 'Medical Summary' && <MedicalSummary emr={emr} />}
        {tab === 'Encounters' && <Encounters emr={emr} />}
        {tab === 'Vitals' && <Vitals emr={emr} latest={latestVital} />}
        {tab === 'Medications' && <Medications meds={activeMeds} past={emr.prescriptions.filter((rx) => rx.status !== 'active')} onApproveRefill={(rxId) => api.approveRefill(rxId)} />}
        {tab === 'Labs' && <DemoTable title="Laboratory results" note><LabsBody /></DemoTable>}
        {tab === 'Imaging' && <DemoTable title="Imaging & investigations" note><ImagingBody /></DemoTable>}
        {tab === 'Immunisations' && <DemoTable title="Immunisations" note><ImmBody /></DemoTable>}
        {tab === 'Documents' && <Documents emr={emr} />}
        {tab === 'Follow-ups' && <FollowUps emr={emr} />}
        {tab === 'Audit Trail' && <AuditTrail emr={emr} />}
      </div>

      {consultOpen && (
        <ConsultationEditor
          patientId={p.id}
          clinicId={activeClinicId}
          doctorId={appt?.doctor_id || null}
          appointmentId={appt?.id || null}
          onClose={() => setConsultOpen(false)}
          onSaved={() => { setConsultOpen(false); load(); }}
        />
      )}
    </div>
  );
}

/* ---------------- Tab bodies ---------------- */

function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-navy-deep">{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">{label}</div>
      <div className="text-navy-deep font-semibold">{value || '—'}</div>
    </div>
  );
}

function Overview({ emr }: { emr: EMR }) {
  const p = emr.patient;
  const ec = p.emergency_contact;
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <Section title="Personal details">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Full name" value={p.name} />
          <Field label="NRIC" value={p.nric_masked} />
          <Field label="Date of birth" value={`${fmtDate(p.dob)} (${age(p.dob)}y)`} />
          <Field label="Gender" value={p.gender} />
          <Field label="Phone" value={p.phone} />
          <Field label="Email" value={p.email} />
          <Field label="Blood type" value={p.blood_type} />
          <Field label="Preferred language" value={p.preferred_language} />
        </div>
      </Section>
      <Section title="Emergency contact">
        {ec ? (
          <div className="space-y-2">
            <Field label="Name" value={ec.name} />
            <Field label="Relationship" value={ec.relationship} />
            <Field label="Phone" value={<a href={`tel:${ec.phone}`} className="text-nuri-600">{ec.phone}</a>} />
          </div>
        ) : <div className="text-sm text-slate-400">No emergency contact on file.</div>}
      </Section>
    </div>
  );
}

function Chips({ items, empty }: { items?: string[]; empty: string }) {
  const list = (items || []).filter((x) => x && !/^none/i.test(x));
  if (!list.length) return <div className="text-sm text-slate-400">{empty}</div>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {list.map((x) => <span key={x} className="rounded-full bg-slate-100 text-navy-deep px-2.5 py-0.5 text-sm">{x}</span>)}
    </div>
  );
}

function MedicalSummary({ emr }: { emr: EMR }) {
  const p = emr.patient;
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <Section title="Allergies & drug allergies"><Chips items={p.allergies} empty="No known allergies." /></Section>
      <Section title="Active problems & chronic conditions"><Chips items={p.conditions} empty="No active problems recorded." /></Section>
      <Section title="Patient-reported medications"><Chips items={p.current_meds} empty="None reported." /></Section>
      <Section title="Social history">
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-navy/70"><Cigarette className="h-4 w-4" /> Smoking: Non-smoker</div>
          <div className="flex items-center gap-2 text-navy/70"><Wine className="h-4 w-4" /> Alcohol: Social</div>
          <div className="flex items-center gap-2 text-navy/70"><Users className="h-4 w-4" /> Family history: reviewed</div>
          <div className="text-xs text-slate-400 mt-1">Social/family history is demo data in this prototype.</div>
        </div>
      </Section>
    </div>
  );
}

function Encounters({ emr }: { emr: EMR }) {
  const [open, setOpen] = useState<string | null>(emr.encounters[0]?.id || null);
  if (!emr.encounters.length) return <Section title="Clinical encounters"><div className="text-sm text-slate-400">No encounters recorded yet. Start a consultation to add one.</div></Section>;
  return (
    <div className="space-y-3">
      {emr.encounters.map((e) => (
        <div key={e.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <button onClick={() => setOpen(open === e.id ? null : e.id)} className="w-full flex items-center justify-between p-4 text-left hover:bg-slate-50">
            <div>
              <div className="font-bold text-navy-deep">{e.diagnosis || 'Consultation'}</div>
              <div className="text-xs text-slate-500">{fmtDateLong(e.visit_date)} · {e.doctor?.name || 'Doctor'} · {e.clinic?.name || ''}</div>
            </div>
            <Badge className="bg-slate-100 text-slate-600 border-slate-200">{e.status}</Badge>
          </button>
          {open === e.id && (
            <div className="px-4 pb-4 space-y-3 border-t border-slate-100 pt-3">
              <SoapRow letter="S" label="Subjective" text={e.subjective} />
              <SoapRow letter="O" label="Objective" text={e.objective} />
              <SoapRow letter="A" label="Assessment" text={e.assessment} />
              <SoapRow letter="P" label="Plan" text={e.plan} />
              {e.prescriptions?.length > 0 && (
                <div className="pt-2">
                  <div className="text-xs font-bold uppercase text-slate-400 mb-1">Prescribed</div>
                  {e.prescriptions.map((rx) => <div key={rx.id} className="text-sm text-navy-deep">• {rx.drug_name} {rx.dose} — {rx.frequency} {rx.duration && `· ${rx.duration}`}</div>)}
                </div>
              )}
              {e.documents?.length > 0 && (
                <div className="pt-2">
                  <div className="text-xs font-bold uppercase text-slate-400 mb-1">Documents issued</div>
                  {e.documents.map((d) => <div key={d.id} className="text-sm text-navy-deep">• {d.type}: {d.title}</div>)}
                </div>
              )}
              {e.follow_up_date && <div className="text-sm text-nuri-700 font-semibold pt-1">Follow-up: {fmtDate(e.follow_up_date)} — {e.follow_up_plan}</div>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
function SoapRow({ letter, label, text }: { letter: string; label: string; text: string }) {
  return (
    <div className="flex gap-3">
      <span className="grid place-items-center h-7 w-7 rounded-lg bg-nuri-50 text-nuri-600 font-extrabold text-sm shrink-0">{letter}</span>
      <div>
        <div className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">{label}</div>
        <div className="text-sm text-navy-deep">{text || '—'}</div>
      </div>
    </div>
  );
}

function Vitals({ emr, latest }: { emr: EMR; latest?: Vital }) {
  return (
    <div className="space-y-4">
      {latest && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <VitalTile label="Blood pressure" value={latest.bp_systolic ? `${latest.bp_systolic}/${latest.bp_diastolic}` : '—'} unit="mmHg" />
          <VitalTile label="Heart rate" value={latest.heart_rate ?? '—'} unit="bpm" />
          <VitalTile label="Temp" value={latest.temperature ?? '—'} unit="°C" />
          <VitalTile label="SpO₂" value={latest.spo2 ?? '—'} unit="%" />
          <VitalTile label="Weight" value={latest.weight_kg ?? '—'} unit="kg" />
          <VitalTile label="BMI" value={latest.bmi ?? '—'} unit="" />
        </div>
      )}
      <Section title="Vitals history">
        {emr.vitals.length === 0 ? <div className="text-sm text-slate-400">No vitals recorded.</div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-slate-400 text-xs uppercase">
                <th className="py-2 pr-4">Date</th><th className="pr-4">Source</th><th className="pr-4">BP</th><th className="pr-4">HR</th><th className="pr-4">Temp</th><th className="pr-4">SpO₂</th><th className="pr-4">Weight</th><th className="pr-4">BMI</th>
              </tr></thead>
              <tbody>
                {emr.vitals.map((v) => (
                  <tr key={v.id} className="border-t border-slate-100">
                    <td className="py-2 pr-4 whitespace-nowrap">{fmtDate(v.recorded_at)}</td>
                    <td className="pr-4"><Badge className={v.recorded_by === 'patient' ? 'bg-nuri-50 text-nuri-700 border-nuri-200' : 'bg-slate-100 text-slate-600 border-slate-200'}>{v.recorded_by === 'patient' ? 'Home' : 'Clinic'}</Badge></td>
                    <td className="pr-4">{v.bp_systolic ? `${v.bp_systolic}/${v.bp_diastolic}` : '—'}</td>
                    <td className="pr-4">{v.heart_rate ?? '—'}</td>
                    <td className="pr-4">{v.temperature ?? '—'}</td>
                    <td className="pr-4">{v.spo2 ?? '—'}</td>
                    <td className="pr-4">{v.weight_kg ?? '—'}</td>
                    <td className="pr-4">{v.bmi ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}
function VitalTile({ label, value, unit }: { label: string; value: ReactNode; unit: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3">
      <div className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">{label}</div>
      <div className="text-xl font-extrabold text-navy-deep mt-0.5">{value} <span className="text-xs font-medium text-slate-400">{unit}</span></div>
    </div>
  );
}

function Medications({ meds, past, onApproveRefill }: { meds: Prescription[]; past: Prescription[]; onApproveRefill: (id: string) => void }) {
  return (
    <div className="space-y-4">
      <Section title="Current medications">
        {meds.length === 0 ? <div className="text-sm text-slate-400">No active medications.</div> : (
          <div className="space-y-2">
            {meds.map((rx) => (
              <div key={rx.id} className="flex items-center gap-3 border border-slate-100 rounded-xl p-3">
                <span className="grid place-items-center h-9 w-9 rounded-lg bg-nuri-50 text-nuri-600"><Pill className="h-4 w-4" /></span>
                <div className="flex-1">
                  <div className="font-semibold text-navy-deep">{rx.drug_name} <span className="text-slate-400 font-normal">{rx.dose}</span></div>
                  <div className="text-xs text-slate-500">{rx.frequency} · {rx.duration} · {rx.refills} refills left</div>
                  {rx.instructions && <div className="text-xs text-slate-400">{rx.instructions}</div>}
                </div>
                {rx.refill_requested ? (
                  <button onClick={() => onApproveRefill(rx.id)} className="btn-primary btn-sm">Approve refill</button>
                ) : <Badge className="bg-emerald-50 text-emerald-600 border-emerald-200">Active</Badge>}
              </div>
            ))}
          </div>
        )}
      </Section>
      {past.length > 0 && (
        <Section title="Past medications">
          {past.map((rx) => <div key={rx.id} className="text-sm text-navy/70">• {rx.drug_name} {rx.dose} — {rx.frequency}</div>)}
        </Section>
      )}
    </div>
  );
}

function Documents({ emr }: { emr: EMR }) {
  return (
    <Section title="Documents">
      {emr.documents.length === 0 ? <div className="text-sm text-slate-400">No documents issued.</div> : (
        <div className="space-y-2">
          {emr.documents.map((d) => (
            <div key={d.id} className="flex items-center gap-3 border border-slate-100 rounded-xl p-3">
              <span className="grid place-items-center h-9 w-9 rounded-lg bg-nuri-50 text-nuri-600"><FileText className="h-4 w-4" /></span>
              <div className="flex-1">
                <div className="font-semibold text-navy-deep">{d.title}</div>
                <div className="text-xs text-slate-500">{d.type} · {d.issued_by} · {fmtDate(d.issued_at)}</div>
              </div>
              <button className="btn-outline btn-sm"><Download className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

function FollowUps({ emr }: { emr: EMR }) {
  return (
    <Section title="Follow-up & continuous care">
      {emr.followUps.length === 0 ? <div className="text-sm text-slate-400">No upcoming follow-ups.</div> : (
        <div className="space-y-2">
          {emr.followUps.map((f) => (
            <div key={f.encounterId} className="flex items-center gap-3 border border-slate-100 rounded-xl p-3">
              <span className="grid place-items-center h-9 w-9 rounded-lg bg-nuri-50 text-nuri-600"><CalendarDays className="h-4 w-4" /></span>
              <div><div className="font-semibold text-navy-deep">{fmtDateLong(f.date)}</div><div className="text-xs text-slate-500">{f.plan}</div></div>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

function AuditTrail({ emr }: { emr: EMR }) {
  const events = [
    ...emr.encounters.map((e) => ({ at: e.visit_date, actor: e.doctor?.name || 'Clinic', action: `Encounter recorded — ${e.diagnosis || 'consultation'}` })),
    ...emr.prescriptions.map((rx) => ({ at: rx.created_at, actor: rx.doctorName || 'Clinic', action: `Prescribed ${rx.drug_name} ${rx.dose}` })),
    ...emr.documents.map((d) => ({ at: d.issued_at, actor: d.issued_by, action: `Issued ${d.type}: ${d.title}` })),
    ...emr.vitals.filter((v) => v.recorded_by === 'patient').map((v) => ({ at: v.recorded_at, actor: emr.patient.name, action: 'Logged home vitals' })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1));
  return (
    <Section title="Audit trail">
      <div className="space-y-3">
        {events.map((ev, i) => (
          <div key={i} className="flex gap-3">
            <span className="h-2 w-2 rounded-full bg-nuri-400 mt-1.5 shrink-0" />
            <div><div className="text-sm text-navy-deep">{ev.action}</div><div className="text-xs text-slate-400">{fmtDateLong(ev.at)} {fmtTime(ev.at)} · {ev.actor}</div></div>
          </div>
        ))}
      </div>
    </Section>
  );
}

/* Demo tables (labs/imaging/immunisations) */
function DemoTable({ title, children, note }: { title: string; children: ReactNode; note?: boolean }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-navy-deep">{title}</h3>
        {note && <MockBadge />}
      </div>
      {children}
    </div>
  );
}
function LabsBody() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-slate-400 text-xs uppercase"><th className="py-2 pr-4">Test</th><th className="pr-4">Value</th><th className="pr-4">Ref</th><th className="pr-4">Flag</th><th>Status</th></tr></thead>
        <tbody>
          {DEMO.labs.map((l, i) => (
            <tr key={i} className="border-t border-slate-100">
              <td className="py-2 pr-4">{l.test} <span className="text-slate-400">({l.panel})</span></td>
              <td className="pr-4">{l.value} {l.unit}</td><td className="pr-4">{l.ref}</td>
              <td className="pr-4"><span className={l.flag === 'H' ? 'text-rose-600 font-bold' : l.flag === 'L' ? 'text-amber-600 font-bold' : 'text-slate-400'}>{l.flag}</span></td>
              <td><Badge className={l.status === 'Pending' ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-slate-100 text-slate-500 border-slate-200'}>{l.status}</Badge></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function ImagingBody() {
  return <div className="space-y-2">{DEMO.imaging.map((im, i) => (
    <div key={i} className="flex items-center gap-3 border border-slate-100 rounded-xl p-3">
      <span className="grid place-items-center h-9 w-9 rounded-lg bg-nuri-50 text-nuri-600"><Scan className="h-4 w-4" /></span>
      <div><div className="font-semibold text-navy-deep">{im.modality} · {im.study}</div><div className="text-xs text-slate-500">{im.impression} — {im.doctor}</div></div>
    </div>
  ))}</div>;
}
function ImmBody() {
  return <div className="space-y-2">{DEMO.immunisations.map((v, i) => (
    <div key={i} className="flex items-center gap-3 border border-slate-100 rounded-xl p-3">
      <span className="grid place-items-center h-9 w-9 rounded-lg bg-nuri-50 text-nuri-600"><Syringe className="h-4 w-4" /></span>
      <div className="flex-1"><div className="font-semibold text-navy-deep">{v.vaccine}</div><div className="text-xs text-slate-500">{v.dose}</div></div>
      <Badge className={v.status === 'Given' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : v.status === 'Due' ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-rose-50 text-rose-600 border-rose-200'}>{v.status}</Badge>
    </div>
  ))}</div>;
}

/* ---------------- Consultation editor ---------------- */

interface RxDraft { drug_name: string; dose: string; frequency: string; duration: string; instructions: string; refills: number; }
interface DocDraft { type: string; title: string; detail: string; }

function ConsultationEditor({
  patientId, clinicId, doctorId, appointmentId, onClose, onSaved,
}: {
  patientId: string; clinicId: string; doctorId: string | null; appointmentId: string | null;
  onClose: () => void; onSaved: () => void;
}) {
  const [subjective, setSubjective] = useState('');
  const [objective, setObjective] = useState('');
  const [assessment, setAssessment] = useState('');
  const [plan, setPlan] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [followUpPlan, setFollowUpPlan] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [vitals, setVitals] = useState({ bp_systolic: '', bp_diastolic: '', heart_rate: '', temperature: '', spo2: '', weight_kg: '', height_cm: '' });
  const [rxs, setRxs] = useState<RxDraft[]>([]);
  const [docs, setDocs] = useState<DocDraft[]>([]);
  const [saving, setSaving] = useState(false);

  const setV = (k: keyof typeof vitals, val: string) => setVitals((s) => ({ ...s, [k]: val }));
  const numOrNull = (v: string) => (v === '' ? null : Number(v));

  const addRx = () => setRxs((r) => [...r, { drug_name: '', dose: '', frequency: '', duration: '', instructions: '', refills: 0 }]);
  const addDoc = (type: string) => setDocs((d) => [...d, { type, title: type === 'Medical Certificate' ? 'Medical certificate' : type, detail: '' }]);

  const save = async () => {
    setSaving(true);
    try {
      await api.createEncounter({
        appointmentId: appointmentId || undefined,
        patientId, clinicId, doctorId: doctorId || undefined,
        subjective, objective, assessment, plan, diagnosis,
        followUpPlan, followUpDate: followUpDate || null,
        vitals: {
          bp_systolic: numOrNull(vitals.bp_systolic), bp_diastolic: numOrNull(vitals.bp_diastolic),
          heart_rate: numOrNull(vitals.heart_rate), temperature: numOrNull(vitals.temperature),
          spo2: numOrNull(vitals.spo2), weight_kg: numOrNull(vitals.weight_kg), height_cm: numOrNull(vitals.height_cm),
        } as Partial<Vital>,
        prescriptions: rxs.filter((r) => r.drug_name),
        documents: docs.filter((d) => d.title || d.type),
        finalize: true,
      });
      onSaved();
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-40 bg-navy-deep/40 flex justify-end" onClick={onClose}>
      <div className="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-pop" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-3 flex items-center justify-between z-10">
          <div>
            <h2 className="text-lg font-extrabold text-navy-deep">Consultation</h2>
            <p className="text-xs text-slate-500">{appointmentId ? 'Completing this visit will notify the patient.' : 'Recording a new encounter.'}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
        </div>

        <div className="p-5 space-y-5">
          {/* SOAP */}
          <div className="space-y-3">
            <TextArea label="Subjective" value={subjective} onChange={setSubjective} placeholder="Presenting complaint, history…" />
            <TextArea label="Objective" value={objective} onChange={setObjective} placeholder="Examination findings…" />
            <TextArea label="Assessment" value={assessment} onChange={setAssessment} placeholder="Clinical impression…" />
            <TextArea label="Plan" value={plan} onChange={setPlan} placeholder="Management plan…" />
            <div>
              <label className="text-sm font-semibold text-navy-deep">Diagnosis</label>
              <input className="input mt-1" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="e.g. Acute URTI (J06.9)" />
            </div>
          </div>

          {/* Vitals */}
          <div>
            <div className="text-sm font-bold text-navy-deep mb-2">Vitals</div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              <MiniInput label="BP sys" value={vitals.bp_systolic} onChange={(v) => setV('bp_systolic', v)} />
              <MiniInput label="BP dia" value={vitals.bp_diastolic} onChange={(v) => setV('bp_diastolic', v)} />
              <MiniInput label="HR" value={vitals.heart_rate} onChange={(v) => setV('heart_rate', v)} />
              <MiniInput label="Temp" value={vitals.temperature} onChange={(v) => setV('temperature', v)} />
              <MiniInput label="SpO₂" value={vitals.spo2} onChange={(v) => setV('spo2', v)} />
              <MiniInput label="Weight" value={vitals.weight_kg} onChange={(v) => setV('weight_kg', v)} />
              <MiniInput label="Height" value={vitals.height_cm} onChange={(v) => setV('height_cm', v)} />
            </div>
          </div>

          {/* Prescriptions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-bold text-navy-deep">Prescriptions</div>
              <button onClick={addRx} className="btn-outline btn-sm"><Plus className="h-4 w-4" /> Add</button>
            </div>
            <div className="space-y-2">
              {rxs.map((rx, i) => (
                <div key={i} className="border border-slate-200 rounded-xl p-3 space-y-2">
                  <div className="flex gap-2">
                    <input className="input" placeholder="Drug name" value={rx.drug_name} onChange={(e) => setRxs((r) => r.map((x, j) => j === i ? { ...x, drug_name: e.target.value } : x))} />
                    <input className="input w-28" placeholder="Dose" value={rx.dose} onChange={(e) => setRxs((r) => r.map((x, j) => j === i ? { ...x, dose: e.target.value } : x))} />
                    <button onClick={() => setRxs((r) => r.filter((_, j) => j !== i))} className="text-rose-500 hover:text-rose-600 px-1"><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <div className="flex gap-2">
                    <input className="input" placeholder="Frequency (e.g. TDS)" value={rx.frequency} onChange={(e) => setRxs((r) => r.map((x, j) => j === i ? { ...x, frequency: e.target.value } : x))} />
                    <input className="input w-28" placeholder="Duration" value={rx.duration} onChange={(e) => setRxs((r) => r.map((x, j) => j === i ? { ...x, duration: e.target.value } : x))} />
                    <input className="input w-20" type="number" placeholder="Refills" value={rx.refills} onChange={(e) => setRxs((r) => r.map((x, j) => j === i ? { ...x, refills: Number(e.target.value) } : x))} />
                  </div>
                </div>
              ))}
              {rxs.length === 0 && <div className="text-sm text-slate-400">No prescriptions added.</div>}
            </div>
          </div>

          {/* Documents */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-bold text-navy-deep">Documents</div>
              <div className="flex gap-1.5">
                <button onClick={() => addDoc('Medical Certificate')} className="btn-outline btn-sm">+ MC</button>
                <button onClick={() => addDoc('Referral Letter')} className="btn-outline btn-sm">+ Referral</button>
              </div>
            </div>
            <div className="space-y-2">
              {docs.map((d, i) => (
                <div key={i} className="flex gap-2">
                  <input className="input w-40" value={d.type} readOnly />
                  <input className="input" placeholder="Title / details" value={d.detail} onChange={(e) => setDocs((ds) => ds.map((x, j) => j === i ? { ...x, detail: e.target.value, title: x.type + (e.target.value ? ` — ${e.target.value}` : '') } : x))} />
                  <button onClick={() => setDocs((ds) => ds.filter((_, j) => j !== i))} className="text-rose-500 px-1"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
              {docs.length === 0 && <div className="text-sm text-slate-400">No documents.</div>}
            </div>
          </div>

          {/* Follow-up */}
          <div>
            <div className="text-sm font-bold text-navy-deep mb-2">Follow-up plan</div>
            <div className="flex gap-2">
              <input className="input" placeholder="e.g. Review in 2 weeks with results" value={followUpPlan} onChange={(e) => setFollowUpPlan(e.target.value)} />
              <input className="input w-44" type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-white border-t border-slate-200 px-5 py-3 flex items-center justify-end gap-2">
          <button onClick={onClose} className="btn-outline">Cancel</button>
          <button onClick={save} disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {appointmentId ? 'Complete & save visit' : 'Save encounter'}
          </button>
        </div>
      </div>
    </div>
  );
}

function TextArea({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <label className="text-sm font-semibold text-navy-deep">{label}</label>
      <textarea className="input mt-1 min-h-[70px] resize-y" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}
function MiniInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">{label}</label>
      <input className="input mt-0.5 px-2 py-1.5 text-sm" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
