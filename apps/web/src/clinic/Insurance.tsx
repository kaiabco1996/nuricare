import { useState } from 'react';
import {
  ShieldCheck, Search, Building2, FileCheck2, History, CheckCircle2,
  Loader2, XCircle, CreditCard, Users,
} from 'lucide-react';
import { Card, Pill, Badge, MockBadge, SectionTitle } from '../ui';

const CORPORATE = [
  { name: 'AIA Corporate Panel', insurer: 'AIA', employees: 1240, ward: 'Ward A / Private', copay: '10%', status: 'Active' },
  { name: 'Great Eastern Panel', insurer: 'Great Eastern', employees: 860, ward: 'Ward A', copay: '15%', status: 'Active' },
  { name: 'Prudential PRUWorks', insurer: 'Prudential', employees: 540, ward: 'Ward B1', copay: '20%', status: 'Active' },
  { name: 'NTUC Income Corporate', insurer: 'Income', employees: 320, ward: 'Ward A', copay: '10%', status: 'Renewal due' },
  { name: 'MHC Medical Network', insurer: 'MHC', employees: 2100, ward: 'GP cashless', copay: '$0 cap $30', status: 'Active' },
];

type ClaimStatus = 'Approved' | 'Processing' | 'Rejected';
interface Claim { id: string; patient: string; insurer: string; amount: number; date: string; status: ClaimStatus; }

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toLocaleDateString('en-SG', { day: 'numeric', month: 'short' });
};

const CLAIMS: Claim[] = [
  { id: 'CLM-4821', patient: 'Daniel Ong', insurer: 'AIA', amount: 92.5, date: daysAgo(1), status: 'Processing' },
  { id: 'CLM-4820', patient: 'Mary Ong', insurer: 'Great Eastern', amount: 120.0, date: daysAgo(2), status: 'Approved' },
  { id: 'CLM-4815', patient: 'Tan Wei Ming', insurer: 'Prudential', amount: 68.0, date: daysAgo(3), status: 'Approved' },
  { id: 'CLM-4809', patient: 'John Lee', insurer: 'Income', amount: 45.0, date: daysAgo(4), status: 'Rejected' },
  { id: 'CLM-4801', patient: 'Aisha Rahman', insurer: 'MHC', amount: 30.0, date: daysAgo(5), status: 'Approved' },
];

const HISTORY: Claim[] = [
  { id: 'CLM-4780', patient: 'Daniel Ong', insurer: 'AIA', amount: 88.0, date: daysAgo(21), status: 'Approved' },
  { id: 'CLM-4762', patient: 'Mary Ong', insurer: 'Great Eastern', amount: 150.0, date: daysAgo(35), status: 'Approved' },
  { id: 'CLM-4740', patient: 'Ethan Ong', insurer: 'AIA', amount: 60.0, date: daysAgo(60), status: 'Rejected' },
  { id: 'CLM-4712', patient: 'John Lee', insurer: 'Income', amount: 42.0, date: daysAgo(75), status: 'Approved' },
];

const TABS = [
  { key: 'verify', label: 'Verify coverage' },
  { key: 'corporate', label: 'Corporate plans' },
  { key: 'claims', label: 'Claims' },
  { key: 'history', label: 'Claims history' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

function claimBadge(s: ClaimStatus) {
  if (s === 'Approved') return <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200"><CheckCircle2 className="h-3.5 w-3.5" /> Approved</Badge>;
  if (s === 'Processing') return <Badge className="bg-amber-50 text-amber-700 border-amber-200"><Loader2 className="h-3.5 w-3.5" /> Processing</Badge>;
  return <Badge className="bg-rose-50 text-rose-700 border-rose-200"><XCircle className="h-3.5 w-3.5" /> Rejected</Badge>;
}

export default function ClinicInsurance() {
  const [tab, setTab] = useState<TabKey>('verify');

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Insurance</h1>
          <p className="text-slate-500 text-sm">Coverage verification, corporate panels and claims.</p>
        </div>
        <MockBadge />
      </div>

      <div className="flex flex-wrap gap-2 mt-4">
        {TABS.map((t) => (
          <Pill key={t.key} active={tab === t.key} onClick={() => setTab(t.key)}>{t.label}</Pill>
        ))}
      </div>

      <div className="mt-4">
        {tab === 'verify' && <Verify />}
        {tab === 'corporate' && <Corporate />}
        {tab === 'claims' && <ClaimsTable title="Submitted claims" rows={CLAIMS} icon={<FileCheck2 className="h-5 w-5" />} />}
        {tab === 'history' && <ClaimsTable title="Claims history" rows={HISTORY} icon={<History className="h-5 w-5" />} />}
      </div>
    </div>
  );
}

function Verify() {
  const [checked, setChecked] = useState(false);
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card>
        <SectionTitle>Verify patient coverage</SectionTitle>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">Patient NRIC</label>
            <input className="input mt-1" placeholder="S••••567A" />
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">Insurer</label>
            <select className="input mt-1">
              <option>AIA</option>
              <option>Great Eastern</option>
              <option>Prudential</option>
              <option>NTUC Income</option>
              <option>MHC Medical Network</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">Policy number</label>
            <input className="input mt-1" placeholder="AIA-88213445" />
          </div>
          <button className="btn-primary w-full" onClick={() => setChecked(true)}>
            <Search className="h-4 w-4" /> Check coverage
          </button>
        </div>
      </Card>

      <Card className={checked ? 'border-emerald-200 bg-emerald-50/40' : ''}>
        <SectionTitle>Result</SectionTitle>
        {!checked ? (
          <div className="text-center py-10 text-slate-400 text-sm">
            <ShieldCheck className="h-8 w-8 mx-auto mb-2 opacity-50" />
            Enter policy details and check coverage.
          </div>
        ) : (
          <div>
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200"><CheckCircle2 className="h-4 w-4" /> Covered</Badge>
            <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
              <Field label="Plan" value="HealthShield Gold Max" />
              <Field label="Entitlement" value="Ward A / Private" />
              <Field label="Co-payment" value="10%" />
              <Field label="Annual limit" value="$1,000,000" />
              <Field label="Used to date" value="$8,400" />
              <Field label="Pre-authorisation" value="Not required" />
            </div>
            <div className="mt-4 rounded-xl bg-white border border-emerald-200 p-3 text-sm text-emerald-800">
              Cashless billing available at point of care. Estimated patient co-pay for today: <span className="font-bold">$6.80</span>.
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</div>
      <div className="text-navy-deep font-semibold mt-0.5">{value}</div>
    </div>
  );
}

function Corporate() {
  const total = CORPORATE.reduce((s, c) => s + c.employees, 0);
  return (
    <div>
      <Card className="mb-4 flex items-center gap-3 bg-nuri-gradient text-white border-transparent">
        <Users className="h-6 w-6" />
        <div>
          <div className="text-sm text-white/80">Covered employees across panels</div>
          <div className="text-2xl font-extrabold">{total.toLocaleString()}</div>
        </div>
      </Card>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {CORPORATE.map((c) => (
          <Card key={c.name} className="p-4">
            <div className="flex items-center gap-2">
              <span className="grid place-items-center h-9 w-9 rounded-xl bg-nuri-50 text-nuri-600"><Building2 className="h-5 w-5" /></span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-navy-deep truncate">{c.name}</div>
                <div className="text-xs text-slate-500">{c.insurer}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
              <Field label="Employees" value={c.employees.toLocaleString()} />
              <Field label="Entitlement" value={c.ward} />
              <Field label="Co-pay" value={c.copay} />
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Status</div>
                <Badge className={c.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 mt-0.5' : 'bg-amber-50 text-amber-700 border-amber-200 mt-0.5'}>{c.status}</Badge>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ClaimsTable({ title, rows, icon }: { title: string; rows: Claim[]; icon: React.ReactNode }) {
  const approved = rows.filter((r) => r.status === 'Approved').reduce((s, r) => s + r.amount, 0);
  return (
    <Card className="p-0 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
        <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500 flex items-center gap-2">{icon}{title}</h3>
        <span className="text-sm text-slate-500">Approved total: <span className="font-bold text-navy-deep">${approved.toFixed(2)}</span></span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[620px]">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-400 border-b border-slate-100">
              <th className="py-2.5 px-4 font-semibold">Claim ID</th>
              <th className="py-2.5 px-4 font-semibold">Patient</th>
              <th className="py-2.5 px-4 font-semibold">Insurer</th>
              <th className="py-2.5 px-4 font-semibold">Amount</th>
              <th className="py-2.5 px-4 font-semibold">Date</th>
              <th className="py-2.5 px-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id} className="text-navy-deep">
                <td className="py-2.5 px-4 font-semibold flex items-center gap-1.5"><CreditCard className="h-3.5 w-3.5 text-slate-400" />{r.id}</td>
                <td className="py-2.5 px-4">{r.patient}</td>
                <td className="py-2.5 px-4 text-slate-500">{r.insurer}</td>
                <td className="py-2.5 px-4 font-bold">${r.amount.toFixed(2)}</td>
                <td className="py-2.5 px-4 text-slate-500">{r.date}</td>
                <td className="py-2.5 px-4">{claimBadge(r.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
