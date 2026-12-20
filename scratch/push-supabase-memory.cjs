/**
 * Backfill: mensajes recientes de Neon → Supabase logica_memoria_corta
 *
 * Uso:
 *   set SUPABASE_SERVICE_ROLE_KEY=eyJ...
 *   node scratch/push-supabase-memory.cjs
 */
const { Client } = require('pg');

const DATABASE_URL = process.env.DATABASE_URL || '';
const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://alhvyfxsojhspxtqyxwy.supabase.co').replace(
  /\/$/,
  ''
);
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '';
const HOURS = Number(process.env.HOURS || 24);

function mapRol(sender) {
  const s = String(sender || '').toLowerCase();
  if (s === 'user') return 'user';
  return 'assistant';
}

async function main() {
  if (!DATABASE_URL) {
    console.error('Falta DATABASE_URL');
    process.exit(1);
  }
  if (!SUPABASE_KEY) {
    console.error('Falta SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }
  const client = new Client({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await client.connect();
  const { rows } = await client.query(
    `SELECT company_id, user_id, sender, text
     FROM messages
     WHERE text IS NOT NULL AND length(trim(text)) > 0
       AND timestamp > NOW() - ($1 || ' hours')::interval
     ORDER BY timestamp ASC
     LIMIT 500`,
    [String(HOURS)]
  );
  await client.end();

  const payload = rows
    .filter(r => r.company_id && r.user_id)
    .map(r => ({
      negocio_id: r.company_id,
      contacto_id: r.user_id,
      rol: mapRol(r.sender),
      texto: String(r.text).trim(),
    }));

  console.log('Filas a enviar:', payload.length);
  if (!payload.length) return;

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
    console.error('Error Supabase', res.status, await res.text());
    process.exit(1);
  }
  console.log('OK → logica_memoria_corta');
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
