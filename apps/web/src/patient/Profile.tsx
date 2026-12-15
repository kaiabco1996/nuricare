import { useEffect, useState } from 'react';
import {
  User, Phone, Mail, IdCard, Cake, Heart, AlertTriangle, Pill,
  Shield, Bell, Globe, Fingerprint, Contact, Plus, X, Check, Loader2, Droplet,
} from 'lucide-react';
import { Card, Avatar, Badge, SectionTitle } from '../ui';
import { useApp } from '../lib/store';
import { api } from '../lib/api';
import { age } from '../lib/format';
import { INSURANCE } from '../lib/mock';
import type { Patient, EmergencyContact } from '../lib/types';

export default function Profile() {
  const { activePatient } = useApp();
  const primary = INSURANCE[0];
  const [settings, setSettings] = useState({ notifications: true, biometric: true });
  const [p, setP] = useState<Patient | null>(null);

  useEffect(() => {
    if (activePatient) api.patient(activePatient.id).then(setP);
  }, [activePatient]);

  if (!activePatient || !p) return null;

  const saveField = async (patch: Parameters<typeof api.updateReported>[1]) => {
    const updated = await api.updateReported(p.id, patch);
    setP(updated);
  };

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Profile</h1>
          <p className="text-navy/60 text-sm mt-0.5">Your personal and medical information.</p>
        </div>
      </div>

      {/* Identity */}
      <Card className="mt-5">
        <div className="flex items-center gap-4">
          <Avatar name={p.name} seed={p.id} size={56} />
          <div>
            <div className="text-lg font-extrabold text-navy-deep">{p.name}</div>
            <div className="text-sm text-navy/50">{p.relationship} · {age(p.dob)} yrs</div>
          </div>
        </div>
        <div className="mt-4 grid sm:grid-cols-2 gap-3">
          <Info icon={<IdCard className="h-4 w-4" />} label="NRIC" value={p.nric_masked} />
          <Info icon={<Cake className="h-4 w-4" />} label="Date of birth" value={p.dob} />
          <Info icon={<Phone className="h-4 w-4" />} label="Phone" value={p.phone} />
          <Info icon={<Mail className="h-4 w-4" />} label="Email" value={p.email} />
          <Info icon={<User className="h-4 w-4" />} label="Gender" value={p.gender} />
          <Info icon={<Droplet className="h-4 w-4" />} label="Blood type" value={p.blood_type || '—'} />
        </div>
      </Card>

      <div className="mt-4 grid md:grid-cols-2 gap-4">
        <EditableChips
          title="Allergies" icon={<AlertTriangle className="h-3 w-3" />}
          chipClass="bg-rose-50 text-rose-600 border-rose-200"
          items={p.allergies || []} placeholder="Add an allergy…"
          onSave={(allergies) => saveField({ allergies })}
        />
        <EditableChips
          title="Medical conditions" icon={<Heart className="h-3 w-3" />}
          chipClass="bg-amber-50 text-amber-700 border-amber-200"
          items={p.conditions || []} placeholder="Add a condition…"
          onSave={(conditions) => saveField({ conditions })}
        />
      </div>

      <div className="mt-4">
        <EditableChips
          title="Current medications (self-reported)" icon={<Pill className="h-3 w-3" />}
          chipClass="bg-nuri-50 text-nuri-700 border-nuri-200"
          items={p.current_meds || []} placeholder="Add a medication…"
          onSave={(current_meds) => saveField({ current_meds })}
        />
      </div>

      {/* Emergency contact (editable) */}
      <EmergencyCard contact={p.emergency_contact || null} onSave={(emergency_contact) => saveField({ emergency_contact })} />

      {/* Linked insurance (demo) */}
      <Card className="mt-4">
        <SectionTitle>Linked insurance</SectionTitle>
        <div className="flex items-center gap-3">
          <span className="grid place-items-center h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600"><Shield className="h-5 w-5" /></span>
          <div className="flex-1">
            <div className="font-semibold text-navy-deep">{primary.provider} · {primary.plan}</div>
            <div className="text-sm text-navy/50">Policy {primary.policyNo}</div>
          </div>
          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Active</Badge>
        </div>
      </Card>

      {/* Settings */}
      <Card className="mt-4">
        <SectionTitle>Settings</SectionTitle>
        <div className="divide-y divide-paper-line">
          <Toggle icon={<Bell className="h-4 w-4" />} label="Push notifications" sub="Appointments, queue and reminders" on={settings.notifications} onClick={() => setSettings((s) => ({ ...s, notifications: !s.notifications }))} />
          <Toggle icon={<Fingerprint className="h-4 w-4" />} label="Biometric login" sub="Face / fingerprint unlock" on={settings.biometric} onClick={() => setSettings((s) => ({ ...s, biometric: !s.biometric }))} />
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              <span className="grid place-items-center h-9 w-9 rounded-lg bg-nuri-50 text-nuri-600"><Globe className="h-4 w-4" /></span>
              <div>
                <div className="text-sm font-semibold text-navy-deep">Language</div>
                <div className="text-xs text-navy/50">{p.preferred_language || 'English'}</div>
              </div>
            </div>
            <Badge className="bg-slate-100 text-slate-600 border-slate-200">EN</Badge>
          </div>
        </div>
      </Card>
    </div>
  );
}

function EditableChips({
  title, icon, chipClass, items, placeholder, onSave,
}: {
  title: string; icon: React.ReactNode; chipClass: string;
  items: string[]; placeholder: string; onSave: (items: string[]) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [list, setList] = useState<string[]>(items);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => { setList(items); }, [items]);

  const add = () => {
    const v = draft.trim();
    if (!v) return;
    setList((l) => [...l, v]);
    setDraft('');
  };
  const remove = (i: number) => setList((l) => l.filter((_, j) => j !== i));
  const save = async () => {
    setSaving(true);
    try { await onSave(list); setEditing(false); setSaved(true); setTimeout(() => setSaved(false), 1500); }
    finally { setSaving(false); }
  };

  const shown = (editing ? list : items).filter((x) => x && !/^none/i.test(x));

  return (
    <Card>
      <SectionTitle action={
        editing ? (
          <button onClick={save} disabled={saving} className="text-nuri-600 inline-flex items-center gap-1 text-sm font-semibold">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save
          </button>
        ) : (
          <button onClick={() => setEditing(true)} className="text-nuri-600 text-sm font-semibold">Edit</button>
        )
      }>{title}{saved && <span className="ml-2 text-xs text-emerald-600 font-semibold">Saved ✓</span>}</SectionTitle>

      <div className="flex flex-wrap gap-2">
        {shown.length === 0 && !editing && <span className="text-sm text-navy/40">None recorded.</span>}
        {shown.map((a, i) => (
          <Badge key={`${a}-${i}`} className={chipClass}>
            {icon} {a}
            {editing && <button onClick={() => remove(i)} className="ml-1 hover:opacity-70"><X className="h-3 w-3" /></button>}
          </Badge>
        ))}
      </div>

      {editing && (
        <div className="flex gap-2 mt-3">
          <input
            className="input" value={draft} onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
            placeholder={placeholder}
          />
          <button onClick={add} className="btn-outline btn-sm"><Plus className="h-4 w-4" /></button>
        </div>
      )}
    </Card>
  );
}

function EmergencyCard({ contact, onSave }: { contact: EmergencyContact | null; onSave: (c: EmergencyContact) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [c, setC] = useState<EmergencyContact>(contact || { name: '', relationship: '', phone: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (contact) setC(contact); }, [contact]);

  const save = async () => {
    setSaving(true);
    try { await onSave(c); setEditing(false); } finally { setSaving(false); }
  };

  return (
    <Card className="mt-4">
      <SectionTitle action={
        editing
          ? <button onClick={save} disabled={saving} className="text-nuri-600 inline-flex items-center gap-1 text-sm font-semibold">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save</button>
          : <button onClick={() => setEditing(true)} className="text-nuri-600 text-sm font-semibold">Edit</button>
      }>Emergency contact</SectionTitle>
      {editing ? (
        <div className="grid sm:grid-cols-3 gap-2">
          <input className="input" placeholder="Name" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} />
          <input className="input" placeholder="Relationship" value={c.relationship} onChange={(e) => setC({ ...c, relationship: e.target.value })} />
          <input className="input" placeholder="Phone" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} />
        </div>
      ) : contact ? (
        <div className="flex items-center gap-3">
          <span className="grid place-items-center h-10 w-10 rounded-xl bg-nuri-50 text-nuri-600"><Contact className="h-5 w-5" /></span>
          <div>
            <div className="font-semibold text-navy-deep">{contact.name} <span className="text-navy/40 font-normal">· {contact.relationship}</span></div>
            <div className="text-sm text-navy/50">{contact.phone}</div>
          </div>
        </div>
      ) : <div className="text-sm text-navy/40">No emergency contact yet. Tap Edit to add one.</div>}
    </Card>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="grid place-items-center h-8 w-8 rounded-lg bg-nuri-50 text-nuri-600 shrink-0">{icon}</span>
      <div className="min-w-0">
        <div className="text-[11px] uppercase tracking-wide text-navy/40 font-semibold">{label}</div>
        <div className="text-navy-deep font-semibold truncate">{value}</div>
      </div>
    </div>
  );
}

function Toggle({ icon, label, sub, on, onClick }: { icon: React.ReactNode; label: string; sub: string; on: boolean; onClick: () => void }) {
  return (
    <div className="flex items-center justify-between py-3">
      <div className="flex items-center gap-3">
        <span className="grid place-items-center h-9 w-9 rounded-lg bg-nuri-50 text-nuri-600">{icon}</span>
        <div>
          <div className="text-sm font-semibold text-navy-deep">{label}</div>
          <div className="text-xs text-navy/50">{sub}</div>
        </div>
      </div>
      <button type="button" onClick={onClick} role="switch" aria-checked={on}
        className={`relative h-6 w-11 rounded-full transition-colors ${on ? 'bg-nuri-500' : 'bg-paper-line'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </div>
  );
}
