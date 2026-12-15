import { Link } from 'react-router-dom';
import { ArrowRight, Users, Building2, Activity, CalendarCheck } from 'lucide-react';
import { Logo } from '../ui';

export default function Landing() {
  return (
    <div className="app-bg min-h-screen flex flex-col">
      <header className="px-6 md:px-10 py-5">
        <Logo className="text-xl" />
      </header>

      <main className="flex-1 flex flex-col justify-center px-6 md:px-10 max-w-6xl mx-auto w-full">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/70 border border-paper-line px-3 py-1 text-xs font-semibold text-navy-soft mb-6">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> Investor prototype · Singapore
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold text-navy-deep leading-[1.05]">
            Health,<br />
            <span className="text-nuri-500">Simplified.</span>
          </h1>
          <p className="mt-5 text-lg text-navy/70 max-w-xl">
            One connected platform for the entire healthcare journey — before, during, and after the visit.
            Nuri Care links patients, families, and clinics in real time.
          </p>
        </div>

        <div className="mt-10 grid md:grid-cols-2 gap-5 max-w-3xl">
          <Link
            to="/patient/login"
            className="group card p-6 hover:shadow-pop hover:border-nuri-300 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="grid place-items-center h-12 w-12 rounded-xl bg-nuri-gradient text-white shadow-sm">
                <Users className="h-6 w-6" />
              </span>
              <ArrowRight className="h-5 w-5 text-navy/30 group-hover:text-nuri-500 group-hover:translate-x-1 transition-all" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-navy-deep">Patient Portal</h2>
            <p className="text-sm text-navy/60 mt-1">
              Book appointments, track live queues, manage your family's health, records, and medications.
            </p>
            <div className="mt-4 flex gap-2 text-xs text-navy/50">
              <span className="inline-flex items-center gap-1"><CalendarCheck className="h-3.5 w-3.5" /> Booking</span>
              <span className="inline-flex items-center gap-1"><Activity className="h-3.5 w-3.5" /> Live queue</span>
            </div>
          </Link>

          <Link
            to="/clinic/login"
            className="group card p-6 hover:shadow-pop hover:border-nuri-300 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="grid place-items-center h-12 w-12 rounded-xl bg-navy text-white shadow-sm">
                <Building2 className="h-6 w-6" />
              </span>
              <ArrowRight className="h-5 w-5 text-navy/30 group-hover:text-nuri-500 group-hover:translate-x-1 transition-all" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-navy-deep">Clinic Portal</h2>
            <p className="text-sm text-navy/60 mt-1">
              Manage the live queue, appointments, patient EMR, billing and reports from one dashboard.
            </p>
            <div className="mt-4 flex gap-2 text-xs text-navy/50">
              <span className="inline-flex items-center gap-1"><Activity className="h-3.5 w-3.5" /> Queue board</span>
              <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> EMR</span>
            </div>
          </Link>
        </div>

        <p className="mt-8 text-xs text-navy/40 max-w-2xl">
          Tip for the demo: open the Patient Portal and Clinic Portal in two windows. Book or check in as a
          patient and watch the clinic queue update live — that's the real, functional core.
        </p>
      </main>

      <footer className="px-6 md:px-10 py-5 text-xs text-navy/40">
        © 2026 Nuri Care · Health, Simplified.
      </footer>
    </div>
  );
}
