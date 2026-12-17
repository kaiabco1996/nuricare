import { Outlet, NavLink, useNavigate, Navigate, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard, ListOrdered, CalendarDays, Users, FileText,
  CreditCard, Shield, BarChart3, MessageSquare, Settings as SettingsIcon,
  LogOut, ChevronDown,
} from 'lucide-react';
import { Logo, Avatar } from '../ui';
import { api } from '../lib/api';
import { useApp } from '../lib/store';
import type { Clinic } from '../lib/types';

import type { FeatureName } from '../lib/features';

const NAV: { to: string; label: string; icon: typeof LayoutDashboard; feature?: FeatureName }[] = [
  { to: '/clinic/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/clinic/queue', label: 'Queue', icon: ListOrdered },
  { to: '/clinic/appointments', label: 'Appointments', icon: CalendarDays },
  { to: '/clinic/patients', label: 'Patients', icon: Users },
  { to: '/clinic/billing', label: 'Billing', icon: CreditCard, feature: 'payments' },
  { to: '/clinic/insurance', label: 'Insurance', icon: Shield, feature: 'insurance' },
  { to: '/clinic/messages', label: 'Messages', icon: MessageSquare, feature: 'messaging' },
  { to: '/clinic/reports', label: 'Reports', icon: BarChart3, feature: 'reports' },
  { to: '/clinic/settings', label: 'Settings', icon: SettingsIcon },
];

export default function ClinicShell() {
  const { activeClinicId, setActiveClinicId, isEnabled } = useApp();
  const navigate = useNavigate();
  const authed = localStorage.getItem('nuri.clinicAuthed') === '1';
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => { api.clinics().then(setClinics); }, []);
  if (!authed) return <Navigate to="/clinic/login" replace />;

  const nav = NAV.filter((item) => !item.feature || isEnabled(item.feature));

  const clinic = clinics.find((c) => c.id === activeClinicId);

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-60 shrink-0 bg-navy-deep text-white/90 px-3 py-5 sticky top-0 h-screen">
        <Link to="/" className="px-2"><Logo className="text-white [&_span]:text-white/60" /></Link>
        <div className="mt-2 px-2 text-[11px] uppercase tracking-wide text-white/40">Clinic console</div>
        <nav className="mt-4 flex-1 space-y-0.5">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  isActive ? 'bg-nuri-500 text-white' : 'text-white/70 hover:bg-white/10'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px]" /> {label}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={() => { localStorage.removeItem('nuri.clinicAuthed'); navigate('/'); }}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-white/60 hover:bg-white/10"
        >
          <LogOut className="h-[18px] w-[18px]" /> Sign out
        </button>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 md:px-6 py-3 bg-white border-b border-slate-200">
          <div className="relative">
            <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 hover:border-nuri-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-bold text-navy-deep text-sm">{clinic?.name || 'Select clinic'}</span>
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </button>
            {open && (
              <div className="absolute left-0 mt-2 w-64 bg-white rounded-xl border border-slate-200 shadow-pop p-2 z-30">
                {clinics.map((c) => (
                  <button key={c.id} onClick={() => { setActiveClinicId(c.id); setOpen(false); }} className={`w-full text-left rounded-lg px-3 py-2 text-sm hover:bg-nuri-50 ${c.id === activeClinicId ? 'bg-nuri-50 font-semibold' : ''}`}>
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500 hidden sm:block">{new Date().toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            <Avatar name="Reception Front Desk" seed="clinic-staff" size={34} />
          </div>
        </header>

        {/* Mobile nav */}
        <nav className="md:hidden flex gap-1 overflow-x-auto px-3 py-2 bg-white border-b border-slate-200">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${isActive ? 'bg-nuri-500 text-white' : 'text-navy/60 bg-slate-100'}`}>
              <Icon className="h-4 w-4" /> {label}
            </NavLink>
          ))}
        </nav>

        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
