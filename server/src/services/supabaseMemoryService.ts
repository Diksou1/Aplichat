import { logger } from '../utils/logger.js';
import type { Message } from '../models/Message.js';

/**
 * Dual-write de chats a Supabase (Cerebro Apli → logica_memoria_corta)
 * para que la IA externa lea la conversación en tiempo real.
 *
 * Env:
 *   SUPABASE_URL=https://alhvyfxsojhspxtqyxwy.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY=...
 */
const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://alhvyfxsojhspxtqyxwy.supabase.co').replace(
  /\/$/,
  ''
);
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '';

function mapRol(sender?: string): string {
  const s = String(sender || '').toLowerCase();
  if (s === 'user') return 'user';
  if (s === 'bot' || s === 'human') return 'assistant';
  return s || 'user';
}

export async function forwardMessageToSupabaseMemory(message: Message): Promise<void> {
  if (!SUPABASE_KEY) return;
  const texto = String(message.text || '').trim();
  if (!texto) return;
  const negocioId = message.company_id;
  const contactoId = message.user_id;
  if (!negocioId || !contactoId) return;

  const body = {
    negocio_id: negocioId,
    contacto_id: contactoId,
    rol: mapRol(message.sender),
    texto,
  };

  const res = await fetch(`${SUPABASE_URL}/rest/v1/logica_memoria_corta`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Supabase memoria_corta ${res.status}: ${errText.slice(0, 300)}`);
  }
}

/** Inserción en lote (backfill reciente). */
export async function pushMessagesToSupabaseMemory(
  rows: Array<{ negocio_id: string; contacto_id: string; rol: string; texto: string }>
): Promise<number> {
  if (!SUPABASE_KEY || !rows.length) return 0;
  const payload = rows
    .filter(r => r.negocio_id && r.contacto_id && String(r.texto || '').trim())
    .map(r => ({
      negocio_id: r.negocio_id,
      contacto_id: r.contacto_id,
      rol: mapRol(r.rol),
      texto: String(r.texto).trim(),
    }));
  if (!payload.length) return 0;

  const res = await fetch(`${SUPABASE_URL}/rest/v1/logica_memoria_corta`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Supabase batch ${res.status}: ${errText.slice(0, 300)}`);
  }
  return payload.length;
}

export function enqueueSupabaseMemory(message: Message): void {
  forwardMessageToSupabaseMemory(message).catch(err => {
    logger.warn('Supabase memoria_corta:', (err as Error)?.message || err);
  });
}
