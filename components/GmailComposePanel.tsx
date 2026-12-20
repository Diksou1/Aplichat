import React, { useEffect, useMemo, useState } from 'react';
import { API_BASE_URL } from '../constants/api';

type Contact = {
  id: string;
  name?: string;
  email?: string | null;
  phone?: string;
};

function authHeaders(): HeadersInit {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const raw = localStorage.getItem('crm_auth');
    const auth = raw ? JSON.parse(raw) : null;
    if (auth?.token) h.Authorization = `Bearer ${auth.token}`;
    if (auth?.company?.id) h['x-company-id'] = String(auth.company.id);
  } catch {
    /* ignore */
  }
  h['x-slot-id'] = localStorage.getItem('activeSlotId') || 'slot-1';
  return h;
}

function contactEmail(c: Contact): string {
  return String(c.email || c.phone || '')
    .replace(/^email:/i, '')
    .trim();
}

export function GmailComposePanel({
  onClose,
  prefill,
}: {
  onClose: () => void;
  prefill?: { toEmail?: string; name?: string; userId?: string; subject?: string };
}) {
  const [toEmail, setToEmail] = useState(prefill?.toEmail || '');
  const [toName, setToName] = useState(prefill?.name || '');
  const [userId, setUserId] = useState(prefill?.userId || '');
  const [subject, setSubject] = useState(prefill?.subject || '');
  const [body, setBody] = useState('');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  useEffect(() => {
    void (async () => {
      try {
        const r = await fetch(`${API_BASE_URL}/conversations?channel=email&limit=80`, {
          headers: authHeaders(),
        });
        const j = await r.json();
        setContacts(Array.isArray(j.conversations) ? j.conversations : []);
      } catch {
        /* ignore */
      }
    })();
  }, []);

  const suggestions = useMemo(() => {
    const q = toEmail.trim().toLowerCase();
    const list = !q
      ? contacts.slice(0, 8)
      : contacts
          .filter((c) => {
            const em = contactEmail(c).toLowerCase();
            const nm = String(c.name || '').toLowerCase();
            return em.includes(q) || nm.includes(q);
          })
          .slice(0, 8);
    return list;
  }, [contacts, toEmail]);

  const send = async () => {
    const to = toEmail.trim().toLowerCase();
    const text = body.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      setError('Escribe un correo válido en Para');
      return;
    }
    if (!text) {
      setError('Escribe el mensaje');
      return;
    }
    setBusy(true);
    setError('');
    setOk('');
    try {
      const r = await fetch(`${API_BASE_URL}/gmail/compose`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          toEmail: to,
          subject,
          bodyText: text,
          name: toName || undefined,
          userId: userId || undefined,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'No se pudo enviar');
      setOk('Enviado');
      window.dispatchEvent(
        new CustomEvent('gmail_compose_sent', {
          detail: { userId: j.userId, gmailMessageId: j.gmailMessageId },
        })
      );
      setTimeout(onClose, 600);
    } catch (e: any) {
      setError(e?.message || 'Error al enviar');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[220] pointer-events-none">
      {!expanded && (
        <div className="absolute inset-0 bg-black/30 pointer-events-auto md:block hidden" onClick={onClose} />
      )}
      <div
        className={`pointer-events-auto absolute bg-white shadow-2xl flex flex-col overflow-hidden font-sans text-[#202124] ${
          expanded
            ? 'inset-0 rounded-none'
            : 'right-4 bottom-4 w-[min(560px,calc(100vw-24px))] h-[min(560px,calc(100vh-80px))] rounded-t-lg max-md:inset-0 max-md:rounded-none max-md:w-full max-md:h-full'
        }`}
      >
        <div className="bg-[#404040] text-white px-3 py-2.5 flex items-center justify-between">
          <div className="text-sm font-medium">Nuevo mensaje</div>
          <div className="flex gap-1">
            <button type="button" className="px-2 opacity-90 hover:opacity-100" onClick={() => setExpanded((v) => !v)} title="Pantalla completa">
              ⤢
            </button>
            <button type="button" className="px-2 opacity-90 hover:opacity-100" onClick={onClose} title="Cerrar">
              ✕
            </button>
          </div>
        </div>

        <div className="relative flex items-center gap-2 px-3.5 py-1.5 border-b border-[#e8eaed]">
          <label className="text-[13px] text-[#5f6368] w-[42px]">Para</label>
          <input
            type="email"
            className="flex-1 outline-none text-sm py-1.5 bg-transparent"
            placeholder="destinatario@correo.com"
            value={toEmail}
            onChange={(e) => {
              setToEmail(e.target.value);
              setUserId('');
              setShowSuggest(true);
            }}
            onFocus={() => setShowSuggest(true)}
          />
          {showSuggest && suggestions.length > 0 && (
            <div className="absolute left-3.5 right-3.5 top-full z-10 bg-white border border-[#dadce0] rounded-lg max-h-44 overflow-auto shadow-md">
              {suggestions.map((c) => {
                const em = contactEmail(c);
                return (
                  <button
                    key={c.id}
                    type="button"
                    className="block w-full text-left px-3 py-2.5 text-[13px] hover:bg-[#f1f3f4]"
                    onClick={() => {
                      setToEmail(em);
                      setUserId(c.id);
                      setToName(c.name || em);
                      setShowSuggest(false);
                    }}
                  >
                    <strong>{c.name || em}</strong>
                    <div className="text-[12px] text-[#5f6368]">{em}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 px-3.5 py-1.5 border-b border-[#e8eaed]">
          <label className="text-[13px] text-[#5f6368] w-[42px]">Asunto</label>
          <input
            type="text"
            className="flex-1 outline-none text-sm py-1.5 bg-transparent"
            placeholder="Asunto"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </div>

        <div className="flex-1 min-h-0 p-3.5">
          <textarea
            className="w-full h-full outline-none resize-none text-sm leading-relaxed"
            placeholder="Escribe tu mensaje…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2.5 px-3 py-3 border-t border-[#f1f3f4]">
          <button
            type="button"
            disabled={busy}
            onClick={() => void send()}
            className="bg-[#0b57d0] text-white rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-55"
          >
            {busy ? 'Enviando…' : 'Enviar'}
          </button>
          {error ? <span className="text-[12px] text-[#b3261e]">{error}</span> : null}
          {ok ? <span className="text-[12px] text-[#137333]">{ok}</span> : null}
          <button type="button" className="ml-auto text-[#5f6368] text-sm px-2" onClick={onClose}>
            Descartar
          </button>
        </div>
      </div>
    </div>
  );
}
