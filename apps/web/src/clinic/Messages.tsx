import { useState } from 'react';
import { Send, Search, Link2, Paperclip, MessageSquare } from 'lucide-react';
import { Card, Avatar, Badge, EmptyState, MockBadge } from '../ui';

interface Bubble {
  from: 'clinic' | 'patient';
  text: string;
  time: string;
}
interface ClinicThread {
  id: string;
  patient: string;
  seed: string;
  linkedTo: string;
  last: string;
  lastAt: string;
  unread: number;
  messages: Bubble[];
}

const THREADS: ClinicThread[] = [
  {
    id: 'ct1', patient: 'Daniel Ong', seed: 'pat-daniel', linkedTo: 'Consult · 21 Jul', last: 'Should I take the statin with food?', lastAt: '9:12 AM', unread: 2,
    messages: [
      { from: 'patient', text: 'Hi Dr Tan, thanks for seeing me today.', time: 'Yesterday 8:35 PM' },
      { from: 'clinic', text: 'You are welcome, Daniel. Remember to start the Atorvastatin tonight.', time: 'Yesterday 8:50 PM' },
      { from: 'patient', text: 'Should I take the statin with food?', time: 'Yesterday 8:52 PM' },
      { from: 'clinic', text: 'With or without food is fine, but taking it at night works best.', time: '9:05 AM' },
      { from: 'patient', text: 'Got it. And when is my lipid recheck?', time: '9:12 AM' },
    ],
  },
  {
    id: 'ct2', patient: 'Mary Tan', seed: 'pat-mary', linkedTo: 'Diabetes review · 6 Jul', last: 'My sugar readings this week…', lastAt: '2 days ago', unread: 0,
    messages: [
      { from: 'clinic', text: 'Hi Mary, please share your glucose log before the next review.', time: '3 days ago' },
      { from: 'patient', text: 'My sugar readings this week are mostly 6-7 before meals.', time: '2 days ago' },
      { from: 'clinic', text: 'That looks well controlled. Keep it up and continue Metformin as prescribed.', time: '2 days ago' },
    ],
  },
  {
    id: 'ct3', patient: 'Ethan Lim', seed: 'pat-ethan', linkedTo: 'Asthma follow-up', last: 'Inhaler technique video attached', lastAt: '4 days ago', unread: 0,
    messages: [
      { from: 'patient', text: 'Ethan has been coughing a bit at night.', time: '5 days ago' },
      { from: 'clinic', text: 'Please use the reliever as needed. Here is a short inhaler technique video.', time: '4 days ago' },
      { from: 'clinic', text: 'Inhaler technique video attached 📎', time: '4 days ago' },
    ],
  },
  {
    id: 'ct4', patient: 'Sophie Lim', seed: 'pat-sophie', linkedTo: 'Well-child check', last: 'Vaccination slot confirmed', lastAt: '1 week ago', unread: 1,
    messages: [
      { from: 'clinic', text: "Sophie's next well-child check is due. We've held a slot for next week.", time: '1 week ago' },
      { from: 'patient', text: 'Thank you, that works for us!', time: '1 week ago' },
    ],
  },
];

export default function ClinicMessages() {
  const [activeId, setActiveId] = useState<string>(THREADS[0].id);
  const active = THREADS.find((t) => t.id === activeId) || null;

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Messages</h1>
          <p className="text-slate-500 text-sm">Secure patient messaging</p>
        </div>
        <MockBadge />
      </div>

      <Card className="mt-4 p-0 overflow-hidden">
        <div className="grid md:grid-cols-[300px_1fr] h-[600px]">
          {/* Thread list */}
          <div className="border-r border-slate-100 flex flex-col min-h-0">
            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input className="input pl-9 py-2 text-sm" placeholder="Search patients…" />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-50">
              {THREADS.map((t) => {
                const on = t.id === activeId;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveId(t.id)}
                    className={`w-full flex items-center gap-3 p-3 text-left transition-colors ${on ? 'bg-nuri-50' : 'hover:bg-slate-50'}`}
                  >
                    <Avatar name={t.patient} seed={t.seed} size={40} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-navy-deep truncate">{t.patient}</span>
                        <span className="text-[11px] text-slate-400 whitespace-nowrap">{t.lastAt}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-500 truncate">{t.last}</span>
                        {t.unread > 0 && <span className="grid place-items-center h-5 min-w-[20px] px-1 rounded-full bg-nuri-500 text-white text-[11px] font-bold">{t.unread}</span>}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conversation */}
          {active ? (
            <div className="flex flex-col min-h-0">
              <div className="flex items-center gap-3 p-3 border-b border-slate-100">
                <Avatar name={active.patient} seed={active.seed} size={40} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-navy-deep">{active.patient}</div>
                  <div className="text-xs text-slate-500 flex items-center gap-1"><Link2 className="h-3 w-3" /> Consultation-linked · {active.linkedTo}</div>
                </div>
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Verified patient</Badge>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
                {active.messages.map((m, i) => (
                  <div key={i} className={`flex ${m.from === 'clinic' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[78%] rounded-2xl px-3.5 py-2 shadow-sm ${
                      m.from === 'clinic' ? 'bg-nuri-500 text-white rounded-br-sm' : 'bg-white text-navy-deep border border-slate-200 rounded-bl-sm'
                    }`}>
                      <div className="text-sm whitespace-pre-wrap">{m.text}</div>
                      <div className={`text-[10px] mt-1 ${m.from === 'clinic' ? 'text-white/70' : 'text-slate-400'}`}>{m.time}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <button disabled className="grid place-items-center h-9 w-9 rounded-lg text-slate-400 hover:bg-slate-100 disabled:opacity-50"><Paperclip className="h-4 w-4" /></button>
                  <input disabled className="input py-2 text-sm flex-1 disabled:opacity-60" placeholder="Type a reply… (demo — disabled)" />
                  <button disabled className="btn-primary btn-sm disabled:opacity-50"><Send className="h-4 w-4" /> Send</button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5 text-center">Messaging is disabled in this prototype.</p>
              </div>
            </div>
          ) : (
            <EmptyState icon={<MessageSquare className="h-8 w-8" />} title="Select a conversation" />
          )}
        </div>
      </Card>
    </div>
  );
}
