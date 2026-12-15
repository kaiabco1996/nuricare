import type { AppointmentStatus } from './types';

export function initials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function avatarColor(seed: string): string {
  const colors = [
    'bg-nuri-500', 'bg-teal-mid', 'bg-navy-soft', 'bg-nuri-700',
    'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-violet-500',
  ];
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return colors[h % colors.length];
}

export function age(dob: string): number {
  const d = new Date(dob);
  const diff = Date.now() - d.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

export function fmtTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit', hour12: true });
}

export function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-SG', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function fmtDateLong(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function isToday(iso: string | null): boolean {
  if (!iso) return false;
  return new Date(iso).toDateString() === new Date().toDateString();
}

export const STATUS_META: Record<AppointmentStatus, { label: string; className: string }> = {
  booked: { label: 'Booked', className: 'bg-nuri-50 text-nuri-700 border-nuri-200' },
  checked_in: { label: 'Waiting', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  called: { label: 'Called', className: 'bg-violet-50 text-violet-700 border-violet-200' },
  in_consultation: { label: 'In Consultation', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  completed: { label: 'Completed', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  cancelled: { label: 'Cancelled', className: 'bg-rose-50 text-rose-600 border-rose-200' },
  no_show: { label: 'No-show', className: 'bg-rose-50 text-rose-600 border-rose-200' },
  skipped: { label: 'Skipped', className: 'bg-orange-50 text-orange-600 border-orange-200' },
};
