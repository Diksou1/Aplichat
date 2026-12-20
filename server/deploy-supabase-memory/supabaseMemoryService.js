import { logger } from '../utils/logger.js';

const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://alhvyfxsojhspxtqyxwy.supabase.co').replace(
  /\/$/,
  ''
);
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '';

function mapRol(sender) {
  const s = String(sender || '').toLowerCase();
  if (s === 'user') return 'user';
  if (s === 'bot' || s === 'human') return 'assistant';
  return s || 'user';
}

export async function forwardMessageToSupabaseMemory(message) {
  if (!SUPABASE_KEY) return;
  const texto = String(message.text || '').trim();
  if (!texto) return;
  const negocioId = message.company_id;
  const contactoId = message.user_id;
  if (!negocioId || !contactoId) return;

  const res = await fetch(`${SUPABASE_URL}/rest/v1/logica_memoria_corta`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({
      negocio_id: negocioId,
      contacto_id: contactoId,
      rol: mapRol(message.sender),
      texto,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Supabase memoria_corta ${res.status}: ${errText.slice(0, 300)}`);
  }
}

export function enqueueSupabaseMemory(message) {
  forwardMessageToSupabaseMemory(message).catch((err) => {
    logger.warn('Supabase memoria_corta:', (err && err.message) || err);
  });
}
