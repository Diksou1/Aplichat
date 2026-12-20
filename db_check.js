
import { query } from './server/src/config/database.js';

async function check() {
  try {
    const res = await query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'messages'
    `, []);
    console.log(JSON.stringify(res.rows, null, 2));
    
    const countRes = await query(`SELECT COUNT(*) FROM messages`, []);
    console.log('Total messages:', countRes.rows[0].count);
    
    const lastMsgs = await query(`
      SELECT id, type, text, media_url, timestamp, interactive 
      FROM messages 
      ORDER BY timestamp DESC LIMIT 5
    `, []);
    console.log('Last 5 messages:', JSON.stringify(lastMsgs.rows, null, 2));
    
  } catch (e) {
    console.error(e);
  }
}

check();
