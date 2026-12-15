import { ReactNode } from 'react';
import { Stethoscope } from 'lucide-react';
import { avatarColor, initials, STATUS_META } from '../lib/format';
import type { AppointmentStatus } from '../lib/types';

export function Logo({ className = '', mark = true }: { className?: string; mark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display font-extrabold text-nuri-600 ${className}`}>
      {mark && (
        <span className="grid place-items-center h-8 w-8 rounded-lg bg-nuri-gradient text-white shadow-sm">
          <Stethoscope className="h-5 w-5" />
        </span>
      )}
      <span className="tracking-tight">
        NURI <span className="text-navy">CARE</span>
      </span>
    </span>
  );
}

export function Card({ children, className = '', ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`card p-5 ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h3 className="text-lg font-display font-bold text-navy-deep">{children}</h3>
      {action}
    </div>
  );
}

export function Badge({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${className}`}>
      {children}
    </span>
  );
}

export function StatusPill({ status }: { status: AppointmentStatus }) {
  const meta = STATUS_META[status];
  return <Badge className={meta.className}>{meta.label}</Badge>;
}

export function Avatar({ name, seed, size = 40, className = '' }: { name: string; seed?: string; size?: number; className?: string }) {
  return (
    <span
      className={`grid place-items-center rounded-full text-white font-semibold shrink-0 ${avatarColor(seed || name)} ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials(name)}
    </span>
  );
}

export function StatTile({ label, value, sub, icon, accent = 'text-nuri-600' }: { label: string; value: ReactNode; sub?: string; icon?: ReactNode; accent?: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-navy/50">{label}</div>
          <div className={`mt-1 text-2xl font-display font-extrabold ${accent}`}>{value}</div>
          {sub && <div className="text-xs text-navy/50 mt-0.5">{sub}</div>}
        </div>
        {icon && <span className={`${accent} opacity-80`}>{icon}</span>}
      </div>
    </Card>
  );
}

export function EmptyState({ icon, title, sub }: { icon?: ReactNode; title: string; sub?: string }) {
  return (
    <div className="text-center py-12 text-navy/50">
      {icon && <div className="flex justify-center mb-3 opacity-60">{icon}</div>}
      <div className="font-semibold text-navy/70">{title}</div>
      {sub && <div className="text-sm mt-1">{sub}</div>}
    </div>
  );
}

export function Pill({ children, active, onClick }: { children: ReactNode; active?: boolean; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-sm font-semibold border transition-colors ${
        active ? 'bg-nuri-500 text-white border-nuri-500' : 'bg-paper-card text-navy/70 border-paper-line hover:border-nuri-300'
      }`}
    >
      {children}
    </button>
  );
}

export function MockBadge() {
  return (
    <Badge className="bg-amber-50 text-amber-600 border-amber-200">
      Demo data
    </Badge>
  );
}
