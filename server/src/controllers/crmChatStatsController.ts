/**
 * Estadísticas de chats para Apli Gestión (marketing / canales).
 */
import { Request, Response } from 'express';
import { query } from '../config/database.js';
import { logger } from '../utils/logger.js';
import { ChannelModel } from '../models/Channel.js';
import { SettingsModel } from '../models/Settings.js';

type Trend = 'up' | 'down' | 'flat';

type MetricCard = {
  formatted: string;
  change: string;
  trend: Trend;
};

const CHANNEL_META: Record<string, { label: string; color: string; chartKey: string }> = {
  whatsapp: { label: 'WhatsApp', color: '#25D366', chartKey: 'whatsapp' },
  instagram: { label: 'Instagram', color: '#E4405F', chartKey: 'instagram' },
  messenger: { label: 'Messenger', color: '#0084FF', chartKey: 'messenger' },
  telegram: { label: 'Telegram', color: '#0088cc', chartKey: 'telegram' },
  email: { label: 'Gmail', color: '#EA4335', chartKey: 'gmail' },
  sms: { label: 'SMS', color: '#6366f1', chartKey: 'sms' },
};

const CHART_CHANNELS = ['whatsapp', 'instagram', 'messenger', 'telegram'] as const;

function parseDateParam(raw: unknown, fallback: Date): Date {
  const s = String(raw || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return fallback;
  const d = new Date(`${s}T12:00:00`);
  return Number.isNaN(d.getTime()) ? fallback : d;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortDate(iso: string): string {
  const [, mm, dd] = iso.split('-');
  return `${dd}/${mm}`;
}

function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('es-PE');
}

function formatMinutes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n < 1) return `${Math.round(n * 60)} seg`;
  return `${Math.round(n)} min`;
}

function buildMetric(
  current: number,
  previous: number,
  formatter: (n: number) => string,
  lowerIsBetter = false
): MetricCard {
  const formatted = formatter(current);
  if (previous === 0 && current === 0) {
    return { formatted, change: '—', trend: 'flat' };
  }
  if (previous === 0) {
    return { formatted, change: '+100% vs periodo anterior', trend: 'up' };
  }

  const pct = ((current - previous) / previous) * 100;
  if (Math.abs(pct) < 1) {
    return { formatted, change: 'Sin cambio vs periodo anterior', trend: 'flat' };
  }

  const sign = pct > 0 ? '+' : '';
  const change = `${sign}${Math.round(pct)}% vs periodo anterior`;
  let trend: Trend = 'flat';
  if (lowerIsBetter) trend = pct <= 0 ? 'up' : 'down';
  else trend = pct >= 0 ? 'up' : 'down';

  return { formatted, change, trend };
}

async function resolveCompanyIds(req: Request): Promise<{ companyIds: string[]; slotId: string } | null> {
  const slotId = (req as any).slotId || 'slot-1';
  const jwtCompanyId = (req as any).user?.company_id;
  const erpHeader = String(req.headers['x-erp-company-id'] || '').trim();

  if (erpHeader) {
    const res = await query(
      `SELECT id::text AS id
       FROM companies
       WHERE COALESCE(iconos_company_id::text, '') = $1 OR id::text = $1`,
      [erpHeader]
    );
    const ids = res.rows.map((r) => r.id).filter(Boolean);
    if (ids.length) return { companyIds: ids, slotId };
  }

  if (jwtCompanyId) return { companyIds: [String(jwtCompanyId)], slotId };
  return null;
}

function messageScopeSql(companyIds: string[], slotId: string, fromIdx: number): { sql: string; params: unknown[] } {
  return {
    sql: `m.company_id::text = ANY($${fromIdx}::text[]) AND m.slot_id = $${fromIdx + 1}`,
    params: [companyIds, slotId],
  };
}

async function countMessagesReceived(
  companyIds: string[],
  slotId: string,
  from: string,
  to: string
): Promise<number> {
  const scope = messageScopeSql(companyIds, slotId, 1);
  const res = await query(
    `SELECT COUNT(*)::int AS count
     FROM messages m
     WHERE ${scope.sql}
       AND m.sender = 'user'
       AND (m.timestamp AT TIME ZONE 'America/Lima')::date >= $3::date
       AND (m.timestamp AT TIME ZONE 'America/Lima')::date <= $4::date`,
    [...scope.params, from, to]
  );
  return Number(res.rows[0]?.count) || 0;
}

async function countDailyActiveUsers(
  companyIds: string[],
  slotId: string,
  from: string,
  to: string
): Promise<number> {
  const scope = messageScopeSql(companyIds, slotId, 1);
  const res = await query(
    `SELECT COUNT(DISTINCT m.user_id)::int AS count
     FROM messages m
     WHERE ${scope.sql}
       AND (m.timestamp AT TIME ZONE 'America/Lima')::date >= $3::date
       AND (m.timestamp AT TIME ZONE 'America/Lima')::date <= $4::date`,
    [...scope.params, from, to]
  );
  return Number(res.rows[0]?.count) || 0;
}

async function avgResponseMinutes(
  companyIds: string[],
  slotId: string,
  from: string,
  to: string
): Promise<number> {
  const scope = messageScopeSql(companyIds, slotId, 1);
  const res = await query(
    `WITH scoped AS (
       SELECT m.user_id, m.sender, m.timestamp
       FROM messages m
       WHERE ${scope.sql}
         AND (m.timestamp AT TIME ZONE 'America/Lima')::date >= $3::date
         AND (m.timestamp AT TIME ZONE 'America/Lima')::date <= $4::date
     ),
     pairs AS (
       SELECT
         s.timestamp AS user_ts,
         LEAD(s.timestamp) OVER (PARTITION BY s.user_id ORDER BY s.timestamp) AS reply_ts,
         LEAD(s.sender) OVER (PARTITION BY s.user_id ORDER BY s.timestamp) AS reply_sender
       FROM scoped s
       WHERE s.sender = 'user'
     )
     SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (reply_ts - user_ts)) / 60.0), 0) AS avg_min
     FROM pairs
     WHERE reply_sender IN ('bot', 'human')
       AND reply_ts IS NOT NULL
       AND reply_ts > user_ts`,
    [...scope.params, from, to]
  );
  return Number(res.rows[0]?.avg_min) || 0;
}

async function resolutionRatePercent(
  companyIds: string[],
  slotId: string,
  from: string,
  to: string
): Promise<number> {
  const scope = messageScopeSql(companyIds, slotId, 1);
  const res = await query(
    `SELECT
       COUNT(*) FILTER (WHERE m.sender = 'bot')::int AS bot_count,
       COUNT(*)::int AS total_count
     FROM messages m
     WHERE ${scope.sql}
       AND (m.timestamp AT TIME ZONE 'America/Lima')::date >= $3::date
       AND (m.timestamp AT TIME ZONE 'America/Lima')::date <= $4::date`,
    [...scope.params, from, to]
  );
  const bot = Number(res.rows[0]?.bot_count) || 0;
  const total = Number(res.rows[0]?.total_count) || 0;
  return total > 0 ? (bot / total) * 100 : 0;
}

async function volumeByDay(
  companyIds: string[],
  slotId: string,
  from: string,
  to: string
): Promise<Array<Record<string, string | number>>> {
  const scope = messageScopeSql(companyIds, slotId, 1);
  const res = await query(
    `SELECT
       (m.timestamp AT TIME ZONE 'America/Lima')::date AS day,
       LOWER(COALESCE(u.channel, 'whatsapp')) AS channel,
       COUNT(*)::int AS count
     FROM messages m
     INNER JOIN users u ON u.id = m.user_id
     WHERE ${scope.sql}
       AND (m.timestamp AT TIME ZONE 'America/Lima')::date >= $3::date
       AND (m.timestamp AT TIME ZONE 'America/Lima')::date <= $4::date
     GROUP BY day, channel
     ORDER BY day ASC`,
    [...scope.params, from, to]
  );

  const byDay = new Map<string, Record<string, string | number>>();
  for (const row of res.rows) {
    const day = String(row.day).slice(0, 10);
    if (!byDay.has(day)) {
      const item: Record<string, string | number> = { fecha: formatShortDate(day) };
      for (const ch of CHART_CHANNELS) item[CHANNEL_META[ch].chartKey] = 0;
      byDay.set(day, item);
    }
    const item = byDay.get(day)!;
    const ch = String(row.channel || '').toLowerCase();
    const meta = CHANNEL_META[ch];
    if (meta && CHART_CHANNELS.includes(ch as (typeof CHART_CHANNELS)[number])) {
      item[meta.chartKey] = Number(row.count) || 0;
    }
  }

  return Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v);
}

async function channelDistribution(
  companyIds: string[],
  slotId: string,
  from: string,
  to: string
): Promise<Array<{ name: string; value: number; color: string }>> {
  const scope = messageScopeSql(companyIds, slotId, 1);
  const res = await query(
    `SELECT LOWER(COALESCE(u.channel, 'whatsapp')) AS channel, COUNT(*)::int AS count
     FROM messages m
     INNER JOIN users u ON u.id = m.user_id
     WHERE ${scope.sql}
       AND (m.timestamp AT TIME ZONE 'America/Lima')::date >= $3::date
       AND (m.timestamp AT TIME ZONE 'America/Lima')::date <= $4::date
     GROUP BY channel
     ORDER BY count DESC`,
    [...scope.params, from, to]
  );

  return res.rows.map((row) => {
    const ch = String(row.channel || 'whatsapp').toLowerCase();
    const meta = CHANNEL_META[ch] || { label: ch, color: '#6b7280' };
    return {
      name: meta.label,
      value: Number(row.count) || 0,
      color: meta.color,
    };
  });
}

async function responseTimeByHour(
  companyIds: string[],
  slotId: string,
  from: string,
  to: string
): Promise<Array<{ hora: string; tiempo: number }>> {
  const scope = messageScopeSql(companyIds, slotId, 1);
  const res = await query(
    `WITH scoped AS (
       SELECT m.user_id, m.sender, m.timestamp
       FROM messages m
       WHERE ${scope.sql}
         AND (m.timestamp AT TIME ZONE 'America/Lima')::date >= $3::date
         AND (m.timestamp AT TIME ZONE 'America/Lima')::date <= $4::date
     ),
     pairs AS (
       SELECT
         s.timestamp AS user_ts,
         LEAD(s.timestamp) OVER (PARTITION BY s.user_id ORDER BY s.timestamp) AS reply_ts,
         LEAD(s.sender) OVER (PARTITION BY s.user_id ORDER BY s.timestamp) AS reply_sender
       FROM scoped s
       WHERE s.sender = 'user'
     ),
     valid AS (
       SELECT EXTRACT(HOUR FROM (user_ts AT TIME ZONE 'America/Lima'))::int AS hour,
              EXTRACT(EPOCH FROM (reply_ts - user_ts)) / 60.0 AS minutes
       FROM pairs
       WHERE reply_sender IN ('bot', 'human')
         AND reply_ts IS NOT NULL
         AND reply_ts > user_ts
     )
     SELECT hour, ROUND(AVG(minutes)::numeric, 1) AS avg_min
     FROM valid
     GROUP BY hour
     ORDER BY hour`,
    [...scope.params, from, to]
  );

  const map = new Map<number, number>();
  for (const row of res.rows) map.set(Number(row.hour), Number(row.avg_min) || 0);

  return Array.from({ length: 24 }, (_, hour) => ({
    hora: `${String(hour).padStart(2, '0')}:00`,
    tiempo: Math.round((map.get(hour) || 0) * 10) / 10,
  })).filter((x) => x.tiempo > 0);
}

async function messagesByChannel(
  companyIds: string[],
  slotId: string,
  from: string,
  to: string
): Promise<Map<string, number>> {
  const scope = messageScopeSql(companyIds, slotId, 1);
  const res = await query(
    `SELECT LOWER(COALESCE(u.channel, 'whatsapp')) AS channel, COUNT(*)::int AS count
     FROM messages m
     INNER JOIN users u ON u.id = m.user_id
     WHERE ${scope.sql}
       AND (m.timestamp AT TIME ZONE 'America/Lima')::date >= $3::date
       AND (m.timestamp AT TIME ZONE 'America/Lima')::date <= $4::date
     GROUP BY channel`,
    [...scope.params, from, to]
  );
  const map = new Map<string, number>();
  for (const row of res.rows) map.set(String(row.channel), Number(row.count) || 0);
  return map;
}

async function channelStatuses(
  companyIds: string[],
  slotId: string
): Promise<Record<string, boolean>> {
  const companyId = companyIds[0];
  const [
    gmailRefresh,
    instagramToken,
    messengerToken,
    tgToken,
    tgWebhook,
    twilioSid,
    twilioToken,
    twilioPhone,
    channels,
  ] = await Promise.all([
    SettingsModel.get('gmail_refresh_token', companyId, slotId),
    SettingsModel.get('instagram_user_access_token', companyId, slotId),
    SettingsModel.get('messenger_user_access_token', companyId, slotId),
    SettingsModel.get('telegram_bot_token', companyId, slotId),
    SettingsModel.get('telegram_webhook_url', companyId, slotId),
    SettingsModel.get('twilio_account_sid', companyId, slotId),
    SettingsModel.get('twilio_auth_token', companyId, slotId),
    SettingsModel.get('twilio_phone_number', companyId, slotId),
    ChannelModel.findAll(companyId, slotId),
  ]);

  const whatsappChannel = channels.find((c) => c.type === 'whatsapp');
  const whatsappConnected = Boolean(
    whatsappChannel?.status === 'active' &&
      whatsappChannel.external_id &&
      whatsappChannel.access_token
  );

  return {
    whatsapp: whatsappConnected,
    instagram: Boolean(instagramToken?.trim()),
    messenger: Boolean(messengerToken?.trim()),
    telegram: Boolean(tgToken?.trim() && tgWebhook?.trim()),
    email: Boolean(gmailRefresh?.trim()),
    sms: Boolean(twilioSid?.trim() && twilioToken?.trim() && twilioPhone?.trim()),
  };
}

export const getCrmChatStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const scope = await resolveCompanyIds(req);
    if (!scope) {
      res.status(400).json({ error: 'Empresa no identificada' });
      return;
    }

    const today = new Date();
    const defaultFrom = new Date(today.getFullYear(), today.getMonth(), 1);
    const fromDate = parseDateParam(req.query.from, defaultFrom);
    const toDate = parseDateParam(req.query.to, today);
    const from = toIsoDate(fromDate);
    const to = toIsoDate(toDate);

    const periodDays =
      Math.max(1, Math.round((toDate.getTime() - fromDate.getTime()) / 86400000) + 1);
    const prevToDate = new Date(fromDate);
    prevToDate.setDate(prevToDate.getDate() - 1);
    const prevFromDate = new Date(prevToDate);
    prevFromDate.setDate(prevFromDate.getDate() - (periodDays - 1));
    const prevFrom = toIsoDate(prevFromDate);
    const prevTo = toIsoDate(prevToDate);

    const { companyIds, slotId } = scope;

    const [
      messagesReceived,
      prevMessagesReceived,
      dailyActiveUsers,
      prevDailyActiveUsers,
      avgResponse,
      prevAvgResponse,
      resolutionRate,
      prevResolutionRate,
      volume,
      distribution,
      responseHours,
      msgByChannel,
      statuses,
    ] = await Promise.all([
      countMessagesReceived(companyIds, slotId, from, to),
      countMessagesReceived(companyIds, slotId, prevFrom, prevTo),
      countDailyActiveUsers(companyIds, slotId, from, to),
      countDailyActiveUsers(companyIds, slotId, prevFrom, prevTo),
      avgResponseMinutes(companyIds, slotId, from, to),
      avgResponseMinutes(companyIds, slotId, prevFrom, prevTo),
      resolutionRatePercent(companyIds, slotId, from, to),
      resolutionRatePercent(companyIds, slotId, prevFrom, prevTo),
      volumeByDay(companyIds, slotId, from, to),
      channelDistribution(companyIds, slotId, from, to),
      responseTimeByHour(companyIds, slotId, from, to),
      messagesByChannel(companyIds, slotId, from, to),
      channelStatuses(companyIds, slotId),
    ]);

    const channelCards = Object.entries(CHANNEL_META).map(([key, meta]) => ({
      name: meta.label,
      status: statuses[key] ? 'Conectado' : 'Desconectado',
      messagesLabel: formatNumber(msgByChannel.get(key) || 0),
    }));

    res.json({
      summary: {
        messagesReceived: buildMetric(messagesReceived, prevMessagesReceived, formatNumber),
        dailyActiveUsers: buildMetric(dailyActiveUsers, prevDailyActiveUsers, formatNumber),
        avgResponseMinutes: buildMetric(avgResponse, prevAvgResponse, formatMinutes, true),
        resolutionRate: buildMetric(resolutionRate, prevResolutionRate, (n) => `${Math.round(n)}%`),
      },
      volumeByDay: volume,
      channelDistribution: distribution,
      responseTimeByHour: responseHours,
      channels: channelCards,
      updatedAt: new Date().toISOString(),
      period: { from, to },
    });
  } catch (error) {
    logger.error('Error al obtener estadísticas CRM de chats', error);
    res.status(500).json({ error: 'Error al cargar estadísticas del CRM' });
  }
};
