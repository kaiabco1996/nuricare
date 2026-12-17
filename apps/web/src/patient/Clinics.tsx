import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip } from 'react-leaflet';
import { Search, MapPin, Star, Clock, Shield, ChevronRight, Navigation, Phone, Map as MapIcon, List } from 'lucide-react';
import { Card, Badge, Pill, EmptyState } from '../ui';
import { api } from '../lib/api';
import { useApp } from '../lib/store';
import type { Clinic } from '../lib/types';
import rawData from '../data/sg-clinics.json';

interface SgClinic {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  address: string;
  phone: string | null;
  chas: boolean;
  registered: boolean;
}

const SG_CLINICS = rawData as SgClinic[];

const SG_CENTER: [number, number] = [1.3521, 103.8198];
const BRAND = '#2f6bff';
const MUTED = '#7c3aed'; // violet — contrasts with the map background
const LIST_CAP = 60;

export default function Clinics() {
  const { isEnabled } = useApp();
  const mapOn = isEnabled('map');
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [q, setQ] = useState('');
  const [view, setView] = useState<'map' | 'list'>(mapOn ? 'map' : 'list');

  useEffect(() => { api.clinics().then(setClinics); }, []);

  const query = q.trim().toLowerCase();

  const matches = (c: SgClinic) =>
    !query || c.name.toLowerCase().includes(query) || c.area.toLowerCase().includes(query);

  const filteredAll = useMemo(() => SG_CLINICS.filter(matches), [query]);
  const registered = useMemo(() => filteredAll.filter((c) => c.registered), [filteredAll]);
  const others = useMemo(() => filteredAll.filter((c) => !c.registered), [filteredAll]);

  const registeredCount = SG_CLINICS.filter((c) => c.registered).length;

  // Registered clinics from our backend (rich cards for list view), filtered by search.
  const ourClinics = clinics.filter((c) =>
    !query || c.name.toLowerCase().includes(query) ||
    c.area.toLowerCase().includes(query) ||
    c.specialties.some((s) => s.toLowerCase().includes(query))
  );

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-navy-deep">Find a clinic</h1>
      <p className="text-navy/60 mt-1">Explore clinics across Singapore. Blue pins are bookable on Nuri Care.</p>

      <div className="flex flex-col sm:flex-row gap-2 mt-4">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-navy/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} className="input pl-11" placeholder="Search clinics by name or area…" />
        </div>
        {mapOn && (
          <div className="flex gap-2 shrink-0">
            <Pill active={view === 'map'} onClick={() => setView('map')}>
              <span className="inline-flex items-center gap-1.5"><MapIcon className="h-4 w-4" /> Map</span>
            </Pill>
            <Pill active={view === 'list'} onClick={() => setView('list')}>
              <span className="inline-flex items-center gap-1.5"><List className="h-4 w-4" /> List</span>
            </Pill>
          </div>
        )}
      </div>

      {mapOn && view === 'map' ? (
        <MapView
          registered={registered}
          others={others}
          total={filteredAll.length}
          registeredCount={registeredCount}
        />
      ) : (
        <ListView ourClinics={ourClinics} others={others} />
      )}
    </div>
  );
}

function MapView({
  registered, others, total, registeredCount,
}: {
  registered: SgClinic[]; others: SgClinic[]; total: number; registeredCount: number;
}) {
  return (
    <div className="mt-4">
      <div className="relative rounded-2xl overflow-hidden border border-paper-line shadow-sm">
        <MapContainer center={SG_CENTER} zoom={11} scrollWheelZoom style={{ height: '70vh', width: '100%' }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap"
          />

          {/* Other clinics first so registered render on top */}
          {others.map((c) => (
            <CircleMarker
              key={c.id}
              center={[c.lat, c.lng]}
              radius={5}
              pathOptions={{ color: '#ffffff', fillColor: MUTED, fillOpacity: 0.9, weight: 1.5, opacity: 0.9 }}
            >
              <Popup>
                <div className="text-sm">
                  <div className="font-bold text-navy-deep">{c.name}</div>
                  <div className="text-navy/60 flex items-center gap-1 mt-0.5"><MapPin className="h-3.5 w-3.5" /> {c.area}</div>
                  <div className="text-navy/70 mt-1">{c.address}</div>
                  <div className="text-navy/70 mt-1 flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" /> {c.phone || 'Phone not listed'}
                  </div>
                  {c.chas && <div className="mt-1.5"><Badge className="bg-emerald-50 text-emerald-600 border-emerald-200">CHAS</Badge></div>}
                  <div className="mt-1.5 text-xs text-navy/50 italic">Not yet on Nuri Care — view only.</div>
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {registered.map((c) => (
            <CircleMarker
              key={c.id}
              center={[c.lat, c.lng]}
              radius={9}
              pathOptions={{ color: '#ffffff', fillColor: BRAND, fillOpacity: 1, weight: 2 }}
            >
              <Tooltip>{c.name}</Tooltip>
              <Popup>
                <div className="text-sm min-w-[200px]">
                  <div className="font-bold text-navy-deep">{c.name}</div>
                  <div className="text-navy/60 flex items-center gap-1 mt-0.5"><MapPin className="h-3.5 w-3.5" /> {c.area}</div>
                  <div className="text-navy/70 mt-1">{c.address}</div>
                  {c.phone && (
                    <div className="text-navy/70 mt-1 flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {c.phone}</div>
                  )}
                  {c.chas && <div className="mt-1.5"><Badge className="bg-emerald-50 text-emerald-600 border-emerald-200">CHAS</Badge></div>}
                  <div className="mt-2 flex items-center gap-2">
                    <Link to={`/patient/book/${c.id}`} className="btn-primary btn-sm flex-1 justify-center">Book appointment</Link>
                    <Link to={`/patient/clinics/${c.id}`} className="btn-outline btn-sm">Profile</Link>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>

        {/* Floating legend */}
        <div className="absolute bottom-3 left-3 z-[1000] bg-paper-card/95 backdrop-blur border border-paper-line rounded-xl shadow-md px-3 py-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ background: BRAND, boxShadow: '0 0 0 2px #fff' }} />
            <span className="text-navy/70 font-semibold">On Nuri Care (bookable)</span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="h-3 w-3 rounded-full" style={{ background: MUTED, boxShadow: '0 0 0 1.5px #fff' }} />
            <span className="text-navy/60">Other SG clinics (view only)</span>
          </div>
          <div className="mt-1.5 pt-1.5 border-t border-paper-line text-navy/50">
            Showing {total} clinics · {registeredCount} on Nuri Care
          </div>
        </div>
      </div>
    </div>
  );
}

function ListView({ ourClinics, others }: { ourClinics: Clinic[]; others: SgClinic[] }) {
  const shown = others.slice(0, LIST_CAP);
  const remaining = others.length - shown.length;

  return (
    <div className="mt-4 space-y-6">
      <section>
        <h2 className="text-lg font-display font-bold text-navy-deep mb-3">Our clinics</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {ourClinics.map((c) => (
            <Card key={c.id} className="hover:border-nuri-300 flex flex-col">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-bold text-navy-deep">{c.name}</div>
                  <div className="text-sm text-navy/60 flex items-center gap-1 mt-1"><MapPin className="h-4 w-4" /> {c.area}</div>
                </div>
                <Badge className="bg-amber-50 text-amber-600 border-amber-200"><Star className="h-3.5 w-3.5 fill-amber-400 stroke-amber-400" /> {c.rating}</Badge>
              </div>

              <div className="flex flex-wrap gap-1.5 mt-3">
                {c.specialties.slice(0, 3).map((s) => (
                  <span key={s} className="rounded-full bg-nuri-50 text-nuri-700 px-2.5 py-0.5 text-xs font-semibold">{s}</span>
                ))}
              </div>

              <div className="mt-3 space-y-1 text-sm text-navy/60">
                <div className="flex items-center gap-2"><Clock className="h-4 w-4" /> Mon–Fri {c.opening_hours.mon_fri}</div>
                <div className="flex items-center gap-2"><Shield className="h-4 w-4" /> {c.insurers.slice(0, 3).join(', ')}</div>
              </div>

              <div className="mt-4 pt-3 border-t border-paper-line flex items-center gap-2">
                <Link to={`/patient/book/${c.id}`} className="btn-primary btn-sm flex-1">Book appointment</Link>
                <Link to={`/patient/clinics/${c.id}`} className="btn-outline btn-sm"><ChevronRight className="h-4 w-4" /></Link>
              </div>
            </Card>
          ))}
          {ourClinics.length === 0 && (
            <div className="md:col-span-2">
              <EmptyState icon={<Navigation className="h-10 w-10" />} title="No Nuri Care clinics found" sub="Try a different search." />
            </div>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-display font-bold text-navy-deep mb-1">Other clinics in Singapore</h2>
        <p className="text-sm text-navy/50 mb-3">View-only listings — not yet bookable on Nuri Care.</p>
        {shown.length === 0 ? (
          <EmptyState icon={<MapPin className="h-10 w-10" />} title="No clinics found" sub="Try a different search." />
        ) : (
          <div className="space-y-2">
            {shown.map((c) => (
              <div key={c.id} className="card p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-navy-deep truncate">{c.name}</div>
                  <div className="text-sm text-navy/60 flex items-center gap-1 mt-0.5"><MapPin className="h-3.5 w-3.5 shrink-0" /> {c.area}</div>
                  <div className="text-sm text-navy/50 mt-0.5 truncate">{c.address}</div>
                  <div className="text-sm text-navy/50 mt-0.5 flex items-center gap-1"><Phone className="h-3.5 w-3.5 shrink-0" /> {c.phone || 'Phone not listed'}</div>
                </div>
                {c.chas && <Badge className="bg-emerald-50 text-emerald-600 border-emerald-200 shrink-0">CHAS</Badge>}
              </div>
            ))}
            {remaining > 0 && (
              <div className="text-center text-sm text-navy/50 py-2">
                +{remaining} more — search to narrow results
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
