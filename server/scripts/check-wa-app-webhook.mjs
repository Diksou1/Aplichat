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

const APP_ID = '1868394237179539';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
const { rows } = await pool.query(
  `SELECT access_token FROM channels WHERE type='whatsapp' AND external_id='1362391900288243' LIMIT 1`
);
const userToken = rows[0]?.access_token;
const appId = process.env.META_APP_ID || APP_ID;
const appSecret = process.env.META_APP_SECRET || '6f4c042d78e5dbf611bcd85b6a6ffd59';

// App access token
const tokRes = await fetch(
  `https://graph.facebook.com/v21.0/oauth/access_token?client_id=${appId}&client_secret=${appSecret}&grant_type=client_credentials`
);
const tokData = await tokRes.json();
const appToken = tokData.access_token;
console.log('app token ok', !!appToken, tokData.error?.message || '');

const subs = await fetch(`https://graph.facebook.com/v21.0/${appId}/subscriptions?access_token=${appToken}`);
const subsData = await subs.json();
console.log('app subscriptions', JSON.stringify(subsData, null, 2).slice(0, 2500));

// Override WABA webhook to our URL (optional) — check phone webhook again
const phone = await fetch(
  `https://graph.facebook.com/v21.0/1362391900288243?fields=webhook_configuration&access_token=${userToken}`
);
console.log('phone webhook', JSON.stringify(await phone.json(), null, 2));

await pool.end();
