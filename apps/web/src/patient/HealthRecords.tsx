import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, Stethoscope, Pill as PillIcon, FileCheck2, Share2, Download,
  ChevronDown, Building2, User, CalendarDays, Activity, HeartPulse,
  Thermometer, Wind, Weight, Droplet, ClipboardList, CalendarClock, Loader2, Plus,
} from 'lucide-react';
import { Card, Badge, Pill as PillTab, EmptyState, StatTile } from '../ui';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';
import { useApp } from '../lib/store';
import { fmtDateLong, fmtDate } from '../lib/format';
import type {
  EMR, Encounter, Prescription, Vital, ClinicalDocument, FollowUp,
} from '../lib/types';

const FILTERS = ['All', 'Visits', 'Prescriptions', 'Documents', 'Vitals', 'Follow-ups'] as const;
type Filter = (typeof FILTERS)[number];

function docMeta(type: string): { icon: React.ReactNode; className: string } {
  const t = type.toLowerCase();
  if (t.includes('cert') || t.includes('mc')) return { icon: <FileCheck2 className="h-4 w-4" />, className: 'bg-amber-50 text-amber-700 border-amber-200' };
  if (t.includes('referral')) return { icon: <Share2 className="h-4 w-4" />, className: 'bg-teal-mid/10 text-teal-mid border-teal-mid/30' };
  return { icon: <FileText className="h-4 w-4" />, className: 'bg-slate-100 text-slate-600 border-slate-200' };
}

export default function HealthRecords() {
  const { activePatient } = useApp();
  const [emr, setEmr] = useState<EMR | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('All');

  useEffect(() => {
    if (!activePatient) return;
    let alive = true;
    setLoading(true);
    api.emr(activePatient.id).then((data) => {
      if (alive) { setEmr(data); setLoading(false); }
    });
    const s = getSocket();
    s.emit('join:patient', activePatient.id);
    const onUpdate = (next: EMR) => setEmr(next);
    s.on('emr:updated', onUpdate);
    return () => { alive = false; s.off('emr:updated', onUpdate); };
  }, [activePatient]);

  const firstName = activePatient?.name?.split(' ')[0] ?? 'you';

  const show = (section: Filter) => filter === 'All' || filter === section;

  const encounters = useMemo(
    () => [...(emr?.encounters ?? [])].sort((a, b) => +new Date(b.visit_date) - +new Date(a.visit_date)),
    [emr]
  );
  const prescriptions = useMemo(
    () => [...(emr?.prescriptions ?? [])].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at)),
    [emr]
  );
  const documents = useMemo(
    () => [...(emr?.documents ?? [])].sort((a, b) => +new Date(b.issued_at) - +new Date(a.issued_at)),
    [emr]
  );
  const vitals = useMemo(
    () => [...(emr?.vitals ?? [])].sort((a, b) => +new Date(b.recorded_at) - +new Date(a.recorded_at)),
    [emr]
  );
  const followUps = useMemo(
    () => [...(emr?.followUps ?? [])].sort((a, b) => +new Date(a.date) - +new Date(b.date)),
    [emr]
  );

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Health Records</h1>
          <p className="text-navy/60 text-sm mt-0.5">Visits, prescriptions, documents, vitals and follow-ups for {firstName}.</p>
        </div>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {FILTERS.map((f) => (
          <PillTab key={f} active={filter === f} onClick={() => setFilter(f)}>{f}</PillTab>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-navy/50 py-20 justify-center">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading your records…
        </div>
      ) : (
        <div className="mt-4 space-y-6">
          {show('Visits') && <VisitsSection encounters={encounters} />}
          {show('Prescriptions') && <PrescriptionsSection prescriptions={prescriptions} />}
          {show('Documents') && <DocumentsSection documents={documents} />}
          {show('Vitals') && activePatient && <VitalsSection vitals={vitals} patientId={activePatient.id} />}
          {show('Follow-ups') && <FollowUpsSection followUps={followUps} />}
        </div>
      )}
    </div>
  );
}

/* ---------------- Visits ---------------- */

function VisitsSection({ encounters }: { encounters: Encounter[] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <section>
      <h2 className="text-lg font-display font-bold text-navy-deep mb-3 flex items-center gap-2">
        <Stethoscope className="h-5 w-5 text-nuri-600" /> Visits
      </h2>
      {encounters.length === 0 ? (
        <Card><EmptyState icon={<Stethoscope className="h-10 w-10" />} title="No visits yet" sub="Your consultation summaries will appear here after a visit." /></Card>
      ) : (
        <div className="relative pl-6">
          <div className="absolute left-2 top-2 bottom-2 w-px bg-paper-line" aria-hidden />
          <div className="space-y-3">
            {encounters.map((e) => {
              const isOpen = open === e.id;
              return (
                <div key={e.id} className="relative">
                  <span className="absolute -left-[18px] top-5 grid place-items-center h-6 w-6 rounded-full border-2 border-paper bg-paper-card text-nuri-600">
                    <span className="h-2 w-2 rounded-full bg-current" />
                  </span>
                  <Card className="p-0 overflow-hidden hover:border-nuri-300 transition-colors">
                    <button type="button" onClick={() => setOpen(isOpen ? null : e.id)} className="w-full text-left p-4 flex items-start gap-3">
                      <span className="grid place-items-center h-9 w-9 rounded-lg border shrink-0 bg-nuri-50 text-nuri-700 border-nuri-200"><Stethoscope className="h-4 w-4" /></span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs text-navy/50 inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {fmtDateLong(e.visit_date)}</span>
                          {e.diagnosis && <Badge className="bg-nuri-50 text-nuri-700 border-nuri-200">{e.diagnosis}</Badge>}
                        </div>
                        <div className="mt-1 text-xs text-navy/50 flex items-center gap-3 flex-wrap">
                          {e.clinic?.name && <span className="inline-flex items-center gap-1"><Building2 className="h-3 w-3" /> {e.clinic.name}</span>}
                          {e.doctor?.name && <span className="inline-flex items-center gap-1"><User className="h-3 w-3" /> {e.doctor.name}</span>}
                        </div>
                      </div>
                      <ChevronDown className={`h-4 w-4 text-navy/40 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 pt-0 space-y-3">
                        <div className="grid sm:grid-cols-2 gap-2">
                          <Soap label="Subjective" value={e.subjective} />
                          <Soap label="Objective" value={e.objective} />
                          <Soap label="Assessment" value={e.assessment} />
                          <Soap label="Plan" value={e.plan} />
                        </div>
                        {e.prescriptions.length > 0 && (
                          <div>
                            <div className="text-[11px] uppercase tracking-wide text-navy/40 font-semibold mb-1.5">Prescriptions from this visit</div>
                            <div className="space-y-2">
                              {e.prescriptions.map((p) => <RxRow key={p.id} p={p} />)}
                            </div>
                          </div>
                        )}
                        {e.documents.length > 0 && (
                          <div>
                            <div className="text-[11px] uppercase tracking-wide text-navy/40 font-semibold mb-1.5">Documents from this visit</div>
                            <div className="space-y-2">
                              {e.documents.map((d) => <DocRow key={d.id} d={d} />)}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

function Soap({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-nuri-50/50 border border-nuri-100 p-3">
      <div className="text-[11px] uppercase tracking-wide text-nuri-700/70 font-semibold">{label}</div>
      <div className="text-sm text-navy/70 mt-0.5 whitespace-pre-wrap">{value?.trim() || '—'}</div>
    </div>
  );
}

/* ---------------- Prescriptions ---------------- */

function PrescriptionsSection({ prescriptions }: { prescriptions: Prescription[] }) {
  return (
    <section>
      <h2 className="text-lg font-display font-bold text-navy-deep mb-3 flex items-center gap-2">
        <PillIcon className="h-5 w-5 text-emerald-600" /> Prescriptions
      </h2>
      {prescriptions.length === 0 ? (
        <Card><EmptyState icon={<PillIcon className="h-10 w-10" />} title="No prescriptions" sub="Medications prescribed by your doctor will appear here." /></Card>
      ) : (
        <div className="space-y-2">
          {prescriptions.map((p) => <Card key={p.id}><RxRow p={p} /></Card>)}
        </div>
      )}
    </section>
  );
}

function RxRow({ p }: { p: Prescription }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid place-items-center h-9 w-9 rounded-lg border shrink-0 bg-emerald-50 text-emerald-700 border-emerald-200"><PillIcon className="h-4 w-4" /></span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-navy-deep">{p.drug_name}</span>
          {p.dose && <span className="text-sm text-navy/60">{p.dose}</span>}
          <Badge className={p.status === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}>{p.status === 'active' ? 'Active' : 'Past'}</Badge>
        </div>
        <div className="text-sm text-navy/60 mt-0.5">
          {[p.frequency, p.duration].filter(Boolean).join(' · ')}
        </div>
        {p.instructions && <div className="text-xs text-navy/50 mt-0.5">{p.instructions}</div>}
        <div className="text-xs text-navy/40 mt-1">{p.refills} refill{p.refills === 1 ? '' : 's'} left</div>
      </div>
    </div>
  );
}

/* ---------------- Documents ---------------- */

function DocumentsSection({ documents }: { documents: ClinicalDocument[] }) {
  return (
    <section>
      <h2 className="text-lg font-display font-bold text-navy-deep mb-3 flex items-center gap-2">
        <FileText className="h-5 w-5 text-slate-600" /> Documents
      </h2>
      {documents.length === 0 ? (
        <Card><EmptyState icon={<FileText className="h-10 w-10" />} title="No documents" sub="Medical certificates, referral letters and more will appear here." /></Card>
      ) : (
        <div className="space-y-2">
          {documents.map((d) => <Card key={d.id}><DocRow d={d} /></Card>)}
        </div>
      )}
    </section>
  );
}

function DocRow({ d }: { d: ClinicalDocument }) {
  const meta = docMeta(d.type);
  return (
    <div className="flex items-start gap-3">
      <span className={`grid place-items-center h-9 w-9 rounded-lg border shrink-0 ${meta.className}`}>{meta.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge className={meta.className}>{d.type}</Badge>
          <span className="text-xs text-navy/50 inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {fmtDate(d.issued_at)}</span>
        </div>
        <div className="mt-1 font-semibold text-navy-deep truncate">{d.title}</div>
        {d.detail && <div className="text-xs text-navy/50 mt-0.5">{d.detail}</div>}
        {d.issued_by && <div className="text-xs text-navy/40 mt-0.5 inline-flex items-center gap-1"><User className="h-3 w-3" /> {d.issued_by}</div>}
      </div>
      <button type="button" title="Download" className="btn-outline btn-sm shrink-0"><Download className="h-4 w-4" /></button>
    </div>
  );
}

/* ---------------- Vitals ---------------- */

function VitalsSection({ vitals, patientId }: { vitals: Vital[]; patientId: string }) {
  const latest = vitals[0];
  const latestBmi = vitals.find((v) => v.bmi != null);
  const latestWeight = vitals.find((v) => v.weight_kg != null);

  const [sys, setSys] = useState('');
  const [dia, setDia] = useState('');
  const [wt, setWt] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const body: Partial<Vital> = {};
    if (sys) body.bp_systolic = Number(sys);
    if (dia) body.bp_diastolic = Number(dia);
    if (wt) body.weight_kg = Number(wt);
    if (Object.keys(body).length === 0) { setErr('Enter at least one reading.'); return; }
    setSaving(true); setErr(null);
    try {
      await api.logVitals(patientId, body); // appears live via emr:updated
      setSys(''); setDia(''); setWt('');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to save reading.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <h2 className="text-lg font-display font-bold text-navy-deep mb-3 flex items-center gap-2">
        <Activity className="h-5 w-5 text-rose-600" /> Vitals
      </h2>

      {vitals.length === 0 ? (
        <Card className="mb-3"><EmptyState icon={<Activity className="h-10 w-10" />} title="No vitals recorded" sub="Log a home reading below or your clinic will record them." /></Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-3">
          <StatTile label="Blood pressure" value={latest?.bp_systolic != null && latest?.bp_diastolic != null ? `${latest.bp_systolic}/${latest.bp_diastolic}` : '—'} sub="mmHg" icon={<HeartPulse className="h-5 w-5" />} accent="text-rose-600" />
          <StatTile label="Heart rate" value={latest?.heart_rate ?? '—'} sub="bpm" icon={<Activity className="h-5 w-5" />} accent="text-nuri-600" />
          <StatTile label="Temp" value={latest?.temperature != null ? `${latest.temperature}°` : '—'} sub="Celsius" icon={<Thermometer className="h-5 w-5" />} accent="text-amber-600" />
          <StatTile label="SpO₂" value={latest?.spo2 != null ? `${latest.spo2}%` : '—'} sub="oxygen" icon={<Wind className="h-5 w-5" />} accent="text-violet-600" />
          <StatTile label="Weight" value={latestWeight?.weight_kg != null ? `${latestWeight.weight_kg}` : '—'} sub={latestBmi?.bmi != null ? `kg · BMI ${latestBmi.bmi}` : 'kg'} icon={<Weight className="h-5 w-5" />} accent="text-emerald-600" />
        </div>
      )}

      {/* Log a home reading */}
      <Card className="mb-3">
        <div className="flex items-center gap-2 mb-3">
          <Droplet className="h-4 w-4 text-nuri-600" />
          <div className="font-semibold text-navy-deep text-sm">Log a home reading</div>
        </div>
        <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
          <Field label="BP systolic" unit="mmHg"><input className="input w-24" type="number" min="0" placeholder="120" value={sys} onChange={(e) => setSys(e.target.value)} /></Field>
          <Field label="BP diastolic" unit="mmHg"><input className="input w-24" type="number" min="0" placeholder="80" value={dia} onChange={(e) => setDia(e.target.value)} /></Field>
          <Field label="Weight" unit="kg"><input className="input w-24" type="number" min="0" step="0.1" placeholder="70" value={wt} onChange={(e) => setWt(e.target.value)} /></Field>
          <button type="submit" className="btn-primary btn-sm" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Log reading
          </button>
        </form>
        {err && <div className="text-xs text-rose-600 mt-2">{err}</div>}
      </Card>

      {vitals.length > 0 && (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-navy/40 border-b border-paper-line">
                  <th className="px-4 py-2 font-semibold">Date</th>
                  <th className="px-4 py-2 font-semibold">BP</th>
                  <th className="px-4 py-2 font-semibold">HR</th>
                  <th className="px-4 py-2 font-semibold">Temp</th>
                  <th className="px-4 py-2 font-semibold">SpO₂</th>
                  <th className="px-4 py-2 font-semibold">Weight</th>
                  <th className="px-4 py-2 font-semibold">Source</th>
                </tr>
              </thead>
              <tbody>
                {vitals.map((v) => (
                  <tr key={v.id} className="border-b border-paper-line last:border-0">
                    <td className="px-4 py-2 text-navy/70 whitespace-nowrap">{fmtDate(v.recorded_at)}</td>
                    <td className="px-4 py-2 text-navy-deep font-semibold">{v.bp_systolic != null && v.bp_diastolic != null ? `${v.bp_systolic}/${v.bp_diastolic}` : '—'}</td>
                    <td className="px-4 py-2 text-navy/70">{v.heart_rate ?? '—'}</td>
                    <td className="px-4 py-2 text-navy/70">{v.temperature != null ? `${v.temperature}°` : '—'}</td>
                    <td className="px-4 py-2 text-navy/70">{v.spo2 != null ? `${v.spo2}%` : '—'}</td>
                    <td className="px-4 py-2 text-navy/70">{v.weight_kg != null ? `${v.weight_kg} kg` : '—'}</td>
                    <td className="px-4 py-2">
                      <Badge className={v.recorded_by === 'patient' ? 'bg-nuri-50 text-nuri-700 border-nuri-200' : 'bg-slate-100 text-slate-600 border-slate-200'}>
                        {v.recorded_by === 'patient' ? 'Home' : 'Clinic'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </section>
  );
}

function Field({ label, unit, children }: { label: string; unit?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] uppercase tracking-wide text-navy/40 font-semibold">{label}{unit && <span className="text-navy/30 normal-case font-normal"> · {unit}</span>}</span>
      {children}
    </label>
  );
}

/* ---------------- Follow-ups ---------------- */

function FollowUpsSection({ followUps }: { followUps: FollowUp[] }) {
  return (
    <section>
      <h2 className="text-lg font-display font-bold text-navy-deep mb-3 flex items-center gap-2">
        <CalendarClock className="h-5 w-5 text-violet-600" /> Follow-ups
      </h2>
      {followUps.length === 0 ? (
        <Card><EmptyState icon={<CalendarClock className="h-10 w-10" />} title="No follow-ups" sub="Any follow-up plans from your doctor will appear here." /></Card>
      ) : (
        <div className="space-y-2">
          {followUps.map((f, i) => (
            <Card key={`${f.encounterId}-${i}`}>
              <div className="flex items-start gap-3">
                <span className="grid place-items-center h-9 w-9 rounded-lg border shrink-0 bg-violet-50 text-violet-700 border-violet-200"><CalendarClock className="h-4 w-4" /></span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-navy-deep">{fmtDateLong(f.date)}</span>
                    <Badge className="bg-violet-50 text-violet-700 border-violet-200">Upcoming</Badge>
                  </div>
                  {f.plan && <div className="text-sm text-navy/60 mt-0.5 flex items-start gap-1"><ClipboardList className="h-3.5 w-3.5 mt-0.5 shrink-0" /> {f.plan}</div>}
                </div>
                <Link to="/patient/clinics" className="btn-primary btn-sm shrink-0">Book</Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
