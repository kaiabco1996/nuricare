import { useState } from 'react';
import { CreditCard, Download, Building2, CheckCircle2, Wallet, Plus, Smartphone } from 'lucide-react';
import { Card, Badge, Pill as PillTab, StatTile, EmptyState, SectionTitle, MockBadge } from '../ui';
import { fmtDate } from '../lib/format';
import { INVOICES } from '../lib/mock';
import type { Invoice } from '../lib/mock';

const fmtMoney = (n: number) => n.toFixed(2);

const METHODS = [
  { id: 'visa', label: 'Visa', sub: '•••• 4242', exp: 'Exp 08/27', icon: <CreditCard className="h-5 w-5" />, tint: 'bg-nuri-50 text-nuri-600' },
  { id: 'paynow', label: 'PayNow', sub: 'UEN / Mobile', exp: 'Instant', icon: <Smartphone className="h-5 w-5" />, tint: 'bg-emerald-50 text-emerald-600' },
];

export default function Payments() {
  const [tab, setTab] = useState<'Outstanding' | 'History'>('Outstanding');

  const outstanding = INVOICES.filter((i) => i.status === 'Outstanding');
  const paid = INVOICES.filter((i) => i.status === 'Paid');
  const totalDue = outstanding.reduce((s, i) => s + i.amount, 0);
  const shown = tab === 'Outstanding' ? outstanding : paid;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Payments</h1>
          <p className="text-navy/60 text-sm mt-0.5">Bills, receipts and payment methods.</p>
        </div>
        <MockBadge />
      </div>

      <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatTile label="Outstanding" value={`$${fmtMoney(totalDue)}`} sub={totalDue > 0 ? `${outstanding.length} unpaid` : 'All settled'} accent={totalDue > 0 ? 'text-rose-600' : 'text-emerald-600'} icon={<Wallet className="h-5 w-5" />} />
        <StatTile label="Paid this year" value={`$${fmtMoney(paid.reduce((s, i) => s + i.amount, 0))}`} sub={`${paid.length} invoices`} accent="text-emerald-600" icon={<CheckCircle2 className="h-5 w-5" />} />
        <StatTile label="Methods" value={METHODS.length} sub="Visa · PayNow" icon={<CreditCard className="h-5 w-5" />} />
      </div>

      <div className="mt-5 flex gap-2">
        <PillTab active={tab === 'Outstanding'} onClick={() => setTab('Outstanding')}>Outstanding ({outstanding.length})</PillTab>
        <PillTab active={tab === 'History'} onClick={() => setTab('History')}>History ({paid.length})</PillTab>
      </div>

      {shown.length === 0 ? (
        <Card className="mt-4">
          <EmptyState icon={<CheckCircle2 className="h-10 w-10" />} title={tab === 'Outstanding' ? 'No outstanding bills' : 'No past payments'} sub={tab === 'Outstanding' ? "You're all settled up." : 'Your paid invoices will appear here.'} />
        </Card>
      ) : (
        <div className="mt-4 space-y-3">
          {shown.map((inv) => <InvoiceCard key={inv.id} inv={inv} />)}
        </div>
      )}

      {/* Saved methods */}
      <div className="mt-6">
        <SectionTitle action={<button type="button" className="text-sm font-semibold text-nuri-600 inline-flex items-center gap-1"><Plus className="h-4 w-4" /> Add</button>}>Saved payment methods</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          {METHODS.map((m) => (
            <Card key={m.id} className="flex items-center gap-3">
              <span className={`grid place-items-center h-11 w-11 rounded-xl ${m.tint}`}>{m.icon}</span>
              <div className="flex-1">
                <div className="font-bold text-navy-deep">{m.label} <span className="text-navy/40 font-normal">{m.sub}</span></div>
                <div className="text-xs text-navy/50">{m.exp}</div>
              </div>
              <Badge className="bg-slate-100 text-slate-600 border-slate-200">Default</Badge>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

function InvoiceCard({ inv }: { inv: Invoice }) {
  const outstanding = inv.status === 'Outstanding';
  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-bold text-navy-deep">{inv.id}</div>
          <div className="text-xs text-navy/50 flex items-center gap-1 mt-0.5"><Building2 className="h-3 w-3" /> {inv.clinic} · {fmtDate(inv.date)}</div>
        </div>
        <Badge className={outstanding ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}>{inv.status}</Badge>
      </div>

      <div className="mt-3 rounded-xl bg-paper p-3 space-y-1.5">
        {inv.items.map((it) => (
          <div key={it.label} className="flex items-center justify-between text-sm">
            <span className="text-navy/60">{it.label}</span>
            <span className="font-semibold text-navy-deep">${fmtMoney(it.amount)}</span>
          </div>
        ))}
        <div className="flex items-center justify-between text-sm pt-1.5 border-t border-paper-line">
          <span className="font-semibold text-navy-deep">Total</span>
          <span className="font-extrabold text-navy-deep">${fmtMoney(inv.amount)}</span>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        {outstanding ? (
          <button type="button" className="btn-primary btn-sm flex-1"><CreditCard className="h-4 w-4" /> Pay now</button>
        ) : (
          <button type="button" className="btn-outline btn-sm flex-1"><Download className="h-4 w-4" /> Download receipt</button>
        )}
      </div>
    </Card>
  );
}
