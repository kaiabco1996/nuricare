import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Building2 } from 'lucide-react';
import { Logo, Card } from '../ui';

export default function ClinicLogin() {
  const navigate = useNavigate();
  const enter = () => { localStorage.setItem('nuri.clinicAuthed', '1'); navigate('/clinic/dashboard'); };

  return (
    <div className="min-h-screen bg-navy-deep text-white flex flex-col">
      <header className="px-6 md:px-10 py-5 flex items-center justify-between">
        <Link to="/"><Logo className="text-white [&_span]:text-white/60" /></Link>
        <Link to="/" className="text-sm text-white/50 hover:text-white inline-flex items-center gap-1"><ArrowLeft className="h-4 w-4" /> Back</Link>
      </header>
      <main className="flex-1 grid place-items-center px-6">
        <div className="w-full max-w-md">
          <div className="text-center">
            <span className="inline-grid place-items-center h-14 w-14 rounded-2xl bg-nuri-500 mb-4"><Building2 className="h-7 w-7" /></span>
            <h1 className="text-3xl font-extrabold">Clinic Console</h1>
            <p className="text-white/60 mt-1">Sign in to manage your clinic</p>
          </div>
          <Card className="mt-6 p-6 bg-white text-navy-deep">
            <label className="text-sm font-semibold">Work email</label>
            <input className="input mt-1" defaultValue="reception@nuricare.sg" />
            <label className="text-sm font-semibold mt-3 block">Password</label>
            <input className="input mt-1" type="password" defaultValue="••••••••" />
            <label className="text-sm font-semibold mt-3 block">2FA code</label>
            <input className="input mt-1 tracking-[0.4em] text-center" defaultValue="826 401" />
            <button className="btn-primary w-full mt-4" onClick={enter}><ShieldCheck className="h-4 w-4" /> Verify & sign in</button>
            <button className="w-full text-center text-sm text-navy/50 mt-3 hover:text-navy" onClick={enter}>Demo — skip and enter console →</button>
          </Card>
        </div>
      </main>
    </div>
  );
}
