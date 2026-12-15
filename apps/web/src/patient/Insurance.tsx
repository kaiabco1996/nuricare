import { Shield, ShieldCheck, CheckCircle2, Clock, Building2, Plus } from 'lucide-react';
import { Card, Badge, SectionTitle, MockBadge } from '../ui';
import { useApp } from '../lib/store';
import { fmtDate } from '../lib/format';
import { INSURANCE } from '../lib/mock';
import type { InsurancePlan } from '../lib/mock';

interface Claim {
  id: string;
  date: string;
  clinic: string;
  amount: number;
  status: 'Approved' | 'Processing';
}

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

const CLAIMS: Claim[] = [
  { id: 'CLM-77812', date: daysAgo(4), clinic: 'Nuri @ Orchard', amount: 68.0, status: 'Processing' },
  { id: 'CLM-77540', date: daysAgo(21), clinic: 'Nuri @ Orchard', amount: 92.5, status: 'Approved' },
  { id: 'CLM-77102', date: daysAgo(35), clinic: 'Nuri @ Jurong East', amount: 120.0, status: 'Approved' },
  { id: 'CLM-76680', date: daysAgo(120), clinic: 'Nuri @ Bishan', amount: 240.0, status: 'Approved' },
];

const fmtMoney = (n: number) => n.toLocaleString('en-SG', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export default function Insurance() {
  const { activePatient } = useApp();
  const primary = INSURANCE[0];

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Insurance</h1>
          <p className="text-navy/60 text-sm mt-0.5">Your digital insurance card and coverage.</p>
        </div>
        <MockBadge />
      </div>

      {/* Digital card */}
      <div className="mt-5 rounded-2xl bg-nuri-gradient text-white p-5 shadow-pop relative overflow-hidden">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" aria-hidden />
        <div className="absolute -right-4 top-16 h-24 w-24 rounded-full bg-white/10" aria-hidden />
        <div className="relative">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-white/70">Digital Insurance Card</div>
              <div className="text-2xl font-extrabold mt-1">{primary.provider}</div>
              <div className="text-white/80 text-sm">{primary.plan}</div>
            </div>
            <span className="grid place-items-center h-11 w-11 rounded-xl bg-white/20 backdrop-blur"><ShieldCheck className="h-6 w-6" /></span>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4">
            <Field label="Member" value={activePatient?.name || '—'} />
            <Field label="Policy No." value={primary.policyNo} />
            <Field label="Plan type" value={primary.type} />
            <Field label="Coverage" value={primary.coverage} />
          </div>
          <div className="mt-5 pt-4 border-t border-white/20 flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-1.5 font-semibold"><span className="h-2 w-2 rounded-full bg-emerald-300" /> Active</span>
            <span className="text-white/70">NuriCare · Integrated</span>
          </div>
        </div>
      </div>

      {/* Linked plans */}
      <div className="mt-5">
        <SectionTitle action={<button type="button" className="text-sm font-semibold text-nuri-600 inline-flex items-center gap-1"><Plus className="h-4 w-4" /> Link plan</button>}>Linked plans</SectionTitle>
        <div className="grid gap-3 md:grid-cols-2">
          {INSURANCE.map((plan) => (
            <PlanCard key={plan.policyNo} plan={plan} />
          ))}
        </div>
      </div>

      {/* Claims history */}
      <div className="mt-5">
        <SectionTitle>Claims history</SectionTitle>
        <Card className="p-0 divide-y divide-paper-line">
          {CLAIMS.map((c) => (
            <div key={c.id} className="flex items-center gap-3 p-4">
              <span className={`grid place-items-center h-9 w-9 rounded-lg shrink-0 ${c.status === 'Approved' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                {c.status === 'Approved' ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-navy-deep">{c.id}</div>
                <div className="text-xs text-navy/50 flex items-center gap-1"><Building2 className="h-3 w-3" /> {c.clinic} · {fmtDate(c.date)}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-navy-deep">${fmtMoney(c.amount)}</div>
                <Badge className={c.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}>{c.status}</Badge>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-white/60 font-semibold">{label}</div>
      <div className="font-semibold mt-0.5 truncate">{value}</div>
    </div>
  );
}

function PlanCard({ plan }: { plan: InsurancePlan }) {
  const pct = Math.min(100, Math.round((plan.used / plan.annualLimit) * 100));
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span className="grid place-items-center h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600"><Shield className="h-5 w-5" /></span>
          <div>
            <div className="font-bold text-navy-deep">{plan.provider}</div>
            <div className="text-xs text-navy/50">{plan.plan}</div>
          </div>
        </div>
        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Active</Badge>
      </div>

      <div className="mt-3 text-sm text-navy/60">{plan.type} · {plan.coverage}</div>
      <div className="mt-1 text-xs text-navy/40">Policy {plan.policyNo}</div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="text-navy/50">Annual limit used</span>
          <span className="font-semibold text-navy-deep">${fmtMoney(plan.used)} / ${fmtMoney(plan.annualLimit)}</span>
        </div>
        <div className="h-2 rounded-full bg-paper-line overflow-hidden">
          <div className="h-full rounded-full bg-nuri-gradient" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </Card>
  );
}
