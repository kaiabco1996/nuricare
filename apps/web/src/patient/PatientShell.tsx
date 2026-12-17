import { Outlet, NavLink, useNavigate, Navigate, Link } from 'react-router-dom';
import {
  LayoutDashboard, CalendarDays, Building2, FileText, Users, Pill,
  Shield, CreditCard, MessageSquare, Bell, LogOut, ChevronDown,
} from 'lucide-react';
import { useState } from 'react';
import { Logo, Avatar } from '../ui';
import { useApp } from '../lib/store';

import type { FeatureName } from '../lib/features';

const NAV: { to: string; label: string; icon: typeof LayoutDashboard; feature?: FeatureName }[] = [
  { to: '/patient/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/patient/appointments', label: 'Appointments', icon: CalendarDays },
  { to: '/patient/clinics', label: 'Find a Clinic', icon: Building2 },
  { to: '/patient/family', label: 'My Family', icon: Users },
  { to: '/patient/records', label: 'Health Records', icon: FileText, feature: 'emr' },
  { to: '/patient/medications', label: 'Medications', icon: Pill, feature: 'medications' },
  { to: '/patient/insurance', label: 'Insurance', icon: Shield, feature: 'insurance' },
  { to: '/patient/payments', label: 'Payments', icon: CreditCard, feature: 'payments' },
  { to: '/patient/messages', label: 'Messages', icon: MessageSquare, feature: 'messaging' },
];

export default function PatientShell() {
  const { activePatient, family, setActivePatientId, activePatientId, isEnabled } = useApp();
  const navigate = useNavigate();
  const [switcherOpen, setSwitcherOpen] = useState(false);

  if (!activePatientId) return <Navigate to="/patient/login" replace />;

  const nav = NAV.filter((item) => !item.feature || isEnabled(item.feature));

  return (
    <div className="app-bg min-h-screen flex">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-paper-line bg-paper-card/60 backdrop-blur px-4 py-5 sticky top-0 h-screen">
        <Link to="/" className="px-2"><Logo /></Link>
        <nav className="mt-6 flex-1 space-y-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                  isActive ? 'bg-nuri-500 text-white shadow-sm' : 'text-navy/70 hover:bg-nuri-50'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px]" /> {label}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={() => { setActivePatientId(null); navigate('/'); }}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-navy/60 hover:bg-rose-50 hover:text-rose-600"
        >
          <LogOut className="h-[18px] w-[18px]" /> Sign out
        </button>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 md:px-8 py-3 bg-paper/80 backdrop-blur border-b border-paper-line">
          <Link to="/" className="lg:hidden"><Logo mark className="text-base" /></Link>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <NavLink to="/patient/notifications" className="relative grid place-items-center h-10 w-10 rounded-xl border border-paper-line bg-paper-card hover:border-nuri-300">
              <Bell className="h-5 w-5 text-navy/70" />
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500" />
            </NavLink>
            {/* Profile switcher */}
            <div className="relative">
              <button
                onClick={() => setSwitcherOpen((o) => !o)}
                className="flex items-center gap-2 rounded-xl border border-paper-line bg-paper-card px-2 py-1.5 hover:border-nuri-300"
              >
                {activePatient && <Avatar name={activePatient.name} seed={activePatient.id} size={30} />}
                <div className="text-left hidden sm:block">
                  <div className="text-sm font-semibold text-navy-deep leading-tight">{activePatient?.name}</div>
                  <div className="text-[11px] text-navy/50 leading-tight">{activePatient?.relationship}</div>
                </div>
                <ChevronDown className="h-4 w-4 text-navy/40" />
              </button>
              {switcherOpen && (
                <div className="absolute right-0 mt-2 w-60 card p-2 z-30">
                  <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-navy/40">Switch profile</div>
                  {family.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => { setActivePatientId(m.id); setSwitcherOpen(false); }}
                      className={`w-full flex items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-nuri-50 ${m.id === activePatientId ? 'bg-nuri-50' : ''}`}
                    >
                      <Avatar name={m.name} seed={m.id} size={30} />
                      <div>
                        <div className="text-sm font-semibold text-navy-deep">{m.name}</div>
                        <div className="text-[11px] text-navy/50">{m.relationship}</div>
                      </div>
                    </button>
                  ))}
                  <Link to="/patient/family" onClick={() => setSwitcherOpen(false)} className="block px-2 py-2 text-sm font-semibold text-nuri-600 hover:bg-nuri-50 rounded-lg">Manage family →</Link>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 md:px-8 py-6 pb-24 lg:pb-6 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Bottom nav (mobile) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-paper-card/95 backdrop-blur border-t border-paper-line flex justify-around py-2">
        {nav.slice(0, 5).map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-semibold ${isActive ? 'text-nuri-600' : 'text-navy/50'}`}>
            <Icon className="h-5 w-5" /> {label.split(' ')[0]}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
