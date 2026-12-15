import { useNavigate, Link } from 'react-router-dom';
import { Mail, Smartphone, ArrowLeft } from 'lucide-react';
import { Logo, Avatar, Card } from '../ui';
import { useApp } from '../lib/store';

export default function PatientLogin() {
  const { patients, setActivePatientId } = useApp();
  const navigate = useNavigate();
  // Only show non-dependents as login accounts
  const accounts = patients.filter((p) => !p.is_dependent);

  const login = (id: string) => {
    setActivePatientId(id);
    navigate('/patient/dashboard');
  };

  return (
    <div className="app-bg min-h-screen flex flex-col">
      <header className="px-6 md:px-10 py-5 flex items-center justify-between">
        <Link to="/"><Logo /></Link>
        <Link to="/" className="text-sm text-navy/50 hover:text-navy inline-flex items-center gap-1"><ArrowLeft className="h-4 w-4" /> Back</Link>
      </header>

      <main className="flex-1 grid place-items-center px-6 py-10">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-extrabold text-navy-deep text-center">Welcome back</h1>
          <p className="text-navy/60 text-center mt-1">Sign in to your Nuri Care account</p>

          <Card className="mt-6 p-6">
            <div className="space-y-3">
              <input className="input" placeholder="Email or mobile number" defaultValue="daniel.ong@example.com" />
              <input className="input" type="password" placeholder="Password" defaultValue="••••••••" />
              <button className="btn-primary w-full" onClick={() => login('pat-daniel')}>Sign in</button>
            </div>
            <div className="flex items-center justify-between mt-3 text-sm">
              <button className="text-navy/50 hover:text-navy">Forgot password?</button>
              <button className="text-nuri-600 font-semibold">Register</button>
            </div>
            <div className="flex items-center gap-3 my-4">
              <div className="h-px bg-paper-line flex-1" /><span className="text-xs text-navy/40">or continue with</span><div className="h-px bg-paper-line flex-1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button className="btn-outline" onClick={() => login('pat-daniel')}><Mail className="h-4 w-4" /> Google</button>
              <button className="btn-outline" onClick={() => login('pat-daniel')}><Smartphone className="h-4 w-4" /> Apple</button>
            </div>
          </Card>

          <div className="mt-6">
            <div className="text-center text-xs font-semibold uppercase tracking-wide text-navy/40 mb-3">Demo — pick a profile to explore</div>
            <div className="grid gap-2">
              {accounts.map((p) => (
                <button key={p.id} onClick={() => login(p.id)} className="card p-3 flex items-center gap-3 hover:border-nuri-300 text-left">
                  <Avatar name={p.name} seed={p.id} size={40} />
                  <div className="flex-1">
                    <div className="font-semibold text-navy-deep">{p.name}</div>
                    <div className="text-xs text-navy/50">{p.email}</div>
                  </div>
                  <span className="text-nuri-600 text-sm font-semibold">Enter →</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
