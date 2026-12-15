import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, ChevronLeft, Sparkles, Building2, Loader2 } from 'lucide-react';
import { Card, Avatar, Badge, EmptyState } from '../ui';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';
import { useApp } from '../lib/store';
import { fmtTime, fmtDate } from '../lib/format';
import type { Message, PatientThread, Clinic } from '../lib/types';

export default function Messages() {
  const { activePatient } = useApp();
  const patientId = activePatient?.id ?? null;

  const [threads, setThreads] = useState<PatientThread[]>([]);
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  const loadThreads = () => {
    if (!patientId) return;
    api.patientThreads(patientId).then(setThreads).catch(() => {});
  };

  // Initial threads + registered clinics (for starting a new conversation).
  useEffect(() => {
    if (!patientId) return;
    loadThreads();
    api.clinics().then(setClinics).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId]);

  // Load conversation when a thread is selected (also marks patient-read).
  useEffect(() => {
    if (!patientId || !selectedClinicId) {
      setMessages([]);
      return;
    }
    setLoadingMsgs(true);
    api
      .messages(patientId, selectedClinicId, 'patient')
      .then((m) => {
        setMessages(m);
        loadThreads(); // unread badge cleared after marking read
      })
      .catch(() => {})
      .finally(() => setLoadingMsgs(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId, selectedClinicId]);

  // Realtime updates.
  useEffect(() => {
    if (!patientId) return;
    const s = getSocket();
    s.emit('join:patient', patientId);
    const onNew = (msg: Message) => {
      if (msg.patient_id !== patientId) return;
      if (msg.clinic_id === selectedClinicId) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        // We're viewing this thread — mark clinic messages as read.
        if (msg.sender === 'clinic') {
          api.messages(patientId, selectedClinicId, 'patient').catch(() => {});
        }
      }
      loadThreads();
    };
    s.on('message:new', onNew);
    return () => {
      s.off('message:new', onNew);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId, selectedClinicId]);

  // Auto-scroll to bottom on new messages.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, selectedClinicId]);

  const send = async () => {
    const body = draft.trim();
    if (!body || !patientId || !selectedClinicId || sending) return;
    setSending(true);
    setDraft('');
    // Optimistic bubble.
    const optimistic: Message = {
      id: `tmp-${Date.now()}`,
      patient_id: patientId,
      clinic_id: selectedClinicId,
      sender: 'patient',
      body,
      created_at: new Date().toISOString(),
      read_by_patient: 1,
      read_by_clinic: 0,
    };
    setMessages((prev) => [...prev, optimistic]);
    try {
      const saved = await api.sendMessage({ patientId, clinicId: selectedClinicId, sender: 'patient', body });
      setMessages((prev) => prev.map((m) => (m.id === optimistic.id ? saved : m)));
      loadThreads();
    } catch {
      // Roll back on failure.
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setDraft(body);
    } finally {
      setSending(false);
    }
  };

  const selectedThread = threads.find((t) => t.clinic.id === selectedClinicId) || null;
  const selectedClinic = clinics.find((c) => c.id === selectedClinicId) || null;
  const selectedName = selectedThread?.clinic.name || selectedClinic?.name || 'Your clinic';

  // Clinics the patient does not yet have a thread with (for the picker).
  const threadClinicIds = new Set(threads.map((t) => t.clinic.id));
  const otherClinics = clinics.filter((c) => !threadClinicIds.has(c.id));

  if (!activePatient) {
    return (
      <div>
        <h1 className="text-2xl font-extrabold text-navy-deep">Messages</h1>
        <Card className="mt-5">
          <EmptyState icon={<MessageSquare className="h-10 w-10" />} title="No profile selected" sub="Choose a family member to view messages." />
        </Card>
      </div>
    );
  }

  const hasThreads = threads.length > 0;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">Messages</h1>
          <p className="text-navy/60 text-sm mt-0.5 inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-nuri-500" /> Ask My Clinic — chat with your care team.
          </p>
        </div>
      </div>

      {!hasThreads && !selectedClinicId ? (
        // Friendly empty state with a clinic picker to start a conversation.
        <Card className="mt-5 max-w-xl mx-auto text-center">
          <div className="flex justify-center mb-3 text-nuri-400">
            <MessageSquare className="h-10 w-10" />
          </div>
          <div className="font-semibold text-navy-deep">No conversations yet</div>
          <p className="text-sm text-navy/60 mt-1">Start a chat with one of your clinics to ask a question.</p>
          <div className="mt-4 grid gap-2 text-left">
            {otherClinics.length === 0 ? (
              <p className="text-sm text-navy/40 text-center">No clinics available.</p>
            ) : (
              otherClinics.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedClinicId(c.id)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl border border-paper-line hover:border-nuri-300 hover:bg-nuri-50 transition-colors text-left"
                >
                  <Avatar name={c.name} seed={c.id} size={40} />
                  <div className="min-w-0">
                    <div className="font-semibold text-navy-deep truncate">{c.name}</div>
                    <div className="text-xs text-navy/50 truncate">{c.area}</div>
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>
      ) : (
        <div className="mt-5 grid lg:grid-cols-[320px_1fr] gap-4">
          {/* Thread list */}
          <Card className={`p-0 overflow-hidden ${selectedClinicId ? 'hidden lg:block' : ''}`}>
            <div className="divide-y divide-paper-line max-h-[70vh] overflow-y-auto">
              {threads.map((t) => (
                <button
                  key={t.clinic.id}
                  type="button"
                  onClick={() => setSelectedClinicId(t.clinic.id)}
                  className={`w-full text-left p-4 flex items-start gap-3 transition-colors ${
                    t.clinic.id === selectedClinicId ? 'bg-nuri-50' : 'hover:bg-paper'
                  }`}
                >
                  <Avatar name={t.clinic.name} seed={t.clinic.id} size={40} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-navy-deep truncate">{t.clinic.name}</span>
                      {t.last && <span className="text-[11px] text-navy/40 shrink-0">{fmtDate(t.last.created_at)}</span>}
                    </div>
                    <div className="text-sm text-navy/60 truncate mt-0.5">
                      {t.last ? (t.last.sender === 'patient' ? 'You: ' : '') + t.last.body : 'No messages yet'}
                    </div>
                  </div>
                  {t.unread > 0 && <Badge className="bg-nuri-500 text-white border-nuri-500">{t.unread}</Badge>}
                </button>
              ))}
              {/* Start a new conversation with another clinic */}
              {otherClinics.length > 0 && (
                <div className="p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-navy/40 px-1 mb-1">Start a new chat</div>
                  {otherClinics.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedClinicId(c.id)}
                      className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-paper transition-colors text-left"
                    >
                      <Avatar name={c.name} seed={c.id} size={32} />
                      <span className="text-sm text-navy/70 truncate">{c.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* Conversation */}
          {selectedClinicId ? (
            <Card className="p-0 flex flex-col min-h-[400px] max-h-[70vh]">
              <div className="p-4 border-b border-paper-line flex items-center gap-3">
                <button type="button" onClick={() => setSelectedClinicId(null)} className="lg:hidden text-navy/50 hover:text-navy">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <Avatar name={selectedName} seed={selectedClinicId} size={40} />
                <div>
                  <div className="font-bold text-navy-deep">{selectedName}</div>
                  <div className="text-xs text-navy/50 flex items-center gap-1">
                    <Building2 className="h-3 w-3" /> Ask My Clinic
                  </div>
                </div>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                {loadingMsgs ? (
                  <div className="flex items-center justify-center gap-2 text-navy/40 py-10">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading…
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-sm text-navy/40 py-10">Send a message to start the conversation.</div>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className={`flex ${m.sender === 'patient' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                          m.sender === 'patient'
                            ? 'bg-nuri-500 text-white rounded-br-md'
                            : 'bg-paper text-navy-deep border border-paper-line rounded-bl-md'
                        }`}
                      >
                        <div className="whitespace-pre-wrap break-words">{m.body}</div>
                        <div className={`text-[10px] mt-1 ${m.sender === 'patient' ? 'text-white/70' : 'text-navy/40'}`}>
                          {fmtTime(m.created_at)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-3 border-t border-paper-line flex items-center gap-2">
                <input
                  className="input flex-1"
                  placeholder="Message your clinic…"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                />
                <button type="button" className="btn-primary px-3" onClick={send} disabled={sending || !draft.trim()}>
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
              </div>
            </Card>
          ) : (
            <Card className="hidden lg:grid place-items-center min-h-[400px]">
              <EmptyState icon={<MessageSquare className="h-10 w-10" />} title="Select a conversation" sub="Choose a clinic to view your messages." />
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
