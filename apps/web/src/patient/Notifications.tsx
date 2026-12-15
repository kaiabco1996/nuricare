import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, Users, CreditCard, Pill, Shield, FileText, MessageSquare,
  CalendarClock, CheckCheck, BellOff, Loader2,
} from 'lucide-react';
import { Card, Pill as PillTab, EmptyState } from '../ui';
import { useApp } from '../lib/store';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';
import type { Notification } from '../lib/types';

type KindMeta = { icon: React.ReactNode; className: string };

// Keyed by lowercased kind so we tolerate whatever casing the backend sends.
const KIND_META: Record<string, KindMeta> = {
  appointment: { icon: <Bell className="h-4 w-4" />, className: 'bg-nuri-50 text-nuri-600' },
  queue: { icon: <Users className="h-4 w-4" />, className: 'bg-violet-50 text-violet-600' },
  payment: { icon: <CreditCard className="h-4 w-4" />, className: 'bg-rose-50 text-rose-600' },
  medication: { icon: <Pill className="h-4 w-4" />, className: 'bg-emerald-50 text-emerald-600' },
  insurance: { icon: <Shield className="h-4 w-4" />, className: 'bg-amber-50 text-amber-600' },
  records: { icon: <FileText className="h-4 w-4" />, className: 'bg-sky-50 text-sky-600' },
  message: { icon: <MessageSquare className="h-4 w-4" />, className: 'bg-teal-50 text-teal-600' },
  'follow-up': { icon: <CalendarClock className="h-4 w-4" />, className: 'bg-indigo-50 text-indigo-600' },
};
const DEFAULT_META: KindMeta = { icon: <Bell className="h-4 w-4" />, className: 'bg-slate-100 text-slate-600' };
const metaFor = (kind: string) => KIND_META[kind.toLowerCase()] || DEFAULT_META;

function relTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diff = Date.now() - then;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-SG', { day: 'numeric', month: 'short' });
}

export default function Notifications() {
  const { activePatient } = useApp();
  const navigate = useNavigate();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');

  // Load notifications for the active patient.
  useEffect(() => {
    if (!activePatient) return;
    let alive = true;
    setLoading(true);
    api.notifications(activePatient.id)
      .then((ns) => { if (alive) setItems(ns); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [activePatient?.id]);

  // Live updates: join the patient room and prepend new notifications.
  useEffect(() => {
    if (!activePatient) return;
    const socket = getSocket();
    socket.emit('join:patient', activePatient.id);
    const onNew = (n: Notification) => {
      setItems((prev) => (prev.some((x) => x.id === n.id) ? prev : [n, ...prev]));
    };
    socket.on('notification:new', onNew);
    return () => { socket.off('notification:new', onNew); };
  }, [activePatient?.id]);

  const unreadCount = items.filter((n) => n.read === 0).length;

  // Distinct kinds present, in first-seen order.
  const kinds = useMemo(() => {
    const seen: string[] = [];
    for (const n of items) if (!seen.includes(n.kind)) seen.push(n.kind);
    return seen;
  }, [items]);
  const filters = ['All', ...kinds];

  const shown = useMemo(
    () => items.filter((n) => filter === 'All' || n.kind === filter),
    [items, filter]
  );

  const openNotification = async (n: Notification) => {
    if (n.read === 0) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: 1 } : x)));
      api.readNotification(n.id).catch(() => {});
    }
    if (n.link) navigate(n.link);
  };

  const markAll = async () => {
    if (!activePatient || unreadCount === 0) return;
    setItems((prev) => prev.map((x) => ({ ...x, read: 1 })));
    api.readAllNotifications(activePatient.id).catch(() => {});
  };

  if (!activePatient) {
    return (
      <div className="max-w-2xl">
        <Card className="mt-4">
          <EmptyState icon={<BellOff className="h-10 w-10" />} title="No patient selected" sub="Choose a patient to view their notifications." />
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-deep">
            Notifications {unreadCount > 0 && <span className="text-nuri-500">({unreadCount})</span>}
          </h1>
          <p className="text-navy/60 text-sm mt-0.5">Reminders and updates from your clinics.</p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 flex-wrap justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {filters.map((f) => (
            <PillTab key={f} active={filter === f} onClick={() => setFilter(f)}>{f}</PillTab>
          ))}
        </div>
        <button
          type="button"
          onClick={markAll}
          disabled={unreadCount === 0}
          className="btn-outline btn-sm text-nuri-600 shrink-0 disabled:opacity-50"
        >
          <CheckCheck className="h-4 w-4" /> Mark all read
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-navy/50 py-16 justify-center">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading notifications…
        </div>
      ) : shown.length === 0 ? (
        <Card className="mt-4">
          <EmptyState icon={<BellOff className="h-10 w-10" />} title="No notifications" sub="You're all caught up." />
        </Card>
      ) : (
        <Card className="mt-4 p-0 divide-y divide-paper-line overflow-hidden">
          {shown.map((n) => {
            const meta = metaFor(n.kind);
            const unread = n.read === 0;
            const clickable = !!n.link;
            return (
              <div
                key={n.id}
                onClick={() => openNotification(n)}
                role={clickable ? 'button' : undefined}
                tabIndex={clickable ? 0 : undefined}
                onKeyDown={clickable ? (e) => { if (e.key === 'Enter') openNotification(n); } : undefined}
                className={`flex items-start gap-3 p-4 transition-colors ${unread ? 'bg-nuri-50/40' : ''} ${clickable ? 'cursor-pointer hover:bg-paper' : ''}`}
              >
                <span className={`grid place-items-center h-9 w-9 rounded-lg shrink-0 ${meta.className}`}>{meta.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-navy-deep">{n.title}</span>
                    {unread && <span className="h-2 w-2 rounded-full bg-nuri-500 shrink-0" />}
                  </div>
                  <div className="text-sm text-navy/60 mt-0.5">{n.body}</div>
                  <div className="text-xs text-navy/40 mt-1">{n.kind} · {relTime(n.created_at)}</div>
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
