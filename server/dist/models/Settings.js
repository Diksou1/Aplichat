/**
 * Modelo de Configuración - Operaciones con la tabla settings
 */
import { query } from '../config/database.js';
import { logger } from '../utils/logger.js';
export class SettingsModel {
    /**
     * Obtiene el valor de una configuración
     */
    static async get(key, companyId, slotId = 'slot-1') {
        try {
            if (companyId) {
                // Búsqueda específica por empresa
                const result = await query('SELECT value FROM settings WHERE key = $1 AND company_id = $2 AND slot_id = $3 LIMIT 1', [key, companyId, slotId]);
                if (result.rows.length > 0)
                    return result.rows[0].value;
                return null;
            }
            else {
                // Configuraciones globales (company_id IS NULL)
                const result = await query('SELECT value FROM settings WHERE key = $1 AND company_id IS NULL AND slot_id = $2 LIMIT 1', [key, slotId]);
                if (result.rows.length > 0)
                    return result.rows[0].value;
                // Fallback a variables de entorno solo para uso global del sistema
                return process.env[key.toUpperCase()] || null;
            }
        }
        catch (error) {
            logger.error('Error al obtener configuración', { key, error });
            return null;
        }
    }
    /**
     * Establece el valor de una configuración
     */
    static async set(key, value, description, companyId, slotId = 'slot-1') {
        try {
            const finalCompanyId = companyId || null;
            // Usamos una consulta que maneje el conflicto manualmente si company_id es NULL, 
            // ya que el índice único estándar no trata NULL como duplicado.
            let result;
            if (finalCompanyId) {
                result = await query(`INSERT INTO settings (key, value, description, company_id, slot_id)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (company_id, slot_id, key) 
           DO UPDATE SET value = $2, description = COALESCE($3, settings.description), updated_at = NOW()
           RETURNING *`, [key, value, description || null, finalCompanyId, slotId]);
            }
            else {
                // Para settings globales, verificamos si existe antes de insertar
                const existing = await query('SELECT id FROM settings WHERE key = $1 AND company_id IS NULL AND slot_id = $2', [key, slotId]);
                if (existing.rows.length > 0) {
                    result = await query('UPDATE settings SET value = $1, description = COALESCE($2, description), updated_at = NOW() WHERE id = $3 RETURNING *', [value, description || null, existing.rows[0].id]);
                }
                else {
                    result = await query('INSERT INTO settings (key, value, description, company_id, slot_id) VALUES ($1, $2, $3, NULL, $4) RETURNING *', [key, value, description || null, slotId]);
                }
            }
            logger.info('Configuración actualizada', { key, companyId: finalCompanyId, slotId });
            return result.rows[0];
        }
        catch (error) {
            logger.error('Error al establecer configuración', { key, error });
            throw error;
        }
    }
    /**
     * Elimina una configuración de la empresa/slot (o global si no hay companyId).
     */
    static async delete(key, companyId, slotId = 'slot-1') {
        try {
            const result = companyId
                ? await query('DELETE FROM settings WHERE key = $1 AND company_id = $2 AND slot_id = $3', [
                    key,
                    companyId,
                    slotId,
                ])
                : await query('DELETE FROM settings WHERE key = $1 AND company_id IS NULL AND slot_id = $2', [
                    key,
                    slotId,
                ]);
            const deleted = (result.rowCount ?? 0) > 0;
            if (deleted)
                logger.info('Configuración eliminada', { key, companyId, slotId });
            return deleted;
        }
        catch (error) {
            logger.error('Error al eliminar configuración', { key, error });
            throw error;
        }
    }
    /**
     * Obtiene todas las configuraciones
     */
    static async getAll() {
        try {
            const result = await query('SELECT key, value FROM settings');
            const settings = {};
            result.rows.forEach((row) => { settings[row.key] = row.value; });
            return settings;
        }
        catch (error) {
            logger.error('Error al obtener todas las configuraciones', error);
            return {};
        }
    }
    /**
     * Obtiene mensaje de bienvenida
     */
    static async getWelcomeMessage(companyId, slotId = 'slot-1') {
        const message = await this.get('welcome_message', companyId, slotId);
        return message || '¡Hola! Bienvenido a nuestro servicio. ¿En qué puedo ayudarte?';
    }
    /**
     * Obtiene mensaje de ausencia
     */
    static async getAwayMessage(companyId, slotId = 'slot-1') {
        const message = await this.get('away_message', companyId, slotId);
        return message || 'Gracias por contactarnos. Estamos fuera de horario. Te responderemos pronto.';
    }
    /**
     * Obtiene horario de negocio
     */
    static async getBusinessHours(companyId, slotId = 'slot-1') {
        const start = await this.get('business_hours_start', companyId, slotId) || '09:00';
        const end = await this.get('business_hours_end', companyId, slotId) || '18:00';
        const daysStr = await this.get('business_days', companyId, slotId) || '1,2,3,4,5';
        const timezone = await this.get('business_timezone', companyId, slotId) || 'America/Lima';
        const days = daysStr.split(',').map((d) => parseInt(d.trim(), 10));
        return { start, end, days, timezone };
    }
    /**
     * Verifica si el bot está habilitado para una empresa específica
     */
    static async isBotEnabled(companyId) {
        const enabled = await this.get('bot_enabled', companyId);
        return enabled === 'true';
    }
    /** Método de pago listo: existe al menos un Met-pagoN en el ERP (Bolsa de Cobros). */
    static async isPaymentMethodReady(companyId, slotId = 'slot-1') {
        try {
            const { hasErpMetPago } = await import('../services/erpMetPagoService.js');
            return await hasErpMetPago(companyId, slotId);
        }
        catch {
            const v = await this.get('payment_method_ready', companyId, slotId);
            return v === 'true' || v === '1';
        }
    }
    static async setPaymentMethodReady(ready, companyId, slotId = 'slot-1') {
        await this.set('payment_method_ready', ready ? 'true' : 'false', ready ? 'Método de pago / bolsa de cobros configurado' : 'Método de pago pendiente', companyId, slotId);
    }
}
//# sourceMappingURL=Settings.js.map