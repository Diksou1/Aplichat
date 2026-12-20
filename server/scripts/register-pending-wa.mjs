/**
 * Registra en Meta números WhatsApp del CRM que aún no tienen cloud_registered.
 * Uso: node scripts/register-pending-wa.mjs
 * Requiere DATABASE_URL en el entorno o en server/.env
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
function loadEnv() {
  for (const p of [path.join(__dirname, '../.env'), path.join(__dirname, '../../.env')]) {
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
      if (!m || process.env[m[1]]) continue;
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}
loadEnv();

const pin = process.env.WA_REGISTER_PIN || String(Math.floor(100000 + Math.random() * 900000));
const filterExternalId = process.argv[2] || '';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('sslmode=require') ? { rejectUnauthorized: false } : undefined,
});

const { rows } = await pool.query(
  `SELECT id, company_id, slot_id, external_id, access_token, settings
   FROM channels
   WHERE type = 'whatsapp'
     AND access_token IS NOT NULL
     AND access_token <> ''
     AND external_id IS NOT NULL
     AND external_id <> 'pending_id'
     AND ($1 = '' OR external_id = $1)`,
  [filterExternalId]
);

console.log('canales', rows.length, 'pin', pin);

for (const row of rows) {
  const phoneId = row.external_id;
  const token = row.access_token;
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneId)}/register`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ messaging_product: 'whatsapp', pin }),
    });
    const data = await r.json().catch(() => ({}));
    const ok = r.ok || /already registered/i.test(JSON.stringify(data));
    console.log(phoneId, r.status, ok ? 'OK' : 'FAIL', data?.error?.message || data?.success || '');
    await pool.query(
      `UPDATE channels
       SET settings = COALESCE(settings, '{}'::jsonb) || $1::jsonb, updated_at = NOW()
       WHERE id = $2`,
      [
        JSON.stringify({
          cloud_registered: ok,
          cloud_register_error: ok ? null : data?.error?.message || `HTTP ${r.status}`,
        }),
        row.id,
      ]
    );
  } catch (e) {
    console.log(phoneId, 'ERR', e.message);
  }
}

await pool.end();
