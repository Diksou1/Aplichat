
import { query } from './server/src/config/database';

async function check() {
  try {
    const res = await (query as any)(`
      SELECT id, type, text, media_url, timestamp, user_id, sender
      FROM messages 
      ORDER BY timestamp DESC LIMIT 20
    `, []);
    console.log(JSON.stringify(res.rows, null, 2));
  } catch (e) {
    console.error(e);
  }
}

check();
