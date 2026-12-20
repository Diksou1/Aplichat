import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, Plus, Trash2, Users, X } from 'lucide-react';
import { BotUser } from '../types';
import { API_BASE_URL } from '../constants/api';

type ReminderKind = 'cobro' | 'campana';

interface GmailRemindersPanelProps {
  users: BotUser[];
  token?: string;
  slotId?: string;
}

interface ScheduledRow {
  id: string;
  userId: string;
  status: string;
  schedule: { date?: string; time?: string; timestamp?: number };
  content: {
    text?: string;
    emailSubject?: string;
    reminderType?: string;
    isGmailReminder?: boolean;
  };
  createdAt?: number;
}

function authHeaders(token?: string, slotId?: string): HeadersInit {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  if (slotId) h['x-slot-id'] = slotId;
  try {
    const raw = localStorage.getItem('crm_auth');
    const auth = raw ? JSON.parse(raw) : null;
    if (!h.Authorization && auth?.token) h.Authorization = `Bearer ${auth.token}`;
    if (auth?.company?.id) h['x-company-id'] = String(auth.company.id);
  } catch {
    /* ignore */
  }
  return h;
}

function emailOf(u: BotUser): string {
  const e = String(u.email || '').trim();
  if (e.includes('@')) return e.toLowerCase();
  const p = String(u.phone || '').trim();
  return p.includes('@') ? p.toLowerCase() : '';
}

export const GmailRemindersPanel: React.FC<GmailRemindersPanelProps> = ({
  users,
  token,
  slotId = 'slot-1',
}) => {
  const contacts = useMemo(
    () =>
      users
        .filter((u) => !u.isBroadcast && emailOf(u))
        .sort((a, b) => (a.name || '').localeCompare(b.name || '')),
    [users]
  );

  const [tab, setTab] = useState<'lista' | 'crear'>('lista');
  const [kind, setKind] = useState<ReminderKind>('cobro');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('09:00');
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [events, setEvents] = useState<ScheduledRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [okMsg, setOkMsg] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        emailOf(u).includes(q)
    );
  }, [contacts, search]);

  const loadEvents = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/scheduled-events`, {
        headers: authHeaders(token, slotId),
      });
      if (!res.ok) return;
      const data = await res.json();
      const rows = (data.events || []) as ScheduledRow[];
      const contactIds = new Set(contacts.map((c) => String(c.id)));
      setEvents(
        rows
          .filter((e) => {
            const c = e.content || {};
            if (c.isGmailReminder) return true;
            return contactIds.has(String(e.userId)) && Boolean(c.emailSubject || c.reminderType);
          })
          .sort(
            (a, b) =>
              Number(a.schedule?.timestamp || 0) - Number(b.schedule?.timestamp || 0)
          )
      );
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    void loadEvents();
    const t = window.setInterval(() => void loadEvents(), 20000);
    return () => window.clearInterval(t);
  }, [contacts.length, token, slotId]);

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAllFiltered = () => {
    const ids = filtered.map((u) => u.id);
    setSelected((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const programar = async () => {
    setError('');
    setOkMsg('');
    const subj = subject.trim();
    const text = body.trim();
    if (!subj) {
      setError('Indica el asunto del correo');
      return;
    }
    if (!text) {
      setError('Escribe el mensaje del recordatorio');
      return;
    }
    if (selected.length === 0) {
      setError('Selecciona al menos un destinatario');
      return;
    }
    const ts = new Date(`${date}T${time}:00`);
    if (Number.isNaN(ts.getTime()) || ts.getTime() < Date.now() - 60_000) {
      setError('La fecha y hora deben ser válidas (futuro)');
      return;
    }

    setBusy(true);
    try {
      const timeFull = `${time.length === 5 ? time + ':00' : time}`;
      const payloads = selected.map((userId, idx) => ({
        id: `gmail_rem_${Date.now()}_${userId}_${idx}`,
        status: 'pending',
        userId,
        schedule: {
          date,
          time: timeFull,
          timestamp: ts.getTime() + idx * 500,
        },
        content: {
          text,
          emailSubject: subj,
          reminderType: kind,
          isGmailReminder: true,
        },
      }));

      for (const event of payloads) {
        const res = await fetch(`${API_BASE_URL}/scheduled-events`, {
          method: 'POST',
          headers: authHeaders(token, slotId),
          body: JSON.stringify(event),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'No se pudo programar');
        }
      }

      // Espejo local (otros paneles del CRM lo leen)
      try {
        const raw = localStorage.getItem('scheduledEvents');
        const cur = raw ? JSON.parse(raw) : [];
        localStorage.setItem(
          'scheduledEvents',
          JSON.stringify([
            ...cur,
            ...payloads.map((p) => ({ ...p, createdAt: Date.now() })),
          ])
        );
        window.dispatchEvent(new Event('scheduledEventsUpdated'));
      } catch {
        /* ignore */
      }

      setOkMsg(`${payloads.length} recordatorio(s) programado(s)`);
      setSubject('');
      setBody('');
      setSelected([]);
      setTab('lista');
      await loadEvents();
    } catch (e: any) {
      setError(e?.message || 'Error al programar');
    } finally {
      setBusy(false);
    }
  };

  const removeEvent = async (id: string) => {
    try {
      await fetch(`${API_BASE_URL}/scheduled-events/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(token, slotId),
      });
      try {
        const raw = localStorage.getItem('scheduledEvents');
        if (raw) {
          const cur = JSON.parse(raw).filter((e: any) => String(e.id) !== String(id));
          localStorage.setItem('scheduledEvents', JSON.stringify(cur));
          window.dispatchEvent(new Event('scheduledEventsUpdated'));
        }
      } catch {
        /* ignore */
      }
      await loadEvents();
    } catch {
      setError('No se pudo eliminar');
    }
  };

  const nameById = (id: string) => {
    const u = contacts.find((c) => String(c.id) === String(id));
    return u?.name || emailOf(u as BotUser) || id.slice(0, 8);
  };

  return (
    <div className="gmail-reminders-root flex h-full w-full min-w-0 max-w-full flex-col overflow-hidden bg-[#f3f3f3] text-[#1b1b1b] pb-[calc(64px+env(safe-area-inset-bottom,0px))] md:pb-0">
      <header className="flex shrink-0 flex-col gap-2.5 border-b border-[#d1d1d1] bg-white px-3 py-3 md:flex-row md:items-center md:justify-between md:gap-3 md:px-4 md:py-2.5">
        <div>
          <h1 className="text-[15px] font-semibold leading-tight">Recordatorios · Gmail</h1>
          <p className="text-[11px] text-[#605e5c]">
            Cobros y campañas por fecha — independiente del envío masivo de otras redes
          </p>
        </div>
        <div className="flex w-full items-center gap-1 md:w-auto">
          <button
            type="button"
            onClick={() => setTab('lista')}
            className={`min-h-[44px] flex-1 px-3 py-2 text-[13px] font-semibold border md:min-h-0 md:flex-none md:py-1.5 md:text-[12px] ${
              tab === 'lista'
                ? 'border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8]'
                : 'border-[#c8c6c4] bg-white text-[#605e5c]'
            }`}
          >
            Programados
          </button>
          <button
            type="button"
            onClick={() => setTab('crear')}
            className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 px-3 py-2 text-[13px] font-semibold border md:min-h-0 md:flex-none md:py-1.5 md:text-[12px] ${
              tab === 'crear'
                ? 'border-[#1a73e8] bg-[#1a73e8] text-white'
                : 'border-[#c8c6c4] bg-white text-[#605e5c]'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Nuevo
          </button>
        </div>
      </header>

      {tab === 'lista' ? (
        <div className="flex-1 overflow-y-auto p-2 md:p-3" style={{ scrollbarWidth: 'none' }}>
          {events.length === 0 ? (
            <div className="border border-[#c8c6c4] bg-white p-6 text-center text-[13px] text-[#605e5c]">
              No hay recordatorios programados. Crea uno con fecha y destinatarios.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {events.map((ev) => {
                const kind = ev.content?.reminderType === 'campana' ? 'campana' : 'cobro';
                return (
                  <div
                    key={ev.id}
                    className="grid grid-cols-[1fr_auto] gap-x-2.5 gap-y-1.5 border border-[#c8c6c4] bg-white p-3.5"
                  >
                    <div className="col-span-2 flex flex-wrap items-center gap-2">
                      <span
                        className={`border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          kind === 'campana'
                            ? 'border-[#0d904f] bg-[#e6f4ea] text-[#0d652d]'
                            : 'border-[#e37400] bg-[#fff4e5] text-[#8a3700]'
                        }`}
                      >
                        {kind === 'campana' ? 'Campaña' : 'Cobro'}
                      </span>
                      <span className="ml-auto text-[10px] font-bold uppercase text-[#605e5c]">
                        {ev.status || 'pending'}
                      </span>
                    </div>
                    <div className="min-w-0 text-[14px] font-semibold leading-snug break-words">
                      {ev.content?.emailSubject || '(sin asunto)'}
                    </div>
                    <button
                      type="button"
                      title="Eliminar"
                      onClick={() => void removeEvent(ev.id)}
                      className="row-span-2 flex h-9 w-9 items-center justify-center self-center text-[#a4262c] hover:bg-[#fde7e9]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <div className="min-w-0 text-[12px] text-[#605e5c]">
                      {nameById(ev.userId)} · {ev.schedule?.date || '—'}{' '}
                      {(ev.schedule?.time || '').slice(0, 5)}
                      {ev.content?.text ? (
                        <div className="mt-1 truncate">{ev.content.text}</div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <section className="flex max-h-[42vh] w-full flex-col border-b border-[#d1d1d1] bg-white md:max-h-none md:w-[340px] md:border-b-0 md:border-r">
            <div className="flex items-center justify-between border-b border-[#edebe9] px-3 py-2">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                <Users className="h-3.5 w-3.5" />
                Destinatarios
                <span className="text-[#605e5c] font-normal">
                  {selected.length}/{contacts.length}
                </span>
              </div>
              <button
                type="button"
                onClick={selectAllFiltered}
                className="text-[11px] font-semibold text-[#1a73e8]"
              >
                Seleccionar visibles
              </button>
            </div>
            <div className="border-b border-[#edebe9] px-3 py-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar nombre o correo"
                className="w-full border border-[#c8c6c4] bg-[#faf9f8] px-2 py-1.5 text-[12px] outline-none focus:border-[#1a73e8]"
              />
            </div>
            <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
              {filtered.map((u) => {
                const on = selected.includes(u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => toggle(u.id)}
                    className={`flex w-full items-center gap-2 border-b border-[#f3f2f1] px-3 py-2 text-left ${
                      on ? 'bg-[#e8f0fe]' : 'hover:bg-[#faf9f8]'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center border text-[10px] ${
                        on
                          ? 'border-[#1a73e8] bg-[#1a73e8] text-white'
                          : 'border-[#8a8886] bg-white'
                      }`}
                    >
                      {on ? '✓' : ''}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-semibold">
                        {u.name || emailOf(u)}
                      </span>
                      <span className="block truncate text-[10px] text-[#605e5c]">
                        {emailOf(u)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="flex min-h-0 flex-1 flex-col bg-[#faf9f8] p-3">
            <div className="flex flex-1 flex-col gap-2 border border-[#c8c6c4] bg-white p-3">
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setKind('cobro')}
                  className={`px-3 py-1.5 text-[12px] font-semibold border ${
                    kind === 'cobro'
                      ? 'border-[#e37400] bg-[#fff4e5] text-[#8a3700]'
                      : 'border-[#c8c6c4] text-[#605e5c]'
                  }`}
                >
                  Cobro
                </button>
                <button
                  type="button"
                  onClick={() => setKind('campana')}
                  className={`px-3 py-1.5 text-[12px] font-semibold border ${
                    kind === 'campana'
                      ? 'border-[#0d904f] bg-[#e6f4ea] text-[#0d652d]'
                      : 'border-[#c8c6c4] text-[#605e5c]'
                  }`}
                >
                  Campaña
                </button>
              </div>

              <label className="block text-[11px] font-semibold text-[#605e5c]">
                Asunto
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={
                    kind === 'cobro'
                      ? 'Ej. Recordatorio de pago pendiente'
                      : 'Ej. Promoción de temporada'
                  }
                  className="mt-1 w-full border border-[#c8c6c4] px-2 py-1.5 text-[13px] outline-none focus:border-[#1a73e8]"
                />
              </label>

              <label className="flex min-h-0 flex-1 flex-col text-[11px] font-semibold text-[#605e5c]">
                Mensaje
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Texto del correo que se enviará en la fecha indicada…"
                  className="mt-1 min-h-[140px] flex-1 resize-none border border-[#c8c6c4] px-2 py-1.5 text-[13px] font-normal text-[#1b1b1b] outline-none focus:border-[#1a73e8]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] font-semibold text-[#605e5c]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> Fecha de envío
                  </span>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="mt-1 w-full border border-[#c8c6c4] px-2 py-1.5 text-[13px] outline-none focus:border-[#1a73e8]"
                  />
                </label>
                <label className="text-[11px] font-semibold text-[#605e5c]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Hora
                  </span>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="mt-1 w-full border border-[#c8c6c4] px-2 py-1.5 text-[13px] outline-none focus:border-[#1a73e8]"
                  />
                </label>
              </div>

              {error ? (
                <div className="border border-[#a4262c] bg-[#fde7e9] px-2 py-1.5 text-[12px] text-[#a4262c]">
                  {error}
                </div>
              ) : null}
              {okMsg ? (
                <div className="border border-[#0d904f] bg-[#e6f4ea] px-2 py-1.5 text-[12px] text-[#0d652d]">
                  {okMsg}
                </div>
              ) : null}

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setTab('lista');
                    setError('');
                  }}
                  className="inline-flex items-center gap-1 border border-[#c8c6c4] px-3 py-2 text-[12px] text-[#605e5c]"
                >
                  <X className="h-3.5 w-3.5" /> Cancelar
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void programar()}
                  className="bg-[#1a73e8] px-4 py-2 text-[12px] font-semibold text-white disabled:opacity-50"
                >
                  {busy ? 'Programando…' : 'Programar recordatorio'}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
