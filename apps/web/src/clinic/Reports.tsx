import { useState } from 'react';
import { Users, DollarSign, Clock, CalendarCheck, TrendingUp, BarChart3 } from 'lucide-react';
import { Card, StatTile, Pill, MockBadge, SectionTitle } from '../ui';

const RANGES = ['Today', 'This week', 'This month', 'Quarter'] as const;
type Range = (typeof RANGES)[number];

const WEEK = [
  { day: 'Mon', patients: 42 },
  { day: 'Tue', patients: 38 },
  { day: 'Wed', patients: 51 },
  { day: 'Thu', patients: 47 },
  { day: 'Fri', patients: 58 },
  { day: 'Sat', patients: 63 },
  { day: 'Sun', patients: 29 },
];

const REVENUE = [3200, 2950, 3980, 3600, 4520, 5100, 2100];

const WAIT_BY_HOUR = [
  { hour: '9a', wait: 8 },
  { hour: '10a', wait: 14 },
  { hour: '11a', wait: 22 },
  { hour: '12p', wait: 18 },
  { hour: '2p', wait: 11 },
  { hour: '3p', wait: 16 },
  { hour: '4p', wait: 24 },
  { hour: '5p', wait: 19 },
];

const APPT_MIX = [
  { label: 'Booked', value: 186, color: 'bg-nuri-500' },
  { label: 'Walk-in', value: 94, color: 'bg-teal-mid' },
  { label: 'No-show', value: 18, color: 'bg-rose-400' },
];

export default function Reports() {
  const [range, setRange] = useState<Range>('This week');

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Reports & analytics</h1>
          <p className="text-slate-500 text-sm">Operational performance for Nuri @ Orchard.</p>
        </div>
        <MockBadge />
      </div>

      <div className="flex flex-wrap gap-2 mt-4">
        {RANGES.map((r) => (
          <Pill key={r} active={range === r} onClick={() => setRange(r)}>{r}</Pill>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
        <StatTile label="Patients today" value={58} sub="+9% vs yesterday" icon={<Users className="h-5 w-5" />} accent="text-nuri-600" />
        <StatTile label="Revenue today" value="$5,100" sub="+12% vs yesterday" icon={<DollarSign className="h-5 w-5" />} accent="text-emerald-600" />
        <StatTile label="Avg wait time" value="16m" sub="target < 20m" icon={<Clock className="h-5 w-5" />} accent="text-amber-600" />
        <StatTile label="Fill rate" value="87%" sub="appointments booked" icon={<CalendarCheck className="h-5 w-5" />} accent="text-navy-soft" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mt-5">
        <WeeklyPatients />
        <RevenueTrend />
        <QueuePerformance />
        <AppointmentStats />
      </div>
    </div>
  );
}

function WeeklyPatients() {
  const max = Math.max(...WEEK.map((w) => w.patients));
  return (
    <Card>
      <SectionTitle>Patients this week</SectionTitle>
      <div className="flex items-end justify-between gap-2 h-48">
        {WEEK.map((w) => (
          <div key={w.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
            <span className="text-xs font-bold text-navy-deep">{w.patients}</span>
            <div
              className="w-full rounded-t-lg bg-nuri-gradient transition-all"
              style={{ height: `${(w.patients / max) * 100}%` }}
              title={`${w.day}: ${w.patients}`}
            />
            <span className="text-xs text-slate-500">{w.day}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function RevenueTrend() {
  const max = Math.max(...REVENUE);
  const min = Math.min(...REVENUE);
  const w = 320;
  const h = 120;
  const pts = REVENUE.map((v, i) => {
    const x = (i / (REVENUE.length - 1)) * w;
    const y = h - ((v - min) / (max - min || 1)) * (h - 16) - 8;
    return { x, y };
  });
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${line} L${w},${h} L0,${h} Z`;
  const total = REVENUE.reduce((s, v) => s + v, 0);
  return (
    <Card>
      <SectionTitle action={<span className="text-sm font-semibold text-emerald-600 inline-flex items-center gap-1"><TrendingUp className="h-4 w-4" /> ${total.toLocaleString()}</span>}>Revenue trend</SectionTitle>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-40" preserveAspectRatio="none">
        <defs>
          <linearGradient id="revfill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2f6bff" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#2f6bff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#revfill)" />
        <path d={line} fill="none" stroke="#2f6bff" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="3" fill="#fff" stroke="#2f6bff" strokeWidth="2" />)}
      </svg>
      <div className="flex justify-between text-xs text-slate-500 mt-1">
        {WEEK.map((wk) => <span key={wk.day}>{wk.day}</span>)}
      </div>
    </Card>
  );
}

function QueuePerformance() {
  const max = Math.max(...WAIT_BY_HOUR.map((w) => w.wait));
  return (
    <Card>
      <SectionTitle>Avg wait by hour (min)</SectionTitle>
      <div className="flex items-end justify-between gap-1.5 h-48">
        {WAIT_BY_HOUR.map((w) => {
          const over = w.wait > 20;
          return (
            <div key={w.hour} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
              <span className={`text-xs font-bold ${over ? 'text-rose-600' : 'text-navy-deep'}`}>{w.wait}</span>
              <div
                className={`w-full rounded-t-md ${over ? 'bg-rose-400' : 'bg-teal-mid'}`}
                style={{ height: `${(w.wait / max) * 100}%` }}
                title={`${w.hour}: ${w.wait} min`}
              />
              <span className="text-xs text-slate-500">{w.hour}</span>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-slate-400 mt-2">Bars in red exceed the 20-minute target.</p>
    </Card>
  );
}

function AppointmentStats() {
  const total = APPT_MIX.reduce((s, a) => s + a.value, 0);
  return (
    <Card>
      <SectionTitle action={<BarChart3 className="h-4 w-4 text-slate-400" />}>Appointment mix</SectionTitle>
      <div className="flex h-4 w-full rounded-full overflow-hidden mb-4">
        {APPT_MIX.map((a) => (
          <div key={a.label} className={a.color} style={{ width: `${(a.value / total) * 100}%` }} title={`${a.label}: ${a.value}`} />
        ))}
      </div>
      <div className="space-y-3">
        {APPT_MIX.map((a) => (
          <div key={a.label}>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="inline-flex items-center gap-2 text-navy-deep font-semibold">
                <span className={`h-3 w-3 rounded-sm ${a.color}`} /> {a.label}
              </span>
              <span className="text-slate-500">{a.value} · {Math.round((a.value / total) * 100)}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div className={`h-full rounded-full ${a.color}`} style={{ width: `${(a.value / total) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
