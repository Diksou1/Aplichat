
import { query } from '../config/database.js';

export interface ScheduledEventData {
  id: string;
  user_id?: string;
  status: 'pending' | 'sent' | 'failed';
  schedule: any;
  content: any;
  created_at?: Date;
}

export class ScheduledEventModel {
  static async create(data: ScheduledEventData): Promise<ScheduledEventData> {
    const result = await query(
      `INSERT INTO scheduled_events (id, user_id, status, schedule, content)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        data.id,
        data.user_id || null,
        data.status || 'pending',
        JSON.stringify(data.schedule),
        JSON.stringify(data.content)
      ]
    );
    return result.rows[0];
  }

  static async findAll(): Promise<ScheduledEventData[]> {
    const result = await query('SELECT * FROM scheduled_events ORDER BY created_at ASC');
    return result.rows;
  }

  static async findPending(): Promise<ScheduledEventData[]> {
    const result = await query("SELECT * FROM scheduled_events WHERE status = 'pending' ORDER BY created_at ASC");
    return result.rows;
  }

  static async update(id: string, data: { status?: string, schedule?: any }): Promise<void> {
    const fields = [];
    const values = [];
    let i = 1;

    if (data.status) {
      fields.push(`status = $${i++}`);
      values.push(data.status);
    }
    if (data.schedule) {
      fields.push(`schedule = $${i++}`);
      values.push(JSON.stringify(data.schedule));
    }

    if (fields.length === 0) return;

    values.push(id);
    await query(
      `UPDATE scheduled_events SET ${fields.join(', ')}, updated_at = NOW() WHERE id = $${i}`,
      values
    );
  }

  static async updateStatus(id: string, status: string): Promise<void> {
    await query('UPDATE scheduled_events SET status = $1, updated_at = NOW() WHERE id = $2', [status, id]);
  }

  static async deleteById(id: string): Promise<void> {
    await query('DELETE FROM scheduled_events WHERE id = $1', [id]);
  }

  static async deleteAll(): Promise<void> {
    await query('DELETE FROM scheduled_events');
  }
}
