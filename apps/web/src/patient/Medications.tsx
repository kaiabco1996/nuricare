import { useEffect, useState } from 'react';
import {
  Pill, RefreshCw, AlarmClock, ClipboardList, Stethoscope,
  Building2, Loader2, CheckCircle2, CalendarClock,
} from 'lucide-react';
import { Card, Badge, Pill as PillTab, StatTile, EmptyState } from '../ui';
import { useApp } from '../lib/store';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';
import { fmtDate } from '../lib/format';
import type { Prescription } from '../lib/types';

export default function Medications() {
  const { activePatient } = useApp();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'Current' | 'Past'>('Current');

  // Load EMR prescriptions for the active patient.
  useEffect(() => {
    if (!activePatient) return;
    let alive = true;
    setLoading(true);
    api.emr(activePatient.id)
      .then((emr) => { if (alive) setPrescriptions(emr.prescriptions); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [activePatient?.id]);

  // Live updates: join the patient room and refresh prescriptions on emr:updated.
  useEffect(() => {
    if (!activePatient) return;
    const socket = getSocket();
    socket.emit('join:patient', activePatient.id);
    const onEmr = (emr: { prescriptions: Prescription[] }) => {
      setPrescriptions(emr.prescriptions);
    };
    socket.on('emr:updated', onEmr);
    return () => { socket.off('emr:updated', onEmr); };
  }, [activePatient?.id]);

  const current = prescriptions.filter((p) => p.status === 'active');
  const past = prescriptions.filter((p) => p.status === 'past');
  const shown = tab === 'Current' ? current : past;

  const refillsDue = current.filter((p) => p.refills <= 1).length;
  const refillRequested = current.filter((p) => p.refill_requested === 1).length;

  if (!activePatient) {
    return (
      <Card className="mt-4">
        <EmptyState icon={<Pill className="h-10 w-10" />} title="No patient selected" sub="Choose a patient to view their medications." />
      </Card>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Medications</h1>
          <p className="text-navy/60 text-sm mt-0.5">Prescriptions from your visits, with live refill requests.</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatTile label="Active meds" value={current.length} icon={<Pill className="h-5 w-5" />} />
        <StatTile
          label="Refills due"
          value={refillsDue}
          sub={refillsDue ? 'Request soon' : 'All stocked'}
          accent={refillsDue ? 'text-amber-600' : 'text-emerald-600'}
          icon={<AlarmClock className="h-5 w-5" />}
        />
        <StatTile
          label="Refill requested"
          value={refillRequested}
          sub={refillRequested ? 'Awaiting clinic' : 'None pending'}
          accent={refillRequested ? 'text-nuri-600' : 'text-navy/50'}
          icon={<RefreshCw className="h-5 w-5" />}
        />
      </div>

      <div className="mt-5 flex gap-2">
        <PillTab active={tab === 'Current'} onClick={() => setTab('Current')}>Current ({current.length})</PillTab>
        <PillTab active={tab === 'Past'} onClick={() => setTab('Past')}>Past ({past.length})</PillTab>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-navy/50 py-16 justify-center">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading medications…
        </div>
      ) : shown.length === 0 ? (
        <Card className="mt-4">
          <EmptyState
            icon={<Pill className="h-10 w-10" />}
            title={tab === 'Current' ? 'No active medications' : 'No past medications'}
            sub="Medications prescribed at your visits will appear here."
          />
        </Card>
      ) : (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {shown.map((rx) => (
            <MedCard key={rx.id} rx={rx} />
          ))}
        </div>
      )}
    </div>
  );
}

function MedCard({ rx }: { rx: Prescription }) {
  const [busy, setBusy] = useState(false);
  const requested = rx.refill_requested === 1;
  const isActive = rx.status === 'active';

  const requestRefill = async () => {
    setBusy(true);
    try {
      await api.requestRefill(rx.id);
      // The authoritative update arrives live via emr:updated.
    } catch {
      /* surfaced by refetch; keep UI resilient */
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <span className="grid place-items-center h-11 w-11 rounded-xl bg-nuri-50 text-nuri-600 shrink-0"><Pill className="h-5 w-5" /></span>
          <div className="min-w-0">
            <div className="font-bold text-navy-deep truncate">
              {rx.drug_name} {rx.dose && <span className="text-navy/40 font-normal text-sm">{rx.dose}</span>}
            </div>
            {rx.instructions && <div className="text-xs text-navy/50 truncate">{rx.instructions}</div>}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <Badge className={rx.refills <= 1 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-600 border-slate-200'}>
            {rx.refills} refill{rx.refills === 1 ? '' : 's'} left
          </Badge>
          {!isActive && (
            <Badge className="bg-slate-100 text-slate-500 border-slate-200">Past</Badge>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-xl bg-paper p-2.5">
          <div className="text-[11px] uppercase tracking-wide text-navy/40 font-semibold flex items-center gap-1"><CalendarClock className="h-3 w-3" /> Frequency</div>
          <div className="text-navy-deep font-semibold mt-0.5">{rx.frequency || '—'}</div>
        </div>
        <div className="rounded-xl bg-paper p-2.5">
          <div className="text-[11px] uppercase tracking-wide text-navy/40 font-semibold flex items-center gap-1"><ClipboardList className="h-3 w-3" /> Duration</div>
          <div className="text-navy-deep font-semibold mt-0.5">{rx.duration || '—'}</div>
        </div>
      </div>

      {(rx.doctorName || rx.clinicName) && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-navy/60">
          {rx.doctorName && <span className="inline-flex items-center gap-1"><Stethoscope className="h-3.5 w-3.5 text-nuri-500" /> {rx.doctorName}</span>}
          {rx.clinicName && <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5 text-nuri-500" /> {rx.clinicName}</span>}
        </div>
      )}

      <div className="mt-2 text-[11px] text-navy/40">Prescribed {fmtDate(rx.created_at)}</div>

      {isActive && (
        <div className="mt-4 pt-3 border-t border-paper-line">
          {requested ? (
            <div className="flex items-center justify-center gap-2 rounded-full bg-nuri-50 text-nuri-700 text-sm font-semibold py-2 border border-nuri-200">
              <CheckCircle2 className="h-4 w-4" /> Refill requested
            </div>
          ) : (
            <button type="button" className="btn-outline btn-sm w-full" onClick={requestRefill} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Request refill
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
