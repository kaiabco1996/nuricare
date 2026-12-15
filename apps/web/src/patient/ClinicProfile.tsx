import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, Star, Clock, Shield, Phone, Navigation, ChevronLeft, Activity } from 'lucide-react';
import { Card, Avatar, Badge, SectionTitle } from '../ui';
import { api } from '../lib/api';
import type { Clinic, Queue } from '../lib/types';

export default function ClinicProfile() {
  const { id } = useParams();
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [queue, setQueue] = useState<Queue | null>(null);

  useEffect(() => {
    if (!id) return;
    api.clinic(id).then(setClinic);
    api.queue(id).then(setQueue);
  }, [id]);

  if (!clinic) return <div className="py-20 text-center text-navy/50">Loading…</div>;

  return (
    <div className="max-w-3xl">
      <Link to="/patient/clinics" className="inline-flex items-center gap-1 text-sm text-navy/50 hover:text-navy mb-3"><ChevronLeft className="h-4 w-4" /> Clinics</Link>

      <div className="rounded-3xl bg-nuri-gradient text-white p-6 shadow-card">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-extrabold">{clinic.name}</h1>
            <div className="text-white/80 text-sm flex items-center gap-1 mt-1"><MapPin className="h-4 w-4" /> {clinic.address}</div>
          </div>
          <Badge className="bg-white/20 text-white border-white/30"><Star className="h-3.5 w-3.5 fill-white stroke-white" /> {clinic.rating} · {clinic.review_count}</Badge>
        </div>
        <div className="flex gap-2 mt-4">
          <Link to={`/patient/book/${clinic.id}`} className="btn bg-white text-nuri-700 hover:bg-white/90 px-4 py-2.5">Book appointment</Link>
          <a href={`tel:${clinic.phone}`} className="btn bg-white/15 text-white hover:bg-white/25 px-4 py-2.5"><Phone className="h-4 w-4" /> Call</a>
          <button className="btn bg-white/15 text-white hover:bg-white/25 px-4 py-2.5"><Navigation className="h-4 w-4" /> Directions</button>
        </div>
      </div>

      {queue && (
        <Card className="mt-4 bg-nuri-50 border-nuri-200">
          <div className="flex items-center gap-3">
            <span className="grid place-items-center h-11 w-11 rounded-xl bg-white text-nuri-600 shadow-sm"><Activity className="h-5 w-5" /></span>
            <div>
              <div className="text-sm font-bold text-navy-deep">Live queue: {queue.stats.waiting} waiting</div>
              <div className="text-xs text-navy/60">Est. wait ~{queue.stats.estimatedWaitMin} min · Now serving #{queue.active.find((a) => a.status === 'in_consultation')?.queue_number ?? '—'}</div>
            </div>
          </div>
        </Card>
      )}

      <div className="grid sm:grid-cols-2 gap-4 mt-4">
        <Card>
          <SectionTitle>Opening hours</SectionTitle>
          <div className="space-y-1.5 text-sm">
            <Row label="Mon – Fri" value={clinic.opening_hours.mon_fri} />
            <Row label="Saturday" value={clinic.opening_hours.sat} />
            <Row label="Sunday" value={clinic.opening_hours.sun} />
          </div>
        </Card>
        <Card>
          <SectionTitle>Insurance accepted</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {clinic.insurers.map((i) => <span key={i} className="rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-xs font-semibold flex items-center gap-1"><Shield className="h-3 w-3" /> {i}</span>)}
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <SectionTitle>Specialties</SectionTitle>
        <div className="flex flex-wrap gap-1.5">
          {clinic.specialties.map((s) => <span key={s} className="rounded-full bg-nuri-50 text-nuri-700 px-3 py-1 text-sm font-semibold">{s}</span>)}
        </div>
      </Card>

      <Card className="mt-4">
        <SectionTitle>Our doctors</SectionTitle>
        <div className="grid sm:grid-cols-2 gap-3">
          {clinic.doctors?.map((d) => (
            <div key={d.id} className="flex items-center gap-3">
              <Avatar name={d.name} seed={d.id} size={40} />
              <div>
                <div className="text-sm font-semibold text-navy-deep">{d.name}</div>
                <div className="text-xs text-navy/50">{d.specialty}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-navy/60 flex items-center gap-2"><Clock className="h-4 w-4" /> {label}</span>
      <span className="font-semibold text-navy-deep">{value}</span>
    </div>
  );
}
