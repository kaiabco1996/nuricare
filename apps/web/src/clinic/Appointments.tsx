import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays, UserPlus, CalendarClock, ListChecks, Clock,
  Stethoscope, X, RefreshCw, Loader2,
} from 'lucide-react';
import { Card, Avatar, StatusPill, Pill, EmptyState, MockBadge } from '../ui';
import { api } from '../lib/api';
import { useApp } from '../lib/store';
import type { Queue, QueueEntry, AppointmentStatus } from '../lib/types';
import { age, fmtTime, fmtDate } from '../lib/format';

type Tab = 'today' | 'upcoming' | 'calendar';

// Local mock upcoming appointments (future days) to give the console a fuller feel.
interface MockAppt {
  id: string;
  name: string;
  seed: string;
  dob: string;
  reason: string;
  doctor: string;
  time: string; // HH:MM 24h
  dayOffset: number; // days from today
  status: AppointmentStatus;
  queue: number | null;
}

const UPCOMING: MockAppt[] = [
  { id: 'm1', name: 'Nora Aziz', seed: 'nora', dob: '1988-03-11', reason: 'Antenatal review', doctor: 'Dr. Rachel Tan', time: '09:30', dayOffset: 1, status: 'booked', queue: null },
  { id: 'm2', name: 'Marcus Lee', seed: 'marcus', dob: '1975-09-02', reason: 'Hypertension follow-up', doctor: 'Dr. Grace Ng', time: '10:15', dayOffset: 1, status: 'booked', queue: null },
  { id: 'm3', name: 'Priya Nair', seed: 'priya', dob: '1993-12-20', reason: 'Health screening', doctor: 'Dr. Rachel Tan', time: '11:00', dayOffset: 2, status: 'booked', queue: null },
  { id: 'm4', name: 'Wei Jie Tan', seed: 'weijie', dob: '2015-06-30', reason: 'Childhood vaccination', doctor: 'Dr. Emily Goh', time: '15:30', dayOffset: 2, status: 'booked', queue: null },
  { id: 'm5', name: 'Sofia Rahman', seed: 'sofia', dob: '1969-01-14', reason: 'Diabetic foot check', doctor: 'Dr. Grace Ng', time: '16:00', dayOffset: 3, status: 'booked', queue: null },
];

// Local calendar-only fillers (today) so the time grid never looks empty.
const CAL_FILLERS: MockAppt[] = [
  { id: 'c1', name: 'Alan Chua', seed: 'alan', dob: '1982-04-04', reason: 'Skin review', doctor: 'Dr. Rachel Tan', time: '09:00', dayOffset: 0, status: 'booked', queue: null },
  { id: 'c2', name: 'Beatrice Lim', seed: 'bea', dob: '1990-11-11', reason: 'MC / teleconsult', doctor: 'Dr. Emily Goh', time: '11:30', dayOffset: 0, status: 'completed', queue: null },
  { id: 'c3', name: 'Hafiz Omar', seed: 'hafiz', dob: '1978-07-22', reason: 'Blood pressure', doctor: 'Dr. Grace Ng', time: '14:00', dayOffset: 0, status: 'booked', queue: null },
  { id: 'c4', name: 'Yuki Tanaka', seed: 'yuki', dob: '1995-02-17', reason: 'Travel vaccination', doctor: 'Dr. Rachel Tan', time: '15:00', dayOffset: 0, status: 'booked', queue: null },
];

const SLOTS = ['08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'];

function hhmm(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function ClinicAppointments() {
  const { activeClinicId } = useApp();
  const [queue, setQueue] = useState<Queue | null>(null);
  const [tab, setTab] = useState<Tab>('today');
  const [walkinOpen, setWalkinOpen] = useState(false);

  useEffect(() => {
    let live = true;
    api.queue(activeClinicId).then((q) => { if (live) setQueue(q); });
    return () => { live = false; };
  }, [activeClinicId]);

  const liveEntries = useMemo(() => {
    if (!queue) return [] as QueueEntry[];
    return [...queue.active, ...queue.expected].sort(
      (a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime()
    );
  }, [queue]);

  // Build calendar rows keyed by slot time (today only).
  const calendarBySlot = useMemo(() => {
    const map = new Map<string, { name: string; seed: string; reason: string; doctor: string; status: AppointmentStatus }[]>();
    const push = (slot: string, v: { name: string; seed: string; reason: string; doctor: string; status: AppointmentStatus }) => {
      const nearest = SLOTS.reduce((best, s) => (Math.abs(toMin(s) - toMin(slot)) < Math.abs(toMin(best) - toMin(slot)) ? s : best), SLOTS[0]);
      map.set(nearest, [...(map.get(nearest) || []), v]);
    };
    liveEntries.forEach((e) => push(hhmm(e.scheduled_at), { name: e.patient.name, seed: e.patient_id, reason: e.reason || 'Consultation', doctor: e.doctor?.name || 'Unassigned', status: e.status }));
    CAL_FILLERS.forEach((e) => push(e.time, { name: e.name, seed: e.seed, reason: e.reason, doctor: e.doctor, status: e.status }));
    return map;
  }, [liveEntries]);

  const total = liveEntries.length;
  const completedCount = queue?.stats.completed ?? 0;

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Appointments</h1>
          <p className="text-slate-500 text-sm">{new Date().toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · {total} booked today</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-outline btn-sm" onClick={() => setWalkinOpen(true)}><UserPlus className="h-4 w-4" /> Walk-in registration</button>
          <button className="btn-primary btn-sm"><CalendarClock className="h-4 w-4" /> New appointment</button>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-4 flex-wrap">
        <Pill active={tab === 'today'} onClick={() => setTab('today')}>Today</Pill>
        <Pill active={tab === 'upcoming'} onClick={() => setTab('upcoming')}>Upcoming</Pill>
        <Pill active={tab === 'calendar'} onClick={() => setTab('calendar')}>Calendar</Pill>
        <span className="ml-auto"><MockBadge /></span>
      </div>

      {!queue && <div className="py-20 text-center text-slate-400"><Loader2 className="h-5 w-5 animate-spin inline" /> Loading schedule…</div>}

      {queue && tab === 'today' && (
        <div className="mt-4 grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <Card className="p-0 overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 text-sm font-bold text-navy-deep">
                <ListChecks className="h-4 w-4 text-nuri-600" /> Today's schedule <span className="text-slate-400 font-normal">· {liveEntries.length}</span>
              </div>
              {liveEntries.length === 0 ? (
                <EmptyState icon={<CalendarDays className="h-8 w-8" />} title="No appointments today" sub="Bookings from the patient portal appear here." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {liveEntries.map((e) => (
                    <ApptRow
                      key={e.id}
                      queue={e.queue_number}
                      name={e.patient.name}
                      seed={e.patient_id}
                      years={age(e.patient.dob)}
                      reason={e.reason || 'General consultation'}
                      doctor={e.doctor?.name || 'Unassigned'}
                      time={fmtTime(e.scheduled_at)}
                      status={e.status}
                    />
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <MiniStat label="Booked" value={total} icon={<CalendarDays className="h-4 w-4" />} />
              <MiniStat label="Waiting" value={queue.stats.waiting} icon={<Clock className="h-4 w-4" />} accent="text-amber-600" />
              <MiniStat label="In consult" value={queue.stats.inConsultation} icon={<Stethoscope className="h-4 w-4" />} accent="text-emerald-600" />
              <MiniStat label="Completed" value={completedCount} icon={<ListChecks className="h-4 w-4" />} accent="text-slate-500" />
            </div>
            <Card className="bg-nuri-gradient text-white border-transparent">
              <div className="flex items-center gap-2 text-sm font-semibold"><RefreshCw className="h-4 w-4" /> Live sync</div>
              <div className="text-white/90 text-sm mt-1">Patient-portal bookings and check-ins flow into this schedule automatically.</div>
            </Card>
          </div>
        </div>
      )}

      {queue && tab === 'upcoming' && (
        <div className="mt-4">
          <Card className="p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 text-sm font-bold text-navy-deep">Upcoming days</div>
            <div className="divide-y divide-slate-100">
              {UPCOMING.map((a) => (
                <ApptRow
                  key={a.id}
                  queue={a.queue}
                  name={a.name}
                  seed={a.seed}
                  years={age(a.dob)}
                  reason={a.reason}
                  doctor={a.doctor}
                  time={`${fmtDate(dayIso(a.dayOffset))} · ${to12h(a.time)}`}
                  status={a.status}
                />
              ))}
            </div>
          </Card>
        </div>
      )}

      {queue && tab === 'calendar' && (
        <div className="mt-4">
          <Card className="p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 text-sm font-bold text-navy-deep flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-nuri-600" /> Day view — {new Date().toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'short' })}
            </div>
            <div className="overflow-x-auto">
              <div className="min-w-[520px] divide-y divide-slate-100">
                {SLOTS.map((slot) => {
                  const items = calendarBySlot.get(slot) || [];
                  return (
                    <div key={slot} className="flex gap-3 px-4 py-2.5">
                      <div className="w-16 shrink-0 text-xs font-semibold text-slate-400 pt-1">{to12h(slot)}</div>
                      <div className="flex-1 flex flex-wrap gap-2">
                        {items.length === 0 && <div className="text-xs text-slate-300 pt-1">—</div>}
                        {items.map((it, i) => (
                          <div key={i} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white pl-1.5 pr-3 py-1.5 shadow-sm">
                            <Avatar name={it.name} seed={it.seed} size={28} />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-navy-deep truncate">{it.name}</div>
                              <div className="text-[11px] text-slate-500 truncate">{it.reason} · {it.doctor}</div>
                            </div>
                            <StatusPill status={it.status} />
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>
      )}

      {walkinOpen && <WalkinModal onClose={() => setWalkinOpen(false)} />}
    </div>
  );
}

function ApptRow({ queue, name, seed, years, reason, doctor, time, status }: {
  queue: number | null; name: string; seed: string; years: number; reason: string; doctor: string; time: string; status: AppointmentStatus;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50/70">
      <div className="grid place-items-center h-9 w-9 rounded-lg bg-slate-100 text-nuri-600 font-extrabold text-sm shrink-0">
        {queue ?? '·'}
      </div>
      <Avatar name={name} seed={seed} size={38} />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-bold text-navy-deep truncate">{name} <span className="text-slate-400 font-normal">· {years}y</span></div>
        <div className="text-xs text-slate-500 truncate">{reason} · {doctor}</div>
      </div>
      <div className="hidden sm:block text-xs font-semibold text-slate-500 whitespace-nowrap">{time}</div>
      <StatusPill status={status} />
      <div className="hidden md:flex gap-1.5">
        <button className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:border-slate-300">Reschedule</button>
        <button className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-100">Cancel</button>
      </div>
    </div>
  );
}

function MiniStat({ label, value, icon, accent = 'text-nuri-600' }: { label: string; value: number; icon: React.ReactNode; accent?: string }) {
  return (
    <Card className="p-3">
      <div className="flex items-center justify-between">
        <div className="text-xs font-semibold uppercase tracking-wide text-navy/50">{label}</div>
        <span className={`${accent} opacity-80`}>{icon}</span>
      </div>
      <div className={`mt-1 text-xl font-display font-extrabold ${accent}`}>{value}</div>
    </Card>
  );
}

function WalkinModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 bg-navy-deep/40 grid place-items-center p-4" onClick={onClose}>
      <div className="w-full max-w-md bg-white rounded-2xl shadow-pop p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-navy-deep">Walk-in registration</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
        </div>
        <div className="mt-3 space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-500">Patient name / NRIC</label>
            <input className="input mt-1" placeholder="Search or enter name" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500">Reason for visit</label>
            <input className="input mt-1" placeholder="e.g. Fever, cough" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500">Assign doctor</label>
            <select className="input mt-1">
              <option>Dr. Rachel Tan</option>
              <option>Dr. Grace Ng</option>
              <option>Dr. Emily Goh</option>
            </select>
          </div>
        </div>
        <div className="flex gap-2 mt-5">
          <button className="btn-outline btn-sm flex-1" onClick={onClose}>Cancel</button>
          <button className="btn-primary btn-sm flex-1" onClick={onClose}>Add to queue</button>
        </div>
        <p className="text-[11px] text-slate-400 mt-2 text-center">Demo only — no data is saved.</p>
      </div>
    </div>
  );
}

function toMin(hhmmStr: string): number {
  const [h, m] = hhmmStr.split(':').map(Number);
  return h * 60 + m;
}
function to12h(hhmmStr: string): string {
  const [h, m] = hhmmStr.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}
function dayIso(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString();
}
