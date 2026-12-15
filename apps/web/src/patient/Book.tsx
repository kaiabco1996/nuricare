import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Check, MapPin, Star, CalendarDays, Clock, ChevronRight, Loader2 } from 'lucide-react';
import { Card, Avatar, Logo } from '../ui';
import { api } from '../lib/api';
import { useApp } from '../lib/store';
import type { Clinic, Slot } from '../lib/types';
import { fmtDate } from '../lib/format';

function nextDays(n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export default function Book() {
  const { clinicId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { family, activePatient } = useApp();

  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [doctorId, setDoctorId] = useState<string>('');
  const [patientId, setPatientId] = useState<string>(searchParams.get('for') || activePatient?.id || '');
  const [date, setDate] = useState<string>(nextDays(1)[0]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [time, setTime] = useState<string>('');
  const [reason, setReason] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [booking, setBooking] = useState(false);

  const days = useMemo(() => nextDays(14), []);

  useEffect(() => {
    if (clinicId) {
      api.clinic(clinicId).then((c) => { setClinic(c); setDoctorId(c.doctors?.[0]?.id || ''); });
    } else {
      api.clinics().then(setClinics);
    }
  }, [clinicId]);

  useEffect(() => {
    if (!clinic) return;
    setLoadingSlots(true);
    setTime('');
    api.slots(clinic.id, date, doctorId || undefined).then((r) => {
      setSlots(r.slots);
      setLoadingSlots(false);
    });
  }, [clinic, date, doctorId]);

  const confirm = async () => {
    if (!clinic || !time || !patientId) return;
    setBooking(true);
    try {
      const appt = await api.book({
        clinicId: clinic.id,
        doctorId: doctorId || undefined,
        patientId,
        bookedByPatientId: activePatient?.id,
        date,
        time,
        reason,
      });
      navigate(`/patient/appointments/${appt.id}?booked=1`);
    } finally {
      setBooking(false);
    }
  };

  // Step 1: choose a clinic if none preselected
  if (!clinic) {
    return (
      <div>
        <h1 className="text-2xl font-extrabold text-navy-deep">Book an appointment</h1>
        <p className="text-navy/60 mt-1">Choose a clinic to continue.</p>
        <div className="grid md:grid-cols-2 gap-4 mt-5">
          {clinics.map((c) => (
            <button key={c.id} onClick={() => { setClinic(c); setDoctorId(c.doctors?.[0]?.id || ''); }} className="card p-4 text-left hover:border-nuri-300">
              <div className="font-bold text-navy-deep">{c.name}</div>
              <div className="text-sm text-navy/60 flex items-center gap-1 mt-1"><MapPin className="h-4 w-4" /> {c.area}</div>
              <div className="text-sm text-amber-600 flex items-center gap-1 mt-1"><Star className="h-4 w-4 fill-amber-400 stroke-amber-400" /> {c.rating} · {c.review_count} reviews</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const patient = family.find((p) => p.id === patientId);

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-2 text-sm text-navy/50 mb-2">
        <button onClick={() => navigate('/patient/clinics')} className="hover:text-navy">Clinics</button>
        <ChevronRight className="h-4 w-4" /> <span className="text-navy font-semibold">Book</span>
      </div>
      <h1 className="text-2xl font-extrabold text-navy-deep">{clinic.name}</h1>
      <div className="text-sm text-navy/60 flex items-center gap-1 mt-1"><MapPin className="h-4 w-4" /> {clinic.address}</div>

      {/* Who is this for */}
      <Card className="mt-5">
        <div className="text-sm font-semibold text-navy-deep mb-3">Who is this appointment for?</div>
        <div className="flex flex-wrap gap-2">
          {family.map((m) => (
            <button
              key={m.id}
              onClick={() => setPatientId(m.id)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${patientId === m.id ? 'border-nuri-500 bg-nuri-50' : 'border-paper-line hover:border-nuri-300'}`}
            >
              <Avatar name={m.name} seed={m.id} size={28} />
              <div className="text-left">
                <div className="text-sm font-semibold text-navy-deep">{m.name}</div>
                <div className="text-[11px] text-navy/50">{m.relationship}</div>
              </div>
              {patientId === m.id && <Check className="h-4 w-4 text-nuri-600" />}
            </button>
          ))}
        </div>
      </Card>

      {/* Doctor */}
      <Card className="mt-4">
        <div className="text-sm font-semibold text-navy-deep mb-3">Choose a doctor</div>
        <div className="grid sm:grid-cols-2 gap-2">
          {clinic.doctors?.map((d) => (
            <button
              key={d.id}
              onClick={() => setDoctorId(d.id)}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left ${doctorId === d.id ? 'border-nuri-500 bg-nuri-50' : 'border-paper-line hover:border-nuri-300'}`}
            >
              <Avatar name={d.name} seed={d.id} size={36} />
              <div>
                <div className="text-sm font-semibold text-navy-deep">{d.name}</div>
                <div className="text-[11px] text-navy/50">{d.specialty}</div>
              </div>
            </button>
          ))}
        </div>
      </Card>

      {/* Date */}
      <Card className="mt-4">
        <div className="text-sm font-semibold text-navy-deep mb-3 flex items-center gap-2"><CalendarDays className="h-4 w-4" /> Select a date</div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {days.map((d) => {
            const dd = new Date(d);
            const active = d === date;
            return (
              <button
                key={d}
                onClick={() => setDate(d)}
                className={`shrink-0 w-16 rounded-xl border py-2 text-center ${active ? 'border-nuri-500 bg-nuri-500 text-white' : 'border-paper-line hover:border-nuri-300 text-navy'}`}
              >
                <div className="text-[11px] font-semibold opacity-80">{dd.toLocaleDateString('en-SG', { weekday: 'short' })}</div>
                <div className="text-lg font-bold">{dd.getDate()}</div>
                <div className="text-[10px] opacity-70">{dd.toLocaleDateString('en-SG', { month: 'short' })}</div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Slots */}
      <Card className="mt-4">
        <div className="text-sm font-semibold text-navy-deep mb-3 flex items-center gap-2"><Clock className="h-4 w-4" /> Available times</div>
        {loadingSlots ? (
          <div className="flex items-center gap-2 text-navy/50 py-6 justify-center"><Loader2 className="h-4 w-4 animate-spin" /> Loading slots…</div>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {slots.map((s) => (
              <button
                key={s.time}
                disabled={!s.available}
                onClick={() => setTime(s.time)}
                className={`rounded-lg border py-2 text-sm font-semibold transition-colors ${
                  time === s.time ? 'border-nuri-500 bg-nuri-500 text-white'
                  : s.available ? 'border-paper-line hover:border-nuri-300 text-navy'
                  : 'border-transparent bg-paper text-navy/25 line-through cursor-not-allowed'
                }`}
              >
                {s.time}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Reason */}
      <Card className="mt-4">
        <div className="text-sm font-semibold text-navy-deep mb-2">Reason for visit (optional)</div>
        <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Fever and sore throat" />
      </Card>

      {/* Confirm */}
      <div className="sticky bottom-20 lg:bottom-4 mt-4">
        <Card className="flex items-center justify-between gap-4 shadow-pop">
          <div className="text-sm">
            <div className="text-navy/50">{patient?.name} · {clinic.doctors?.find((d) => d.id === doctorId)?.name}</div>
            <div className="font-bold text-navy-deep">{fmtDate(date)} {time ? `· ${time}` : ''}</div>
          </div>
          <button className="btn-primary" disabled={!time || booking} onClick={confirm}>
            {booking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Confirm booking
          </button>
        </Card>
      </div>
    </div>
  );
}
