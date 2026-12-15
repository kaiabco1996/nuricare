import { useEffect, useState } from 'react';
import {
  Building2, Stethoscope, UsersRound, DollarSign, Clock, Plus, Loader2, Trash2,
} from 'lucide-react';
import { Card, Avatar, Badge, SectionTitle, MockBadge } from '../ui';
import { api } from '../lib/api';
import { useApp } from '../lib/store';
import type { Clinic } from '../lib/types';

interface Staff { name: string; role: 'Receptionist' | 'Nurse' | 'Admin'; email: string; status: 'Active' | 'Invited'; }
const STAFF: Staff[] = [
  { name: 'Nurul Aisyah', role: 'Nurse', email: 'aisyah@nuricare.sg', status: 'Active' },
  { name: 'Priscilla Tan', role: 'Receptionist', email: 'priscilla@nuricare.sg', status: 'Active' },
  { name: 'Rahim Osman', role: 'Admin', email: 'rahim@nuricare.sg', status: 'Active' },
  { name: 'Chloe Lim', role: 'Receptionist', email: 'chloe@nuricare.sg', status: 'Invited' },
];

interface Fee { code: string; service: string; fee: number; }
const FEES: Fee[] = [
  { code: 'CON-STD', service: 'Standard consultation', fee: 45 },
  { code: 'CON-LONG', service: 'Extended consultation (>20 min)', fee: 70 },
  { code: 'CON-ACUTE', service: 'Acute / after-hours visit', fee: 90 },
  { code: 'PROC-DRESS', service: 'Wound dressing', fee: 35 },
  { code: 'MC-ISSUE', service: 'Medical certificate', fee: 12.5 },
  { code: 'VAC-FLU', service: 'Influenza vaccination', fee: 28 },
];

const DAYS: { key: string; label: string }[] = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
];

function hoursFor(day: string, oh: Record<string, string> = {}): string {
  if (['mon', 'tue', 'wed', 'thu', 'fri'].includes(day)) return oh.mon_fri ?? '08:30–20:00';
  if (day === 'sat') return oh.sat ?? '09:00–17:00';
  return oh.sun ?? '09:00–13:00';
}

function Toggle({ on }: { on: boolean }) {
  const [checked, setChecked] = useState(on);
  return (
    <button
      onClick={() => setChecked((c) => !c)}
      className={`relative h-6 w-11 rounded-full transition-colors ${checked ? 'bg-nuri-500' : 'bg-slate-300'}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  );
}

export default function Settings() {
  const { activeClinicId } = useApp();
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api.clinic(activeClinicId)
      .then((c) => { if (alive) setClinic(c); })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [activeClinicId]);

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Clinic settings</h1>
          <p className="text-slate-500 text-sm">Manage your clinic profile, team and fees.</p>
        </div>
        <MockBadge />
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400"><Loader2 className="h-5 w-5 animate-spin inline" /> Loading settings…</div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4 mt-4">
          <ClinicInfo clinic={clinic} />
          <Doctors clinic={clinic} />
          <StaffAccounts />
          <OperatingHours clinic={clinic} />
          <Fees />
        </div>
      )}
    </div>
  );
}

function ClinicInfo({ clinic }: { clinic: Clinic | null }) {
  return (
    <Card>
      <SectionTitle action={<span className="grid place-items-center h-9 w-9 rounded-xl bg-nuri-50 text-nuri-600"><Building2 className="h-5 w-5" /></span>}>
        Clinic information
      </SectionTitle>
      <div className="space-y-3">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">Clinic name</label>
          <input className="input mt-1" defaultValue={clinic?.name ?? ''} />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">Address</label>
          <input className="input mt-1" defaultValue={clinic?.address ?? ''} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">Phone</label>
            <input className="input mt-1" defaultValue={clinic?.phone ?? ''} />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">Area</label>
            <input className="input mt-1" defaultValue={clinic?.area ?? ''} />
          </div>
        </div>
        <button className="btn-primary btn-sm">Save changes</button>
      </div>
    </Card>
  );
}

function Doctors({ clinic }: { clinic: Clinic | null }) {
  const doctors = clinic?.doctors ?? [];
  return (
    <Card>
      <SectionTitle action={<button className="btn-outline btn-sm"><Plus className="h-4 w-4" /> Add doctor</button>}>
        Doctors
      </SectionTitle>
      {doctors.length === 0 ? (
        <div className="text-center py-8 text-slate-400 text-sm">No doctors listed for this clinic.</div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {doctors.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-2.5 first:pt-0">
              <Avatar name={d.name} seed={d.id} size={38} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-navy-deep truncate">{d.name}</div>
                <div className="text-xs text-slate-500">{d.specialty}</div>
              </div>
              <span className="grid place-items-center h-8 w-8 rounded-lg bg-nuri-50 text-nuri-600"><Stethoscope className="h-4 w-4" /></span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function StaffAccounts() {
  return (
    <Card>
      <SectionTitle action={<button className="btn-outline btn-sm"><Plus className="h-4 w-4" /> Invite</button>}>
        Staff accounts
      </SectionTitle>
      <ul className="divide-y divide-slate-100">
        {STAFF.map((s) => (
          <li key={s.email} className="flex items-center gap-3 py-2.5 first:pt-0">
            <span className="grid place-items-center h-9 w-9 rounded-xl bg-slate-100 text-slate-500"><UsersRound className="h-4 w-4" /></span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-navy-deep truncate">{s.name}</div>
              <div className="text-xs text-slate-500 truncate">{s.role} · {s.email}</div>
            </div>
            <Badge className={s.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}>{s.status}</Badge>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function OperatingHours({ clinic }: { clinic: Clinic | null }) {
  return (
    <Card>
      <SectionTitle action={<span className="grid place-items-center h-9 w-9 rounded-xl bg-nuri-50 text-nuri-600"><Clock className="h-5 w-5" /></span>}>
        Operating hours
      </SectionTitle>
      <div className="divide-y divide-slate-100">
        {DAYS.map((d) => {
          const hrs = hoursFor(d.key, clinic?.opening_hours);
          const closed = hrs.toLowerCase() === 'closed';
          return (
            <div key={d.key} className="flex items-center gap-3 py-2.5 first:pt-0">
              <span className="text-sm font-semibold text-navy-deep w-24">{d.label}</span>
              <input className="input flex-1 py-1.5 text-sm" defaultValue={closed ? '' : hrs} placeholder="Closed" />
              <Toggle on={!closed} />
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Fees() {
  return (
    <Card className="lg:col-span-2">
      <SectionTitle action={<span className="grid place-items-center h-9 w-9 rounded-xl bg-nuri-50 text-nuri-600"><DollarSign className="h-5 w-5" /></span>}>
        Consultation fees
      </SectionTitle>
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[520px]">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-400 border-b border-slate-200">
              <th className="py-2 pr-3 font-semibold">Code</th>
              <th className="py-2 pr-3 font-semibold">Service</th>
              <th className="py-2 pr-3 font-semibold">Fee (SGD)</th>
              <th className="py-2 pr-3 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {FEES.map((f) => (
              <tr key={f.code} className="text-navy-deep">
                <td className="py-2 pr-3 font-mono text-xs text-slate-500">{f.code}</td>
                <td className="py-2 pr-3 font-semibold">{f.service}</td>
                <td className="py-2 pr-3">
                  <div className="inline-flex items-center rounded-lg border border-slate-200 overflow-hidden">
                    <span className="px-2 text-slate-400 bg-slate-50">$</span>
                    <input className="w-20 px-2 py-1 focus:outline-none" defaultValue={f.fee.toFixed(2)} />
                  </div>
                </td>
                <td className="py-2 pr-3 text-right">
                  <button className="text-slate-400 hover:text-rose-500"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="btn-outline btn-sm mt-3"><Plus className="h-4 w-4" /> Add fee item</button>
    </Card>
  );
}
