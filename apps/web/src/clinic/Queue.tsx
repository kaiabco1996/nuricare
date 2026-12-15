import { useEffect, useState } from 'react';
import {
  BellRing, Play, Check, SkipForward, RotateCcw, UserPlus, Clock,
  Users, Activity, CheckCircle2, X, Loader2,
} from 'lucide-react';
import { Card, Avatar, StatTile, Badge, EmptyState } from '../ui';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';
import { useApp } from '../lib/store';
import type { Queue as QueueType, QueueEntry, Patient } from '../lib/types';
import { age, fmtTime } from '../lib/format';

export default function Queue() {
  const { activeClinicId } = useApp();
  const [queue, setQueue] = useState<QueueType | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [walkinOpen, setWalkinOpen] = useState(false);

  useEffect(() => {
    const socket = getSocket();
    socket.emit('join:clinic', activeClinicId);
    const onUpdate = (q: QueueType) => { if (q.clinicId === activeClinicId) setQueue(q); };
    socket.on('queue:updated', onUpdate);
    api.queue(activeClinicId).then(setQueue);
    return () => {
      socket.emit('leave:clinic', activeClinicId);
      socket.off('queue:updated', onUpdate);
    };
  }, [activeClinicId]);

  const act = async (fn: () => Promise<unknown>, id: string) => {
    setBusyId(id);
    try { await fn(); } finally { setBusyId(null); }
  };

  const callNext = () => {
    const next = queue?.active
      .filter((a) => a.status === 'checked_in')
      .sort((a, b) => (a.queue_number || 0) - (b.queue_number || 0))[0];
    if (next) act(() => api.setStatus(next.id, 'called'), next.id);
  };

  if (!queue) return <div className="py-20 text-center text-slate-400"><Loader2 className="h-5 w-5 animate-spin inline" /> Loading queue…</div>;

  const waiting = queue.active.filter((a) => a.status === 'checked_in').sort((a, b) => (a.queue_number || 0) - (b.queue_number || 0));
  const called = queue.active.filter((a) => a.status === 'called');
  const consulting = queue.active.filter((a) => a.status === 'in_consultation');
  const done = queue.active.filter((a) => ['completed', 'skipped'].includes(a.status));

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Queue Management</h1>
          <p className="text-slate-500 text-sm flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> Live · updates in real time</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-outline btn-sm" onClick={() => setWalkinOpen(true)}><UserPlus className="h-4 w-4" /> Register walk-in</button>
          <button className="btn-primary btn-sm" onClick={callNext} disabled={!waiting.length}><BellRing className="h-4 w-4" /> Call next</button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
        <StatTile label="Waiting" value={queue.stats.waiting} icon={<Users className="h-5 w-5" />} accent="text-amber-600" />
        <StatTile label="In consultation" value={queue.stats.inConsultation} icon={<Activity className="h-5 w-5" />} accent="text-emerald-600" />
        <StatTile label="Completed today" value={queue.stats.completed} icon={<CheckCircle2 className="h-5 w-5" />} accent="text-slate-500" />
        <StatTile label="Est. wait" value={`${queue.stats.estimatedWaitMin}m`} sub="for next patient" icon={<Clock className="h-5 w-5" />} accent="text-nuri-600" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mt-5">
        {/* Now serving / consulting */}
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-2">Now serving</h3>
          {consulting.length === 0 && called.length === 0 && <Card className="text-center py-6 text-slate-400 text-sm">No one is being served.</Card>}
          <div className="space-y-2">
            {called.map((e) => <Row key={e.id} e={e} busy={busyId === e.id} onAction={act} />)}
            {consulting.map((e) => <Row key={e.id} e={e} busy={busyId === e.id} onAction={act} />)}
          </div>
        </div>

        {/* Waiting */}
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-2">Waiting ({waiting.length})</h3>
          {waiting.length === 0 && <EmptyState icon={<Users className="h-8 w-8" />} title="Queue is empty" sub="Checked-in patients appear here." />}
          <div className="space-y-2">
            {waiting.map((e) => <Row key={e.id} e={e} busy={busyId === e.id} onAction={act} />)}
          </div>
        </div>

        {/* Completed */}
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-2">Completed & skipped</h3>
          {done.length === 0 && <Card className="text-center py-6 text-slate-400 text-sm">Nothing yet.</Card>}
          <div className="space-y-2">
            {done.map((e) => <Row key={e.id} e={e} busy={busyId === e.id} onAction={act} />)}
          </div>
        </div>
      </div>

      {/* Expected (booked, not checked in) */}
      {queue.expected.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-2">Expected today — not yet checked in ({queue.expected.length})</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {queue.expected.map((e) => (
              <Card key={e.id} className="flex items-center gap-3 p-3">
                <Avatar name={e.patient.name} seed={e.patient_id} size={36} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-navy-deep truncate">{e.patient.name}</div>
                  <div className="text-xs text-slate-500">{fmtTime(e.scheduled_at)} · {e.doctor?.name}</div>
                </div>
                <button className="btn-primary btn-sm" disabled={busyId === e.id} onClick={() => act(() => api.checkin(e.id), e.id)}>
                  {busyId === e.id ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Check in'}
                </button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {walkinOpen && <WalkinModal clinicId={activeClinicId} onClose={() => setWalkinOpen(false)} />}
    </div>
  );
}

function Row({ e, busy, onAction }: { e: QueueEntry; busy: boolean; onAction: (fn: () => Promise<unknown>, id: string) => void }) {
  const border =
    e.status === 'in_consultation' ? 'border-emerald-300 bg-emerald-50'
    : e.status === 'called' ? 'border-violet-300 bg-violet-50'
    : e.status === 'completed' ? 'border-slate-200 bg-slate-50 opacity-70'
    : e.status === 'skipped' ? 'border-orange-200 bg-orange-50'
    : 'border-slate-200 bg-white';
  return (
    <div className={`rounded-xl border p-3 ${border}`}>
      <div className="flex items-center gap-3">
        <div className="grid place-items-center h-10 w-10 rounded-xl bg-white shadow-sm text-lg font-extrabold text-nuri-600 shrink-0">{e.queue_number}</div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-bold text-navy-deep truncate">{e.patient.name} <span className="text-slate-400 font-normal">· {age(e.patient.dob)}y</span></div>
          <div className="text-xs text-slate-500 truncate">{e.reason || 'General consultation'} · {e.doctor?.name}</div>
        </div>
        {e.type === 'walkin' && <Badge className="bg-slate-100 text-slate-500 border-slate-200">Walk-in</Badge>}
      </div>
      <div className="flex flex-wrap gap-1.5 mt-2">
        {e.status === 'checked_in' && (
          <>
            <Act busy={busy} onClick={() => onAction(() => api.setStatus(e.id, 'called'), e.id)} icon={<BellRing className="h-3.5 w-3.5" />}>Call</Act>
            <Act busy={busy} onClick={() => onAction(() => api.setStatus(e.id, 'in_consultation'), e.id)} icon={<Play className="h-3.5 w-3.5" />}>Start</Act>
            <Act busy={busy} ghost onClick={() => onAction(() => api.setStatus(e.id, 'skipped'), e.id)} icon={<SkipForward className="h-3.5 w-3.5" />}>Skip</Act>
          </>
        )}
        {e.status === 'called' && (
          <>
            <Act busy={busy} onClick={() => onAction(() => api.setStatus(e.id, 'in_consultation'), e.id)} icon={<Play className="h-3.5 w-3.5" />}>Start consult</Act>
            <Act busy={busy} ghost onClick={() => onAction(() => api.setStatus(e.id, 'skipped'), e.id)} icon={<SkipForward className="h-3.5 w-3.5" />}>Skip</Act>
          </>
        )}
        {e.status === 'in_consultation' && (
          <Act busy={busy} onClick={() => onAction(() => api.setStatus(e.id, 'completed'), e.id)} icon={<Check className="h-3.5 w-3.5" />}>Complete</Act>
        )}
        {e.status === 'skipped' && (
          <Act busy={busy} ghost onClick={() => onAction(() => api.setStatus(e.id, 'checked_in'), e.id)} icon={<RotateCcw className="h-3.5 w-3.5" />}>Recall</Act>
        )}
      </div>
    </div>
  );
}

function Act({ children, icon, onClick, busy, ghost }: { children: React.ReactNode; icon: React.ReactNode; onClick: () => void; busy: boolean; ghost?: boolean }) {
  return (
    <button
      disabled={busy}
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors disabled:opacity-50 ${
        ghost ? 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300' : 'bg-nuri-500 text-white hover:bg-nuri-600'
      }`}
    >
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : icon} {children}
    </button>
  );
}

function WalkinModal({ clinicId, onClose }: { clinicId: string; onClose: () => void }) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.patients().then(setPatients); }, []);

  const register = async (patientId: string) => {
    setBusy(true);
    try { await api.walkin(clinicId, { patientId, reason: reason || 'Walk-in' }); onClose(); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-40 bg-navy-deep/40 grid place-items-center p-4" onClick={onClose}>
      <div className="w-full max-w-md bg-white rounded-2xl shadow-pop p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-navy-deep">Register walk-in</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
        </div>
        <input className="input mt-3" placeholder="Reason for visit" value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Select patient</div>
        <div className="mt-2 space-y-1 max-h-64 overflow-y-auto">
          {patients.map((p) => (
            <button key={p.id} disabled={busy} onClick={() => register(p.id)} className="w-full flex items-center gap-3 rounded-xl border border-slate-200 p-2.5 text-left hover:border-nuri-300 disabled:opacity-50">
              <Avatar name={p.name} seed={p.id} size={34} />
              <div className="flex-1">
                <div className="text-sm font-semibold text-navy-deep">{p.name}</div>
                <div className="text-xs text-slate-500">{p.nric_masked} · {age(p.dob)}y</div>
              </div>
              <span className="text-nuri-600 text-sm font-semibold">Add →</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
