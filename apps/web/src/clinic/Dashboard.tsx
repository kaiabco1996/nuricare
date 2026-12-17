import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, Activity, CheckCircle2, Clock, ListOrdered, CalendarDays,
  UserPlus, CreditCard, ArrowRight, BellRing,
} from 'lucide-react';
import { Card, Avatar, StatTile, SectionTitle, StatusPill, Badge } from '../ui';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';
import { useApp } from '../lib/store';
import type { Queue } from '../lib/types';
import { fmtTime, age } from '../lib/format';

export default function ClinicDashboard() {
  const { activeClinicId, isEnabled } = useApp();
  const [queue, setQueue] = useState<Queue | null>(null);

  useEffect(() => {
    const socket = getSocket();
    socket.emit('join:clinic', activeClinicId);
    const onUpdate = (q: Queue) => { if (q.clinicId === activeClinicId) setQueue(q); };
    socket.on('queue:updated', onUpdate);
    api.queue(activeClinicId).then(setQueue);
    return () => { socket.emit('leave:clinic', activeClinicId); socket.off('queue:updated', onUpdate); };
  }, [activeClinicId]);

  const waiting = queue?.active.filter((a) => a.status === 'checked_in') || [];
  const consulting = queue?.active.filter((a) => a.status === 'in_consultation') || [];

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-navy-deep">Today at a glance</h1>
      <p className="text-slate-500 text-sm">{new Date().toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
        <StatTile label="Waiting" value={queue?.stats.waiting ?? '—'} icon={<Users className="h-5 w-5" />} accent="text-amber-600" />
        <StatTile label="In consultation" value={queue?.stats.inConsultation ?? '—'} icon={<Activity className="h-5 w-5" />} accent="text-emerald-600" />
        <StatTile label="Completed" value={queue?.stats.completed ?? '—'} icon={<CheckCircle2 className="h-5 w-5" />} accent="text-slate-500" />
        <StatTile label="Expected" value={queue?.stats.expected ?? '—'} sub="not checked in" icon={<CalendarDays className="h-5 w-5" />} accent="text-nuri-600" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mt-5">
        <div className="lg:col-span-2">
          <SectionTitle action={<Link to="/clinic/queue" className="text-sm font-semibold text-nuri-600 inline-flex items-center gap-1">Open queue <ArrowRight className="h-4 w-4" /></Link>}>Live queue</SectionTitle>
          <Card className="p-0 divide-y divide-slate-100">
            {consulting.map((e) => (
              <div key={e.id} className="flex items-center gap-3 p-4 bg-emerald-50/50">
                <div className="grid place-items-center h-9 w-9 rounded-lg bg-white shadow-sm text-emerald-600 font-extrabold">{e.queue_number}</div>
                <div className="flex-1"><div className="text-sm font-bold text-navy-deep">{e.patient.name}</div><div className="text-xs text-slate-500">{e.reason} · {e.doctor?.name}</div></div>
                <StatusPill status={e.status} />
              </div>
            ))}
            {waiting.slice(0, 5).map((e) => (
              <div key={e.id} className="flex items-center gap-3 p-4">
                <div className="grid place-items-center h-9 w-9 rounded-lg bg-slate-100 text-nuri-600 font-extrabold">{e.queue_number}</div>
                <div className="flex-1"><div className="text-sm font-semibold text-navy-deep">{e.patient.name} <span className="text-slate-400 font-normal">· {age(e.patient.dob)}y</span></div><div className="text-xs text-slate-500">{e.reason} · {fmtTime(e.checked_in_at)}</div></div>
                <StatusPill status={e.status} />
              </div>
            ))}
            {waiting.length === 0 && consulting.length === 0 && <div className="p-6 text-center text-slate-400 text-sm">Queue is empty right now.</div>}
          </Card>
        </div>

        <div className="space-y-4">
          <SectionTitle>Quick actions</SectionTitle>
          <div className="grid gap-2">
            <QA to="/clinic/queue" icon={<ListOrdered className="h-5 w-5" />} label="Manage queue" sub="Call next, check-in" />
            <QA to="/clinic/appointments" icon={<CalendarDays className="h-5 w-5" />} label="Appointments" sub="Calendar & walk-ins" />
            <QA to="/clinic/patients" icon={<UserPlus className="h-5 w-5" />} label={isEnabled('emr') ? 'Patients & EMR' : 'Patients'} sub={isEnabled('emr') ? 'Records & history' : 'Directory'} />
            {isEnabled('payments') && <QA to="/clinic/billing" icon={<CreditCard className="h-5 w-5" />} label="Billing" sub="Invoices & payments" />}
          </div>
          <Card className="bg-nuri-gradient text-white border-transparent">
            <div className="flex items-center gap-2 text-sm font-semibold"><BellRing className="h-4 w-4" /> Reminder</div>
            <div className="text-white/90 text-sm mt-1">Patients booking or checking in on the Patient Portal appear here live.</div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function QA({ to, icon, label, sub }: { to: string; icon: React.ReactNode; label: string; sub: string }) {
  return (
    <Link to={to} className="card p-3 flex items-center gap-3 hover:border-nuri-300">
      <span className="grid place-items-center h-10 w-10 rounded-xl bg-nuri-50 text-nuri-600">{icon}</span>
      <div className="flex-1"><div className="text-sm font-bold text-navy-deep">{label}</div><div className="text-xs text-slate-500">{sub}</div></div>
      <ArrowRight className="h-4 w-4 text-slate-300" />
    </Link>
  );
}
