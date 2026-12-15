import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Plus, MapPin, ChevronRight } from 'lucide-react';
import { Card, Avatar, StatusPill, Pill, EmptyState } from '../ui';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';
import { useApp } from '../lib/store';
import type { Appointment } from '../lib/types';
import { fmtDate, fmtTime } from '../lib/format';

export default function Appointments() {
  const { activePatient } = useApp();
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');

  useEffect(() => {
    if (!activePatient) return;
    api.appointments(activePatient.id).then(setAppts);
    const socket = getSocket();
    socket.emit('join:patient', activePatient.id);
    const onUpdate = (list: Appointment[]) => setAppts(list);
    socket.on('appointment:updated', onUpdate);
    return () => { socket.off('appointment:updated', onUpdate); };
  }, [activePatient]);

  const ACTIVE = ['booked', 'checked_in', 'called', 'in_consultation'];
  const upcoming = appts.filter((a) => ACTIVE.includes(a.status)).sort((a, b) => +new Date(a.scheduled_at) - +new Date(b.scheduled_at));
  const past = appts.filter((a) => !ACTIVE.includes(a.status)).sort((a, b) => +new Date(b.scheduled_at) - +new Date(a.scheduled_at));
  const list = tab === 'upcoming' ? upcoming : past;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-navy-deep">Appointments</h1>
        <Link to="/patient/book" className="btn-primary btn-sm"><Plus className="h-4 w-4" /> Book</Link>
      </div>

      <div className="flex gap-2 mt-4">
        <Pill active={tab === 'upcoming'} onClick={() => setTab('upcoming')}>Upcoming ({upcoming.length})</Pill>
        <Pill active={tab === 'past'} onClick={() => setTab('past')}>Past ({past.length})</Pill>
      </div>

      <div className="mt-4 space-y-3">
        {list.length === 0 && (
          <EmptyState icon={<CalendarDays className="h-10 w-10" />} title={`No ${tab} appointments`} sub={tab === 'upcoming' ? 'Book a visit to get started.' : undefined} />
        )}
        {list.map((a) => (
          <Link key={a.id} to={`/patient/appointments/${a.id}`}>
            <Card className="flex items-center gap-4 hover:border-nuri-300">
              <div className="text-center shrink-0 w-14">
                <div className="text-xs font-semibold text-nuri-600 uppercase">{new Date(a.scheduled_at).toLocaleDateString('en-SG', { month: 'short' })}</div>
                <div className="text-2xl font-extrabold text-navy-deep leading-none">{new Date(a.scheduled_at).getDate()}</div>
                <div className="text-[11px] text-navy/50">{fmtTime(a.scheduled_at)}</div>
              </div>
              <div className="h-12 w-px bg-paper-line" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Avatar name={a.patient?.name || '?'} seed={a.patient_id} size={22} />
                  <span className="text-sm font-semibold text-navy-deep truncate">{a.patient?.name}</span>
                  {a.queue_number && <span className="text-[11px] font-bold text-nuri-600">#{a.queue_number}</span>}
                </div>
                <div className="text-sm text-navy/70 truncate mt-0.5">{a.doctor?.name} · {a.reason || 'General consultation'}</div>
                <div className="text-xs text-navy/50 flex items-center gap-1 mt-0.5"><MapPin className="h-3.5 w-3.5" /> {a.clinic?.name}</div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <StatusPill status={a.status} />
                <ChevronRight className="h-4 w-4 text-navy/30" />
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
