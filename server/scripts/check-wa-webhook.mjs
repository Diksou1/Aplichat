import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
for (const p of [path.join(__dirname, '../.env'), path.join(__dirname, '../../.env')]) {
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!m || process.env[m[1]]) continue;
    process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const phoneId = process.argv[2] || '1362391900288243';
const { rows } = await pool.query(
  `SELECT access_token, settings->>'waba_id' AS waba_id, external_id
   FROM channels WHERE type='whatsapp' AND external_id=$1 LIMIT 1`,
  [phoneId]
);
if (!rows[0]) {
  console.log('no channel');
  process.exit(1);
}
const token = rows[0].access_token;
const wabaId = rows[0].waba_id;
console.log('phone', phoneId, 'waba', wabaId);

async function get(url) {
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data };
}

const phone = await get(
  `https://graph.facebook.com/v21.0/${phoneId}?fields=id,display_phone_number,verified_name,quality_rating,code_verification_status,is_official_business_account,platform_type,throughput,webhook_configuration`
);
console.log('phone info', phone.status, JSON.stringify(phone.data, null, 2).slice(0, 1500));

if (wabaId) {
  const subs = await get(`https://graph.facebook.com/v21.0/${wabaId}/subscribed_apps`);
  console.log('subscribed_apps', subs.status, JSON.stringify(subs.data, null, 2).slice(0, 1500));

  // ensure subscribe
  const sub = await fetch(`https://graph.facebook.com/v21.0/${wabaId}/subscribed_apps`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  const subData = await sub.json().catch(() => ({}));
  console.log('subscribe POST', sub.status, JSON.stringify(subData));

  const subs2 = await get(`https://graph.facebook.com/v21.0/${wabaId}/subscribed_apps`);
  console.log('subscribed_apps after', subs2.status, JSON.stringify(subs2.data, null, 2).slice(0, 1500));
}

await pool.end();
