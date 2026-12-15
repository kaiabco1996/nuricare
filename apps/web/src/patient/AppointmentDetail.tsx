import { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin, Phone, CalendarDays, Clock, CheckCircle2, ChevronLeft,
  QrCode, Navigation, XCircle, PartyPopper, Loader2, BellRing,
} from 'lucide-react';
import { Card, Avatar, StatusPill } from '../ui';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';
import { useApp } from '../lib/store';
import type { Appointment } from '../lib/types';
import { fmtDateLong, fmtTime } from '../lib/format';

export default function AppointmentDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const justBooked = params.get('booked') === '1';
  const navigate = useNavigate();
  const { activePatient } = useApp();
  const [appt, setAppt] = useState<Appointment | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => { if (id) api.appointment(id).then(setAppt); };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  // Live updates: subscribe to the patient room; refetch this appointment on any change.
  useEffect(() => {
    if (!activePatient) return;
    const socket = getSocket();
    socket.emit('join:patient', activePatient.id);
    const onUpdate = (appts: Appointment[]) => {
      const found = appts.find((a) => a.id === id);
      if (found) setAppt(found);
      else load();
    };
    socket.on('appointment:updated', onUpdate);
    return () => { socket.off('appointment:updated', onUpdate); };
    // eslint-disable-next-line
  }, [activePatient, id]);

  if (!appt) {
    return <div className="flex items-center gap-2 text-navy/50 py-20 justify-center"><Loader2 className="h-5 w-5 animate-spin" /> Loading…</div>;
  }

  const checkIn = async () => { setBusy(true); try { setAppt(await api.checkin(appt.id)); } finally { setBusy(false); } };
  const cancel = async () => { setBusy(true); try { setAppt(await api.cancel(appt.id)); } finally { setBusy(false); } };

  const inQueue = ['checked_in', 'called', 'in_consultation'].includes(appt.status);
  const peopleAhead = Math.max(0, (appt.position ?? 1) - 1); // position is 1-indexed
  const isCalled = appt.status === 'called';
  const isNext = appt.status === 'checked_in' && peopleAhead === 0; // first in line, waiting

  return (
    <div className="max-w-2xl">
      <button onClick={() => navigate('/patient/appointments')} className="inline-flex items-center gap-1 text-sm text-navy/50 hover:text-navy mb-3">
        <ChevronLeft className="h-4 w-4" /> Appointments
      </button>

      {justBooked && (
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800">
          <PartyPopper className="h-5 w-5" />
          <div className="text-sm font-semibold">Appointment confirmed! We've added it to your upcoming visits.</div>
        </div>
      )}

      {/* Live queue status */}
      {inQueue && (
        <Card className={`mb-4 overflow-hidden ${appt.status === 'in_consultation' ? 'bg-emerald-50 border-emerald-200' : (isCalled || isNext) ? 'bg-violet-50 border-violet-200' : 'bg-nuri-50 border-nuri-200'}`}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-navy/50">Live queue status</div>
              {appt.status === 'in_consultation' ? (
                <div className="mt-1 text-2xl font-extrabold text-emerald-700 flex items-center gap-2"><BellRing className="h-6 w-6" /> It's your turn — please proceed</div>
              ) : isCalled ? (
                <div className="mt-1 text-2xl font-extrabold text-violet-700 flex items-center gap-2"><BellRing className="h-6 w-6" /> You've been called — please proceed</div>
              ) : isNext ? (
                <div className="mt-1 text-2xl font-extrabold text-violet-700 flex items-center gap-2"><BellRing className="h-6 w-6" /> You're next!</div>
              ) : (
                <div className="mt-1 text-2xl font-extrabold text-nuri-700">{peopleAhead} {peopleAhead === 1 ? 'person' : 'people'} ahead of you</div>
              )}
              <div className="text-sm text-navy/60 mt-1">
                {appt.status !== 'in_consultation' && appt.estimatedWaitMin != null && (
                  <>Est. wait ~{appt.estimatedWaitMin} min · </>
                )}
                Now serving: <span className="font-semibold">{appt.nowServing ? `#${appt.nowServing}` : '—'}</span>
              </div>
            </div>
            <div className="text-center">
              <div className="text-[11px] font-semibold uppercase text-navy/40">Your no.</div>
              <div className="grid place-items-center h-16 w-16 rounded-2xl bg-white shadow-sm text-3xl font-extrabold text-nuri-600">{appt.queue_number}</div>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-white/60 flex items-center gap-2 text-xs text-navy/50">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> Updating live
          </div>
        </Card>
      )}

      {/* Details */}
      <Card>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Avatar name={appt.patient?.name || '?'} seed={appt.patient_id} size={44} />
            <div>
              <div className="font-bold text-navy-deep">{appt.patient?.name}</div>
              <div className="text-xs text-navy/50">{appt.patient?.relationship} · {appt.type === 'walkin' ? 'Walk-in' : 'Appointment'}</div>
            </div>
          </div>
          <StatusPill status={appt.status} />
        </div>

        <div className="mt-4 grid sm:grid-cols-2 gap-3 text-sm">
          <Info icon={<CalendarDays className="h-4 w-4" />} label="Date" value={fmtDateLong(appt.scheduled_at)} />
          <Info icon={<Clock className="h-4 w-4" />} label="Time" value={fmtTime(appt.scheduled_at)} />
          <Info icon={<Avatar name={appt.doctor?.name || 'Dr'} seed={appt.doctor_id || 'd'} size={16} />} label="Doctor" value={appt.doctor?.name || 'Any available'} />
          <Info icon={<CheckCircle2 className="h-4 w-4" />} label="Reason" value={appt.reason || '—'} />
        </div>

        <div className="mt-4 pt-4 border-t border-paper-line">
          <div className="font-semibold text-navy-deep">{appt.clinic?.name}</div>
          <div className="text-sm text-navy/60 flex items-center gap-1 mt-1"><MapPin className="h-4 w-4" /> {appt.clinic?.address}</div>
          <div className="flex gap-2 mt-3">
            <a className="btn-outline btn-sm" href={`tel:${appt.clinic?.phone}`}><Phone className="h-4 w-4" /> Call</a>
            <button className="btn-outline btn-sm"><Navigation className="h-4 w-4" /> Directions</button>
            <button className="btn-outline btn-sm"><QrCode className="h-4 w-4" /> QR check-in</button>
          </div>
        </div>
      </Card>

      {/* Actions */}
      <div className="mt-4 flex flex-wrap gap-2">
        {appt.status === 'booked' && (
          <>
            <button className="btn-primary" onClick={checkIn} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Check in now
            </button>
            <button className="btn-outline text-rose-600" onClick={cancel} disabled={busy}><XCircle className="h-4 w-4" /> Cancel</button>
          </>
        )}
        {appt.status === 'completed' && (
          <Link to="/patient/records" className="btn-primary">View visit summary →</Link>
        )}
      </div>

      {appt.status === 'booked' && (
        <p className="mt-3 text-xs text-navy/40">
          Tip: tap <span className="font-semibold">Check in now</span> and open the Clinic Portal → Queue to watch this appointment appear live.
        </p>
      )}
    </div>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="grid place-items-center h-8 w-8 rounded-lg bg-nuri-50 text-nuri-600">{icon}</span>
      <div>
        <div className="text-[11px] uppercase tracking-wide text-navy/40 font-semibold">{label}</div>
        <div className="text-navy-deep font-semibold">{value}</div>
      </div>
    </div>
  );
}
