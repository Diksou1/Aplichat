import { query } from '../config/database.js';
export class ScheduledEventModel {
    static async create(data) {
        const result = await query(`INSERT INTO scheduled_events (id, user_id, status, schedule, content)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`, [
            data.id,
            data.user_id || null,
            data.status || 'pending',
            JSON.stringify(data.schedule),
            JSON.stringify(data.content)
        ]);
        return result.rows[0];
    }
    static async findAll() {
        const result = await query('SELECT * FROM scheduled_events ORDER BY created_at ASC');
        return result.rows;
    }
    static async findPending() {
        const result = await query("SELECT * FROM scheduled_events WHERE status = 'pending' ORDER BY created_at ASC");
        return result.rows;
    }
    static async update(id, data) {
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
        if (fields.length === 0)
            return;
        values.push(id);
        await query(`UPDATE scheduled_events SET ${fields.join(', ')}, updated_at = NOW() WHERE id = $${i}`, values);
    }
    static async updateStatus(id, status) {
        await query('UPDATE scheduled_events SET status = $1, updated_at = NOW() WHERE id = $2', [status, id]);
    }
    static async deleteById(id) {
        await query('DELETE FROM scheduled_events WHERE id = $1', [id]);
    }
    static async deleteAll() {
        await query('DELETE FROM scheduled_events');
    }
}
//# sourceMappingURL=ScheduledEvent.js.map