import { query } from "../config/database.js";
import { logger } from "../utils/logger.js";
import { normalizePhoneNumber } from "../utils/validators.js";
class UserModel {
  /**
   * Busca un usuario por número de teléfono
   */
  static async findByPhone(phone, channel = "whatsapp", slotId = "slot-1", companyId) {
    try {
      const normalizedPhone = normalizePhoneNumber(phone, channel);
      if (companyId) {
        const result2 = await query(
          "SELECT * FROM users WHERE phone = $1 AND channel = $2 AND slot_id = $3 AND company_id = $4 LIMIT 1",
          [normalizedPhone, channel, slotId, companyId]
        );
        return result2.rows[0] || null;
      }
      const result = await query(
        "SELECT * FROM users WHERE phone = $1 AND channel = $2 AND slot_id = $3 LIMIT 1",
        [normalizedPhone, channel, slotId]
      );
      return result.rows[0] || null;
    } catch (error) {
      logger.error("Error al buscar usuario por tel\xE9fono", error);
      throw error;
    }
  }
  /**
   * Busca un usuario por ID
   */
  static async findById(id) {
    try {
      const result = await query("SELECT * FROM users WHERE id = $1", [id]);
      return result.rows[0] || null;
    } catch (error) {
      logger.error("Error al buscar usuario por ID", error);
      throw error;
    }
  }
  /**
   * Busca un usuario por su ID externo de plataforma (ej: PSID de Instagram/Messenger).
   */
  static async findByExternalId(externalId, channel, slotId = "slot-1") {
    try {
      const result = await query(
        "SELECT * FROM users WHERE phone = $1 AND channel = $2 AND slot_id = $3",
        [externalId, channel, slotId]
      );
      return result.rows[0] || null;
    } catch (error) {
      logger.error("Error al buscar usuario por ID externo", { externalId, channel, error });
      throw error;
    }
  }
  /**
   * Crea un nuevo usuario
   */
  static async create(data) {
    const channel = String(data.channel || "whatsapp").toLowerCase();
    try {
      const normalizedPhone = normalizePhoneNumber(data.phone, channel);
      const result = await query(
        `INSERT INTO users (phone, channel, name, email, status, kanban_status, tags, avatar_url, is_bot_enabled, company_id, slot_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
          normalizedPhone,
          channel,
          data.name || null,
          data.email || (channel === "email" ? normalizedPhone : null),
          data.status || "Lead",
          data.kanban_status || "new",
          data.tags || [],
          data.avatar_url || null,
          data.is_bot_enabled !== void 0 ? data.is_bot_enabled : true,
          data.company_id || null,
          data.slot_id || "slot-1"
        ]
      );
      logger.info("Usuario creado", { id: result.rows[0].id, phone: normalizedPhone, companyId: data.company_id });
      return result.rows[0];
    } catch (error) {
      if (error.code === "23505") {
        logger.warn("Usuario ya existe, buscando existente", { phone: data.phone, channel, slotId: data.slot_id, companyId: data.company_id });
        const existing = await this.findByPhone(
          data.phone,
          channel,
          data.slot_id || "slot-1",
          data.company_id || null
        );
        if (existing) return existing;
      }
      logger.error("Error al crear usuario", error);
      throw error;
    }
  }
  /**
   * Busca o crea un usuario (upsert)
   */
  static async findOrCreate(data) {
    const channel = String(data.channel || "whatsapp").toLowerCase();
    const normalizedPhone = normalizePhoneNumber(data.phone, channel);
    const slotId = data.slot_id || "slot-1";
    let existingRes;
    if (data.company_id) {
      existingRes = await query(
        "SELECT * FROM users WHERE phone = $1 AND channel = $2 AND slot_id = $3 AND company_id = $4 LIMIT 1",
        [normalizedPhone, channel, slotId, data.company_id]
      );
    } else {
      existingRes = await query(
        "SELECT * FROM users WHERE phone = $1 AND channel = $2 AND slot_id = $3 AND company_id IS NULL LIMIT 1",
        [normalizedPhone, channel, slotId]
      );
    }
    const existing = existingRes.rows[0];
    if (existing) {
      await this.updateLastSeen(existing.id);
      return existing;
    }
    return await this.create(data);
  }
  /**
   * Actualiza un usuario
   */
  static async update(id, data) {
    try {
      const updates = [];
      const values = [];
      let paramIndex = 1;
      if (data.name !== void 0) {
        updates.push(`name = $${paramIndex++}`);
        values.push(data.name);
      }
      if (data.email !== void 0) {
        updates.push(`email = $${paramIndex++}`);
        values.push(data.email);
      }
      if (data.status !== void 0) {
        updates.push(`status = $${paramIndex++}`);
        values.push(data.status);
      }
      if (data.kanban_status !== void 0) {
        updates.push(`kanban_status = $${paramIndex++}`);
        values.push(data.kanban_status);
      }
      if (data.tags !== void 0) {
        updates.push(`tags = $${paramIndex++}`);
        values.push(data.tags);
      }
      if (data.avatar_url !== void 0) {
        updates.push(`avatar_url = $${paramIndex++}`);
        values.push(data.avatar_url);
      }
      if (data.channel !== void 0) {
        updates.push(`channel = $${paramIndex++}`);
        values.push(data.channel);
      }
      if (data.is_bot_enabled !== void 0) {
        updates.push(`is_bot_enabled = $${paramIndex++}`);
        values.push(data.is_bot_enabled);
      }
      if (data.is_blocked !== void 0) {
        updates.push(`is_blocked = $${paramIndex++}`);
        values.push(data.is_blocked);
      }
      if (data.blocked_at !== void 0) {
        updates.push(`blocked_at = $${paramIndex++}`);
        values.push(data.blocked_at);
      }
      if (data.bot_paused_at !== void 0) {
        updates.push(`bot_paused_at = $${paramIndex++}`);
        values.push(data.bot_paused_at);
      }
      if (data.company_id !== void 0) {
        updates.push(`company_id = $${paramIndex++}`);
        values.push(data.company_id);
      }
      if (updates.length === 0) {
        return await this.findById(id);
      }
      values.push(id);
      const sql = `UPDATE users SET ${updates.join(", ")} WHERE id = $${paramIndex} RETURNING *`;
      const result = await query(sql, values);
      logger.info("Usuario actualizado", { id });
      return result.rows[0];
    } catch (error) {
      logger.error("Error al actualizar usuario", error);
      throw error;
    }
  }
  /**
   * Actualiza last_seen de un usuario
   */
  static async updateLastSeen(id) {
    try {
      await query("UPDATE users SET last_seen = NOW() WHERE id = $1", [id]);
    } catch (error) {
      logger.error("Error al actualizar last_seen", error);
    }
  }
  /**
   * Obtiene todos los usuarios de una empresa
   */
  static async findAll(slotId = "slot-1", limit = 100, offset = 0) {
    try {
      const result = await query(
        `SELECT * FROM users WHERE slot_id = $1 ORDER BY last_seen DESC LIMIT $2 OFFSET $3`,
        [slotId, limit, offset]
      );
      return result.rows;
    } catch (error) {
      logger.error("Error al obtener usuarios", error);
      throw error;
    }
  }
  /**
   * Obtiene usuarios con filtros para una empresa
   */
  static async findWithFilters(filters) {
    try {
      const conditions = [];
      const values = [];
      let paramIndex = 1;
      if (filters.status) {
        conditions.push(`status = $${paramIndex++}`);
        values.push(filters.status);
      }
      if (filters.kanban_status) {
        conditions.push(`kanban_status = $${paramIndex++}`);
        values.push(filters.kanban_status);
      }
      if (filters.channel) {
        conditions.push(`channel = $${paramIndex++}`);
        values.push(filters.channel);
      }
      if (filters.search) {
        conditions.push(`(name ILIKE $${paramIndex} OR phone ILIKE $${paramIndex})`);
        values.push(`%${filters.search}%`);
        paramIndex++;
      }
      const slotId = filters.slotId || "slot-1";
      conditions.push(`slot_id = $${paramIndex++}`);
      values.push(slotId);
      if (filters.companyId) {
        conditions.push(`(company_id = $${paramIndex++} OR company_id IS NULL)`);
        values.push(filters.companyId);
      }
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      const limit = filters.limit || 100;
      const offset = filters.offset || 0;
      values.push(limit, offset);
      const result = await query(
        `SELECT * FROM users ${whereClause} ORDER BY last_seen DESC LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
        values
      );
      return result.rows;
    } catch (error) {
      logger.error("Error al obtener usuarios con filtros", error);
      throw error;
    }
  }
  /**
   * Contactos bloqueados en un slot (opcionalmente por empresa).
   */
  static async findBlocked(filters) {
    try {
      const slotId = filters.slotId || "slot-1";
      const values = [slotId];
      let sql = `SELECT * FROM users WHERE is_blocked = true AND slot_id = $1`;
      if (filters.companyId) {
        values.push(filters.companyId);
        sql += ` AND company_id = $2`;
      }
      sql += ` ORDER BY updated_at DESC`;
      const limit = filters.limit || 200;
      values.push(limit);
      sql += ` LIMIT $${values.length}`;
      const result = await query(sql, values);
      return result.rows;
    } catch (error) {
      logger.error("Error al obtener usuarios bloqueados", error);
      throw error;
    }
  }
  /**
   * Elimina un usuario por ID
   */
  static async delete(id) {
    try {
      await query("DELETE FROM users WHERE id = $1", [id]);
      logger.info("Usuario eliminado", { id });
    } catch (error) {
      logger.error("Error al eliminar usuario", error);
      throw error;
    }
  }
}
export {
  UserModel
};
