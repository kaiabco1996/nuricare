import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, UserPlus, Users, Sparkles, Activity, FileText, Phone, Loader2,
} from 'lucide-react';
import { Card, Avatar, StatTile, Badge, EmptyState, MockBadge } from '../ui';
import { api } from '../lib/api';
import { useApp } from '../lib/store';
import type { Patient } from '../lib/types';
import { age } from '../lib/format';

// Deterministic-ish local mock "last visit" so the directory feels populated.
const LAST_VISIT: Record<string, string> = {};
function lastVisit(id: string): string {
  if (LAST_VISIT[id]) return LAST_VISIT[id];
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  if (h % 5 === 0) return (LAST_VISIT[id] = '—');
  const daysBack = (h % 180) + 3;
  const d = new Date();
  d.setDate(d.getDate() - daysBack);
  return (LAST_VISIT[id] = d.toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' }));
}

export default function PatientsList() {
  const { isEnabled } = useApp();
  const emrOn = isEnabled('emr');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  useEffect(() => {
    api.patients().then((p) => { setPatients(p); setLoading(false); });
  }, []);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return patients;
    return patients.filter((p) =>
      p.name.toLowerCase().includes(t) ||
      p.nric_masked.toLowerCase().includes(t) ||
      p.phone.toLowerCase().includes(t)
    );
  }, [q, patients]);

  const dependents = patients.filter((p) => p.is_dependent).length;

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Patients</h1>
          <p className="text-slate-500 text-sm">Directory & electronic medical records</p>
        </div>
        <button className="btn-primary btn-sm"><UserPlus className="h-4 w-4" /> Add new patient</button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
        <StatTile label="Total patients" value={patients.length} icon={<Users className="h-5 w-5" />} />
        <StatTile label="New this month" value={12} sub="registered" icon={<Sparkles className="h-5 w-5" />} accent="text-emerald-600" />
        <StatTile label="Active" value={Math.max(patients.length - 1, 0)} sub="seen in 6 mo" icon={<Activity className="h-5 w-5" />} accent="text-amber-600" />
        <StatTile label="Dependents" value={dependents} icon={<FileText className="h-5 w-5" />} accent="text-slate-500" />
      </div>

      <div className="mt-4 flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search by name, NRIC or phone…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <span className="text-sm text-slate-500">{filtered.length} of {patients.length}</span>
        <MockBadge />
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400"><Loader2 className="h-5 w-5 animate-spin inline" /> Loading patients…</div>
      ) : filtered.length === 0 ? (
        <Card className="mt-4"><EmptyState icon={<Search className="h-8 w-8" />} title="No matches" sub="Try a different name or NRIC." /></Card>
      ) : (
        <Card className="mt-4 p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-400 border-b border-slate-100">
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Gender</th>
                  <th className="px-4 py-3">NRIC</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Last visit</th>
                  <th className="px-4 py-3 text-right">Record</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={p.name} seed={p.id} size={38} />
                        <div className="min-w-0">
                          <div className="font-bold text-navy-deep truncate flex items-center gap-2">
                            {p.name}
                            {!!p.is_dependent && <Badge className="bg-violet-50 text-violet-600 border-violet-200">Dependent</Badge>}
                          </div>
                          <div className="text-xs text-slate-500">{age(p.dob)}y · {p.relationship || 'Self'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 capitalize">{p.gender}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{p.nric_masked}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-slate-400" />{p.phone}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{lastVisit(p.id)}</td>
                    <td className="px-4 py-3 text-right">
                      {emrOn ? (
                        <Link to={`/clinic/patients/${p.id}`} className="inline-flex items-center gap-1 rounded-lg bg-nuri-50 px-3 py-1.5 text-xs font-bold text-nuri-600 hover:bg-nuri-100">
                          <FileText className="h-3.5 w-3.5" /> View EMR
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
