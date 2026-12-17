import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarPlus, Building2, Users, CreditCard, MapPin, ArrowRight,
  Activity, Shield, Pill, ChevronRight, Clock,
} from 'lucide-react';
import { Card, Avatar, StatusPill, StatTile, SectionTitle } from '../ui';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';
import { useApp } from '../lib/store';
import type { Appointment } from '../lib/types';
import { fmtDate, fmtTime } from '../lib/format';
import { INVOICES, MEDS, INSURANCE } from '../lib/mock';

import type { FeatureName } from '../lib/features';

const QUICK: { to: string; label: string; icon: typeof CalendarPlus; color: string; feature?: FeatureName }[] = [
  { to: '/patient/book', label: 'Book Appointment', icon: CalendarPlus, color: 'bg-nuri-gradient' },
  { to: '/patient/clinics', label: 'Find Clinic', icon: Building2, color: 'bg-navy' },
  { to: '/patient/family', label: 'View Family', icon: Users, color: 'bg-teal-mid' },
  { to: '/patient/payments', label: 'Make Payment', icon: CreditCard, color: 'bg-emerald-500', feature: 'payments' },
];

export default function Dashboard() {
  const { activePatient, isEnabled } = useApp();
  const [appts, setAppts] = useState<Appointment[]>([]);

  useEffect(() => {
    if (!activePatient) return;
    api.appointments(activePatient.id).then(setAppts);
    const socket = getSocket();
    socket.emit('join:patient', activePatient.id);
    const onUpdate = (list: Appointment[]) => setAppts(list);
    socket.on('appointment:updated', onUpdate);
    return () => { socket.off('appointment:updated', onUpdate); };
  }, [activePatient]);

  const active = ['booked', 'checked_in', 'called', 'in_consultation'];
  const upcoming = appts.filter((a) => active.includes(a.status)).sort((a, b) => +new Date(a.scheduled_at) - +new Date(b.scheduled_at));
  const next = upcoming[0];
  const outstanding = INVOICES.filter((i) => i.status === 'Outstanding').reduce((s, i) => s + i.amount, 0);
  const meds = MEDS[activePatient?.id || ''] || [];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-navy/50">{greeting},</div>
          <h1 className="text-2xl font-extrabold text-navy-deep">{activePatient?.name?.split(' ')[0]} 👋</h1>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">
        {QUICK.filter((q) => !q.feature || isEnabled(q.feature)).map(({ to, label, icon: Icon, color }) => (
          <Link key={to} to={to} className="card p-4 hover:border-nuri-300 hover:shadow-pop transition-all">
            <span className={`grid place-items-center h-10 w-10 rounded-xl text-white ${color}`}><Icon className="h-5 w-5" /></span>
            <div className="mt-3 text-sm font-bold text-navy-deep leading-tight">{label}</div>
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mt-5">
        {/* Next appointment (real) */}
        <div className="lg:col-span-2">
          <SectionTitle action={<Link to="/patient/appointments" className="text-sm font-semibold text-nuri-600">See all</Link>}>Upcoming appointment</SectionTitle>
          {next ? (
            <Link to={`/patient/appointments/${next.id}`}>
              <Card className="hover:border-nuri-300 bg-nuri-gradient text-white border-transparent">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-white/70">{next.status === 'booked' ? 'Booked' : 'In progress'}</div>
                    <div className="text-xl font-extrabold mt-1">{next.reason || 'General consultation'}</div>
                    <div className="text-white/80 text-sm mt-1 flex items-center gap-2"><Clock className="h-4 w-4" /> {fmtDate(next.scheduled_at)} · {fmtTime(next.scheduled_at)}</div>
                    <div className="text-white/80 text-sm flex items-center gap-2 mt-0.5"><MapPin className="h-4 w-4" /> {next.clinic?.name}</div>
                  </div>
                  <div className="text-right">
                    <Avatar name={next.patient?.name || '?'} seed={next.patient_id} size={40} className="ring-2 ring-white/40" />
                    {next.queue_number && <div className="mt-2 text-2xl font-extrabold">#{next.queue_number}</div>}
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-white/20 flex items-center justify-between text-sm">
                  <span className="text-white/80">{next.doctor?.name}</span>
                  <span className="inline-flex items-center gap-1 font-semibold">View details <ArrowRight className="h-4 w-4" /></span>
                </div>
              </Card>
            </Link>
          ) : (
            <Card className="text-center py-8">
              <div className="text-navy/60">No upcoming appointments.</div>
              <Link to="/patient/book" className="btn-primary btn-sm mt-3 inline-flex"><CalendarPlus className="h-4 w-4" /> Book now</Link>
            </Card>
          )}

          {/* Recent activity */}
          <div className="mt-5">
            <SectionTitle action={<Link to="/patient/records" className="text-sm font-semibold text-nuri-600">Records</Link>}>Recent activity</SectionTitle>
            <Card className="divide-y divide-paper-line p-0">
              {appts.filter((a) => a.status === 'completed').slice(0, 3).map((a) => (
                <div key={a.id} className="flex items-center gap-3 p-4">
                  <span className="grid place-items-center h-9 w-9 rounded-lg bg-nuri-50 text-nuri-600"><Activity className="h-4 w-4" /></span>
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-navy-deep">{a.reason || 'Consultation'}</div>
                    <div className="text-xs text-navy/50">{a.clinic?.name} · {fmtDate(a.scheduled_at)}</div>
                  </div>
                  <StatusPill status={a.status} />
                </div>
              ))}
              {appts.filter((a) => a.status === 'completed').length === 0 && (
                <div className="p-4 text-sm text-navy/50">No recent visits yet.</div>
              )}
            </Card>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {isEnabled('payments') && (
            <StatTile label="Outstanding" value={`$${outstanding.toFixed(2)}`} sub={outstanding > 0 ? 'Tap Payments to settle' : 'All settled'} icon={<CreditCard className="h-5 w-5" />} accent={outstanding > 0 ? 'text-rose-600' : 'text-emerald-600'} />
          )}

          {isEnabled('insurance') && (
          <Card>
            <SectionTitle action={<Link to="/patient/insurance" className="text-sm font-semibold text-nuri-600"><ChevronRight className="h-4 w-4" /></Link>}>Insurance</SectionTitle>
            <div className="flex items-center gap-3">
              <span className="grid place-items-center h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600"><Shield className="h-5 w-5" /></span>
              <div>
                <div className="text-sm font-bold text-navy-deep">{INSURANCE[0].provider} · Active</div>
                <div className="text-xs text-navy/50">{INSURANCE[0].plan}</div>
              </div>
            </div>
          </Card>
          )}

          {isEnabled('medications') && (
          <Card>
            <SectionTitle action={<Link to="/patient/medications" className="text-sm font-semibold text-nuri-600"><ChevronRight className="h-4 w-4" /></Link>}>Medications</SectionTitle>
            {meds.length ? (
              <div className="space-y-2">
                {meds.slice(0, 2).map((m) => (
                  <div key={m.name} className="flex items-center gap-3">
                    <span className="grid place-items-center h-9 w-9 rounded-lg bg-nuri-50 text-nuri-600"><Pill className="h-4 w-4" /></span>
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-navy-deep">{m.name} <span className="text-navy/40 font-normal">{m.dose}</span></div>
                      <div className="text-xs text-navy/50">Next: {m.nextDose}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : <div className="text-sm text-navy/50">No active medications.</div>}
          </Card>
          )}
        </div>
      </div>
    </div>
  );
}
