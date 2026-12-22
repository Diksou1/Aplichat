import { query } from '../config/database.js';
import { logger } from '../utils/logger.js';
import { parseSupportedChannel } from '../utils/channels.js';
import { isChannelConnected } from '../utils/channelConnection.js';
const statsCache = new Map();
const STATS_CACHE_TTL_MS = 60_000;
/** Invalida el caché de estadísticas para un tenant/slot/canal. */
export function invalidateStatsCache(companyId, slotId, channel) {
    if (channel) {
        statsCache.delete(`${companyId}:${slotId}:${channel}`);
    }
    else {
        for (const k of statsCache.keys()) {
            if (k.startsWith(`${companyId}:${slotId}:`))
                statsCache.delete(k);
        }
    }
}
/**
 * Obtiene estadísticas del CRM para UNA red (channel) del slot/empresa actuales.
 */
export const getStats = async (req, res) => {
    try {
        const channel = parseSupportedChannel(req.query.channel);
        if (!channel) {
            res.status(400).json({ error: 'Canal inválido o faltante en stats' });
            return;
        }
        const slotId = String(req.slotId || req.headers['x-slot-id'] || 'slot-1');
        const companyId = String(req.user?.company_id || '').trim();
        if (!companyId) {
            res.status(401).json({ error: 'Empresa no identificada' });
            return;
        }
        const cacheKey = `${companyId}:${slotId}:${channel}`;
        const now = Date.now();
        const connected = await isChannelConnected(channel, companyId, slotId);
        if (!connected) {
            statsCache.delete(cacheKey);
            res.json({
                channel,
                connected: false,
                totalUsers: 0,
                activeChats: 0,
                botResolutionRate: 0,
                newLeadsToday: 0,
                totalDebtors: 0,
                totalAlerts: 0,
                interactivityData: [],
                leadData: [],
            });
            return;
        }
        const cached = statsCache.get(cacheKey);
        if (cached && cached.expiresAt > now) {
            res.set('X-Cache', 'HIT');
            res.json(cached.data);
            return;
        }
        const userScope = `u.company_id = $1 AND u.slot_id = $2 AND u.channel = $3`;
        const params = [companyId, slotId, channel];
        const [totalUsersResult, activeChatsResult, botMessagesResult, totalMessagesResult, newLeadsResult, debtorsResult, alertsResult, weekInteractionsResult, weekLeadsResult,] = await Promise.all([
            query(`SELECT COUNT(*)::int AS count FROM users u WHERE ${userScope}`, params),
            query(`SELECT COUNT(DISTINCT m.user_id)::int AS count
         FROM messages m
         INNER JOIN users u ON u.id = m.user_id
         WHERE ${userScope}
           AND COALESCE(m.slot_id, u.slot_id) = $2
           AND m.timestamp > NOW() - INTERVAL '24 hours'`, params),
            query(`SELECT COUNT(*)::int AS count
         FROM messages m
         INNER JOIN users u ON u.id = m.user_id
         WHERE ${userScope}
           AND COALESCE(m.slot_id, u.slot_id) = $2
           AND m.sender = 'bot'`, params),
            query(`SELECT COUNT(*)::int AS count
         FROM messages m
         INNER JOIN users u ON u.id = m.user_id
         WHERE ${userScope}
           AND COALESCE(m.slot_id, u.slot_id) = $2`, params),
            query(`SELECT COUNT(*)::int AS count
         FROM users u
         WHERE ${userScope}
           AND u.status = 'Lead'
           AND u.created_at::date = CURRENT_DATE`, params),
            query(`SELECT COUNT(*)::int AS count
         FROM users u
         WHERE ${userScope}
           AND u.kanban_status IN ('debtor', 'moroso', 'pending_payment')`, params),
            query(`SELECT COUNT(*)::int AS count
         FROM users u
         WHERE ${userScope}
           AND u.kanban_status IN ('urgent', 'critical', 'moderate')`, params),
            query(`SELECT d.day::date AS day, COUNT(m.id)::int AS interactions
         FROM generate_series(
           (CURRENT_DATE - INTERVAL '6 days')::timestamp,
           CURRENT_DATE::timestamp,
           INTERVAL '1 day'
         ) AS d(day)
         LEFT JOIN users u
           ON u.company_id = $1 AND u.slot_id = $2 AND u.channel = $3
         LEFT JOIN messages m
           ON m.user_id = u.id
          AND COALESCE(m.slot_id, u.slot_id) = $2
          AND m.timestamp::date = d.day::date
         GROUP BY d.day
         ORDER BY d.day ASC`, params),
            query(`SELECT d.day::date AS day, COUNT(u.id)::int AS leads
         FROM generate_series(
           (CURRENT_DATE - INTERVAL '6 days')::timestamp,
           CURRENT_DATE::timestamp,
           INTERVAL '1 day'
         ) AS d(day)
         LEFT JOIN users u
           ON u.company_id = $1
          AND u.slot_id = $2
          AND u.channel = $3
          AND u.status = 'Lead'
          AND u.created_at::date = d.day::date
         GROUP BY d.day
         ORDER BY d.day ASC`, params),
        ]);
        const totalUsers = Number(totalUsersResult.rows[0]?.count || 0);
        const activeChats = Number(activeChatsResult.rows[0]?.count || 0);
        const botMessages = Number(botMessagesResult.rows[0]?.count || 0);
        const totalMessages = Number(totalMessagesResult.rows[0]?.count || 0);
        const botResolutionRate = totalMessages > 0 ? Math.round((botMessages / totalMessages) * 100) : 0;
        const newLeadsToday = Number(newLeadsResult.rows[0]?.count || 0);
        const totalDebtors = Number(debtorsResult.rows[0]?.count || 0);
        const totalAlerts = Number(alertsResult.rows[0]?.count || 0);
        const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        const leadsByDay = new Map((weekLeadsResult.rows || []).map((r) => [
            String(r.day).slice(0, 10),
            Number(r.leads || 0),
        ]));
        const interactivityData = (weekInteractionsResult.rows || []).map((r) => {
            const dayStr = String(r.day).slice(0, 10);
            const d = new Date(`${dayStr}T12:00:00`);
            return {
                name: dayNames[d.getDay()] || dayStr,
                interactions: Number(r.interactions || 0),
                leads: leadsByDay.get(dayStr) || 0,
            };
        });
        const responseData = {
            channel,
            connected: true,
            totalUsers,
            activeChats,
            botResolutionRate,
            newLeadsToday,
            totalDebtors,
            totalAlerts,
            interactivityData,
            leadData: interactivityData.map((d) => ({ name: d.name, leads: d.leads })),
        };
        statsCache.set(cacheKey, { data: responseData, expiresAt: now + STATS_CACHE_TTL_MS });
        res.set('X-Cache', 'MISS');
        res.json(responseData);
    }
    catch (error) {
        logger.error('Error al obtener estadísticas', error);
        res.status(500).json({ error: 'Error al obtener estadísticas' });
    }
};
//# sourceMappingURL=statsController.js.map