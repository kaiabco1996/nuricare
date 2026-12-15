import { Link } from 'react-router-dom';
import { Users, Plus, ShieldCheck, ChevronRight, IdCard, Cake } from 'lucide-react';
import { Card, Avatar, Badge, SectionTitle, MockBadge } from '../ui';
import { useApp } from '../lib/store';
import { age } from '../lib/format';
import type { Patient } from '../lib/types';

const PERMISSION: Record<string, { label: string; className: string }> = {
  Self: { label: 'You', className: 'bg-nuri-50 text-nuri-700 border-nuri-200' },
  Mother: { label: 'Full access', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  Father: { label: 'Full access', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  Son: { label: 'Guardian', className: 'bg-violet-50 text-violet-700 border-violet-200' },
  Daughter: { label: 'Guardian', className: 'bg-violet-50 text-violet-700 border-violet-200' },
};

export default function Family() {
  const { family, activePatient } = useApp();
  const perm = (p: Patient) => PERMISSION[p.relationship] || { label: 'View only', className: 'bg-slate-100 text-slate-600 border-slate-200' };

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">My Family</h1>
          <p className="text-navy/60 text-sm mt-0.5">Manage care for everyone under your account.</p>
        </div>
        <MockBadge />
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {family.map((m) => {
          const isSelf = m.id === activePatient?.id;
          const p = perm(m);
          return (
            <Card key={m.id} className={`flex flex-col ${isSelf ? 'border-nuri-300 ring-1 ring-nuri-200' : 'hover:border-nuri-300'} transition-all`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <Avatar name={m.name} seed={m.id} size={48} />
                  <div>
                    <div className="font-bold text-navy-deep leading-tight">{m.name}</div>
                    <div className="text-xs text-navy/50">{isSelf ? 'Myself' : m.relationship}</div>
                  </div>
                </div>
                {isSelf && <Badge className="bg-nuri-500 text-white border-nuri-500">Myself</Badge>}
              </div>

              <div className="mt-4 space-y-2 text-sm">
                <Row icon={<Cake className="h-4 w-4" />} label="Age" value={`${age(m.dob)} yrs · ${m.gender}`} />
                <Row icon={<IdCard className="h-4 w-4" />} label="NRIC" value={m.nric_masked} />
                <Row icon={<ShieldCheck className="h-4 w-4" />} label="Access" value={<Badge className={p.className}>{p.label}</Badge>} />
              </div>

              <div className="mt-4 pt-4 border-t border-paper-line">
                <Link to="/patient/profile" className="btn-outline btn-sm w-full justify-between">
                  {isSelf ? 'View profile' : 'View profile'} <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>
          );
        })}

        {/* Add dependent */}
        <button
          type="button"
          className="rounded-2xl border-2 border-dashed border-paper-line hover:border-nuri-300 hover:bg-nuri-50/40 transition-colors p-5 grid place-items-center text-center min-h-[220px]"
        >
          <div>
            <span className="grid place-items-center h-12 w-12 rounded-2xl bg-nuri-50 text-nuri-600 mx-auto"><Plus className="h-6 w-6" /></span>
            <div className="mt-3 font-bold text-navy-deep">Add Dependent</div>
            <div className="text-xs text-navy/50 mt-1">Link a child, parent or spouse to your account.</div>
          </div>
        </button>
      </div>

      <Card className="mt-5 flex items-start gap-3 bg-nuri-50/50 border-nuri-100">
        <span className="grid place-items-center h-9 w-9 rounded-lg bg-white text-nuri-600 shrink-0"><Users className="h-4 w-4" /></span>
        <div className="text-sm text-navy/70">
          <span className="font-semibold text-navy-deep">Caregiver access.</span> As the account holder you can book appointments, view records and settle bills for your dependents. Adult dependents can revoke access anytime.
        </div>
      </Card>
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="inline-flex items-center gap-1.5 text-navy/50"><span className="text-nuri-500">{icon}</span>{label}</span>
      <span className="font-semibold text-navy-deep">{value}</span>
    </div>
  );
}
