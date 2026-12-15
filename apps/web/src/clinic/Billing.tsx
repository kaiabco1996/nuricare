import { useEffect, useMemo, useState } from 'react';
import {
  CreditCard, Wallet, FileText, Plus, Trash2, Receipt, CheckCircle2,
  Banknote, Smartphone, Landmark,
} from 'lucide-react';
import { Card, Avatar, StatTile, Badge, EmptyState, MockBadge, Pill } from '../ui';
import { api } from '../lib/api';
import { INVOICES } from '../lib/mock';
import type { Invoice } from '../lib/mock';
import type { Patient } from '../lib/types';
import { fmtDate, age } from '../lib/format';

type Tab = 'create' | 'outstanding' | 'history';

const CATALOG = [
  { label: 'Consultation', amount: 45 },
  { label: 'Medication dispensing', amount: 23 },
  { label: 'Lipid panel', amount: 35 },
  { label: 'Full blood count', amount: 28 },
  { label: 'Medical certificate', amount: 12.5 },
  { label: 'Dressing / minor procedure', amount: 40 },
];

const money = (n: number) => `$${n.toFixed(2)}`;

export default function Billing() {
  const [tab, setTab] = useState<Tab>('create');
  const [patients, setPatients] = useState<Patient[]>([]);

  useEffect(() => { api.patients().then(setPatients); }, []);

  const outstanding = INVOICES.filter((i) => i.status === 'Outstanding');
  const outstandingTotal = outstanding.reduce((s, i) => s + i.amount, 0);

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Billing & payments</h1>
          <p className="text-slate-500 text-sm">Invoicing, collections and refunds</p>
        </div>
        <MockBadge />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
        <StatTile label="Collected today" value={money(1284.5)} icon={<Wallet className="h-5 w-5" />} accent="text-emerald-600" />
        <StatTile label="Outstanding" value={money(outstandingTotal)} sub={`${outstanding.length} invoices`} icon={<CreditCard className="h-5 w-5" />} accent="text-amber-600" />
        <StatTile label="Invoices" value={INVOICES.length} sub="this period" icon={<FileText className="h-5 w-5" />} />
        <StatTile label="Refunds" value={money(0)} sub="today" icon={<Receipt className="h-5 w-5" />} accent="text-slate-500" />
      </div>

      <div className="flex items-center gap-2 mt-4 flex-wrap">
        <Pill active={tab === 'create'} onClick={() => setTab('create')}>Create invoice</Pill>
        <Pill active={tab === 'outstanding'} onClick={() => setTab('outstanding')}>Outstanding</Pill>
        <Pill active={tab === 'history'} onClick={() => setTab('history')}>History</Pill>
      </div>

      {tab === 'create' && <CreateInvoice patients={patients} />}
      {tab === 'outstanding' && <InvoiceList invoices={outstanding} mode="outstanding" />}
      {tab === 'history' && <InvoiceList invoices={INVOICES} mode="history" />}
    </div>
  );
}

function CreateInvoice({ patients }: { patients: Patient[] }) {
  const [patientId, setPatientId] = useState('');
  const [lines, setLines] = useState<{ label: string; amount: number }[]>([
    { label: 'Consultation', amount: 45 },
  ]);

  const total = useMemo(() => lines.reduce((s, l) => s + l.amount, 0), [lines]);
  const addLine = (item: { label: string; amount: number }) => setLines((ls) => [...ls, item]);
  const removeLine = (i: number) => setLines((ls) => ls.filter((_, idx) => idx !== i));

  return (
    <div className="mt-4 grid lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 space-y-4">
        <Card>
          <div className="text-sm font-bold text-navy-deep mb-2">Patient</div>
          <select className="input" value={patientId} onChange={(e) => setPatientId(e.target.value)}>
            <option value="">Select a patient…</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>{p.name} · {p.nric_masked} · {age(p.dob)}y</option>
            ))}
          </select>
        </Card>

        <Card className="p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-sm font-bold text-navy-deep">Line items</div>
          <div className="divide-y divide-slate-100">
            {lines.length === 0 && <div className="px-4 py-6 text-center text-sm text-slate-400">No items yet — add from the catalog.</div>}
            {lines.map((l, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3">
                <div className="flex-1 text-sm text-navy-deep font-medium">{l.label}</div>
                <div className="text-sm font-semibold text-slate-600">{money(l.amount)}</div>
                <button onClick={() => removeLine(i)} className="text-slate-400 hover:text-rose-500"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50">
            <span className="text-sm font-bold text-navy-deep">Total</span>
            <span className="text-lg font-display font-extrabold text-nuri-600">{money(total)}</span>
          </div>
        </Card>

        <div className="flex gap-2">
          <button className="btn-outline btn-sm flex-1">Save draft</button>
          <button className="btn-primary btn-sm flex-1" disabled={!patientId || lines.length === 0}>Issue invoice</button>
        </div>
      </div>

      <div>
        <Card className="p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-sm font-bold text-navy-deep flex items-center gap-2">
            <Plus className="h-4 w-4 text-nuri-600" /> Add from catalog
          </div>
          <div className="divide-y divide-slate-100">
            {CATALOG.map((c) => (
              <button key={c.label} onClick={() => addLine(c)} className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-slate-50">
                <span className="text-sm text-navy-deep">{c.label}</span>
                <span className="text-sm font-semibold text-slate-500">{money(c.amount)} <span className="text-nuri-600 ml-1">+</span></span>
              </button>
            ))}
          </div>
        </Card>
        <p className="text-[11px] text-slate-400 mt-2">Demo builder — nothing is submitted.</p>
      </div>
    </div>
  );
}

function InvoiceList({ invoices, mode }: { invoices: Invoice[]; mode: 'outstanding' | 'history' }) {
  if (invoices.length === 0) {
    return <Card className="mt-4"><EmptyState icon={<Receipt className="h-8 w-8" />} title="Nothing here" sub={mode === 'outstanding' ? 'All invoices are settled.' : 'No invoices yet.'} /></Card>;
  }
  return (
    <div className="mt-4 space-y-3">
      {invoices.map((inv) => <InvoiceCard key={inv.id} inv={inv} mode={mode} />)}
    </div>
  );
}

function InvoiceCard({ inv, mode }: { inv: Invoice; mode: 'outstanding' | 'history' }) {
  const paid = inv.status === 'Paid';
  return (
    <Card className="p-0 overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
        <div className="grid place-items-center h-10 w-10 rounded-xl bg-nuri-50 text-nuri-600 shrink-0"><Receipt className="h-5 w-5" /></div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-bold text-navy-deep">{inv.id}</div>
          <div className="text-xs text-slate-500">{inv.clinic} · {fmtDate(inv.date)}</div>
        </div>
        <div className="text-right">
          <div className="text-lg font-display font-extrabold text-navy-deep">{money(inv.amount)}</div>
          <Badge className={paid ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}>
            {paid ? <><CheckCircle2 className="h-3 w-3" /> Paid</> : 'Outstanding'}
          </Badge>
        </div>
      </div>

      <div className="px-4 py-3 divide-y divide-slate-50">
        {inv.items.map((it, i) => (
          <div key={i} className="flex items-center justify-between py-1.5 text-sm">
            <span className="text-slate-600">{it.label}</span>
            <span className="font-medium text-slate-700">{money(it.amount)}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 px-4 py-3 border-t border-slate-100 bg-slate-50 flex-wrap">
        <div className="flex items-center gap-1.5 mr-auto">
          <PayChip icon={<Banknote className="h-3.5 w-3.5" />} label="Cash" />
          <PayChip icon={<CreditCard className="h-3.5 w-3.5" />} label="Card" />
          <PayChip icon={<Smartphone className="h-3.5 w-3.5" />} label="PayNow" />
          <PayChip icon={<Landmark className="h-3.5 w-3.5" />} label="Insurance" />
        </div>
        {mode === 'outstanding' ? (
          <button className="btn-primary btn-sm"><Wallet className="h-4 w-4" /> Collect payment</button>
        ) : (
          <button className="btn-outline btn-sm"><Receipt className="h-4 w-4" /> Refund</button>
        )}
      </div>
    </Card>
  );
}

function PayChip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-500">
      {icon} {label}
    </span>
  );
}
