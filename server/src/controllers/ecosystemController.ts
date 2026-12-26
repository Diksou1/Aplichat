/**
 * Estatus de Ecosistema: planes, consumo real, slots activos y cuentas extra por consumo.
 * Todos los datos se filtran estrictamente por company_id del usuario autenticado.
 * Nunca se exponen tokens, secrets ni credenciales.
 */
import { Request, Response } from 'express';
import { query } from '../config/database.js';
import { logger } from '../utils/logger.js';
import {
  INCLUDED_ACCOUNTS_PER_CHANNEL,
  MAX_SLOTS_PER_COMPANY,
  META_WHATSAPP_RATES_PE_USD,
  NEON_LAUNCH_RATES_USD,
  SMS_TWILIO_EST_USD_PER_MSG,
  estimateNeonLaunchCostUsd,
  estimateWhatsAppMetaCostUsd,
} from '../utils/ecosystemPricing.js';
import { isPayPerUseAccepted, setPayPerUseAccepted, slotIndex } from '../utils/ecosystemLimits.js';

const CHANNEL_DEFS = [
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    color: '#25D366',
    iconFile: 'whatsapp.png',
    pricingModel: 'Meta Cloud API (Perú +51)',
  },
  {
    key: 'instagram',
    label: 'Instagram',
    color: '#E4405F',
    iconFile: 'instagram.png',
    pricingModel: 'Meta Graph API (sin costo por mensaje)',
  },
  {
    key: 'messenger',
    label: 'Messenger',
    color: '#0084FF',
    iconFile: 'messenger.png',
    pricingModel: 'Meta Graph API (sin costo por mensaje)',
  },
  {
    key: 'telegram',
    label: 'Telegram',
    color: '#26A5E4',
    iconFile: 'telegram.png',
    pricingModel: 'Bot API gratuita',
  },
  {
    key: 'tiktok',
    label: 'TikTok',
    color: '#FE2C55',
    iconFile: 'tiktok.png',
    pricingModel: 'Login Kit / API oficial',
  },
  {
    key: 'sms',
    label: 'SMS',
    color: '#F22F46',
    iconFile: 'sms.png',
    pricingModel: 'Twilio (~USD 0.045/SMS est.)',
  },
  {
    key: 'email',
    label: 'Email (Gmail)',
    color: '#EA4335',
    iconFile: 'email.png',
    pricingModel: 'Gmail OAuth API gratuita',
  },
] as const;

type ChannelKey = (typeof CHANNEL_DEFS)[number]['key'];

const SETTINGS_KEYS: Record<Exclude<ChannelKey, 'whatsapp'>, string[]> = {
  instagram: ['instagram_user_access_token'],
  messenger: ['messenger_user_access_token'],
  telegram: ['telegram_bot_token', 'telegram_webhook_url'],
  tiktok: ['tiktok_access_token', 'tiktok_refresh_token', 'tiktok_token_expires_at', 'tiktok_open_id'],
  sms: ['twilio_account_sid', 'twilio_auth_token', 'twilio_phone_number'],
  email: ['gmail_refresh_token'],
};

function round(n: number, digits: number = 4): number {
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
}

function monthFilter(alias: string): string {
  return `(${alias}.timestamp AT TIME ZONE 'America/Lima') >= date_trunc('month', (now() AT TIME ZONE 'America/Lima'))
      AND (${alias}.timestamp AT TIME ZONE 'America/Lima') <  date_trunc('month', (now() AT TIME ZONE 'America/Lima')) + interval '1 month'`;
}

/** POST /api/ecosystem/pay-per-use/accept — habilita cuentas extra por consumo real. */
export const acceptEcosystemPayPerUse = async (req: Request, res: Response): Promise<void> => {
  try {
    const companyId = String((req as any).user?.company_id || '').trim();
    if (!companyId) {
      res.status(401).json({ error: 'Empresa no identificada' });
      return;
    }
    const accepted = req.body?.accepted !== false;
    const state = await setPayPerUseAccepted(companyId, accepted);
    res.json({
      success: true,
      payPerUseEnabled: state.enabled,
      payPerUseAcceptedAt: state.acceptedAt,
      message: state.enabled
        ? 'Modo por consumo activado: puedes vincular cuentas adicionales; el costo real de Meta se muestra en Estatus de Ecosistema.'
        : 'Modo por consumo desactivado.',
    });
  } catch (error: any) {
    logger.error('Error al activar consumo por cuenta extra', error);
    res.status(500).json({ error: 'Error al actualizar el modo por consumo' });
  }
};

/** GET /api/ecosystem/status — estado completo del ecosistema por empresa. */
export const getEcosystemStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const companyId = String((req as any).user?.company_id || '').trim();
    if (!companyId) {
      res.status(401).json({ error: 'Empresa no identificada' });
      return;
    }

    const [companyRes, waChannelsRes, settingsRes, usageRes, byChannelRes, payPerUse] = await Promise.all([
      query('SELECT * FROM companies WHERE id = $1 LIMIT 1', [companyId]),
      query(
        `SELECT slot_id, external_id, status, access_token, name, settings
         FROM channels
         WHERE company_id = $1 AND type = 'whatsapp'`,
        [companyId]
      ),
      query(
        `SELECT slot_id, key, value
         FROM settings
         WHERE company_id = $1
           AND key = ANY($2::text[])`,
        [companyId, Object.values(SETTINGS_KEYS).flat()]
      ),
      query(
        `SELECT
           COALESCE(SUM(m.file_size) FILTER (
             WHERE COALESCE(m.is_deleted, false) = false AND COALESCE(m.file_size, 0) > 0
           ), 0)::bigint AS storage_bytes,
           COUNT(*) FILTER (
             WHERE COALESCE(m.is_deleted, false) = false
               AND m.sender IN ('bot', 'human')
               AND ${monthFilter('m')}
           )::int AS messages_sent_month,
           COUNT(*) FILTER (
             WHERE COALESCE(m.is_deleted, false) = false
               AND m.sender = 'user'
               AND ${monthFilter('m')}
           )::int AS messages_received_month
         FROM messages m
         WHERE m.company_id = $1`,
        [companyId]
      ),
      query(
        `SELECT COALESCE(u.channel, 'whatsapp') AS channel,
                COALESCE(m.slot_id, 'slot-1') AS slot_id,
                COUNT(*) FILTER (
                  WHERE COALESCE(m.is_deleted, false) = false
                    AND m.sender IN ('bot', 'human')
                    AND ${monthFilter('m')}
                )::int AS sent_month,
                COUNT(*) FILTER (
                  WHERE COALESCE(m.is_deleted, false) = false
                    AND m.sender = 'user'
                    AND ${monthFilter('m')}
                )::int AS received_month,
                COUNT(*) FILTER (WHERE COALESCE(m.is_deleted, false) = false)::int AS total_messages,
                COALESCE(SUM(m.file_size) FILTER (
                  WHERE COALESCE(m.is_deleted, false) = false AND COALESCE(m.file_size, 0) > 0
                ), 0)::bigint AS storage_bytes,
                COUNT(DISTINCT m.user_id)::int AS contacts_count
         FROM messages m
         LEFT JOIN users u ON u.id = m.user_id
         WHERE m.company_id = $1
         GROUP BY COALESCE(u.channel, 'whatsapp'), COALESCE(m.slot_id, 'slot-1')`,
        [companyId]
      ).catch(() => ({ rows: [] as any[] })),
      isPayPerUseAccepted(companyId),
    ]);

    const company = companyRes.rows[0] || {};
    const storageBytes = Number(usageRes.rows[0]?.storage_bytes || 0);
    const messagesSentMonth = Number(usageRes.rows[0]?.messages_sent_month || 0);
    const messagesReceivedMonth = Number(usageRes.rows[0]?.messages_received_month || 0);
    const storageUsedMb = round(storageBytes / (1024 * 1024), 1);

    let userCount = Number(company.user_count || 0);
    if (!userCount) {
      const usersRes = await query(
        'SELECT COUNT(*)::int AS c FROM system_users WHERE company_id = $1',
        [companyId]
      ).catch(() => ({ rows: [{ c: 1 }] }));
      userCount = Number(usersRes.rows[0]?.c || 1);
    }

    // Índice de consumo por (canal, slot)
    const metricKey = (channel: string, slotId: string) => `${channel}|${slotId}`;
    const metrics = new Map<string, {
      sentMonth: number;
      receivedMonth: number;
      storageBytes: number;
      contactsCount: number;
    }>();
    for (const row of byChannelRes.rows) {
      const key = metricKey(String(row.channel || 'whatsapp'), String(row.slot_id || 'slot-1'));
      metrics.set(key, {
        sentMonth: Number(row.sent_month || 0),
        receivedMonth: Number(row.received_month || 0),
        storageBytes: Number(row.storage_bytes || 0),
        contactsCount: Number(row.contacts_count || 0),
      });
    }
    const emptyMetric = { sentMonth: 0, receivedMonth: 0, storageBytes: 0, contactsCount: 0 };

    // Estado de conexiones real por (slot, canal), sin secretos
    const now = Date.now();
    const connected = new Map<string, { label: string; externalId: string }>();
    const waBySlot = new Map<string, any>();
    for (const row of waChannelsRes.rows) {
      const slotId = String(row.slot_id || 'slot-1');
      waBySlot.set(slotId, row);
      const ok = Boolean(
        row.status === 'active' &&
          row.external_id &&
          row.external_id !== 'pending_id' &&
          row.access_token
      );
      if (ok) {
        const settings = row.settings || {};
        const label =
          row.name ||
          settings.phoneNumber ||
          settings.verified_name ||
          'WhatsApp Business';
        connected.set(metricKey('whatsapp', slotId), {
          label: String(label),
          externalId: String(row.external_id || ''),
        });
      }
    }

    const slotState = new Map<string, Record<string, boolean>>();
    const externalByKey = new Map<string, string>();
    const ensureSlot = (slotId: string) => {
      if (!slotState.has(slotId)) slotState.set(slotId, {});
      return slotState.get(slotId)!;
    };
    for (const row of waChannelsRes.rows) {
      const slotId = String(row.slot_id || 'slot-1');
      const state = ensureSlot(slotId);
      state.whatsapp = Boolean(
        row.status === 'active' &&
          row.external_id &&
          row.external_id !== 'pending_id' &&
          row.access_token
      );
    }

    for (const row of settingsRes.rows) {
      const slotId = String(row.slot_id || 'slot-1');
      const state = ensureSlot(slotId);
      const key = String(row.key);
      const val = String(row.value || '').trim();
      if (!val) continue;

      if (key === 'instagram_user_access_token') {
        state.instagram = true;
      } else if (key === 'messenger_user_access_token') {
        state.messenger = true;
      } else if (key === 'telegram_bot_token') {
        state.telegram_token = true;
      } else if (key === 'telegram_webhook_url') {
        state.telegram_webhook = true;
      } else if (key === 'tiktok_access_token' || key === 'tiktok_refresh_token') {
        state.tiktok_has_token = true;
      } else if (key === 'tiktok_token_expires_at') {
        const exp = Date.parse(val);
        state.tiktok_not_expired = !Number.isFinite(exp) || exp >= now;
      } else if (key === 'tiktok_open_id') {
        externalByKey.set(metricKey('tiktok', slotId), val);
      } else if (key === 'twilio_account_sid') {
        state.sms_sid = true;
      } else if (key === 'twilio_auth_token') {
        state.sms_token = true;
      } else if (key === 'twilio_phone_number') {
        state.sms_phone = true;
        externalByKey.set(metricKey('sms', slotId), val);
      } else if (key === 'gmail_refresh_token') {
        state.email = true;
      }
    }

    for (const state of slotState.values()) {
      state.telegram = Boolean(state.telegram_token && state.telegram_webhook);
      state.tiktok = Boolean(state.tiktok_has_token && state.tiktok_not_expired !== false);
      state.sms = Boolean(state.sms_sid && state.sms_token && state.sms_phone);
    }

    // Todas las cuentas conectadas ordenadas por slot (la primera de cada canal es la incluida)
    const slotIdsInUse = new Set<string>([
      'slot-1',
      ...Array.from(new Set([
        ...waBySlot.keys(),
        ...slotState.keys(),
        ...byChannelRes.rows.map((r) => String(r.slot_id || 'slot-1')),
      ])),
    ]);
    const sortedSlots = Array.from(slotIdsInUse).sort((a, b) => slotIndex(a) - slotIndex(b));

    const accountsByChannel = new Map<ChannelKey, any[]>();
    for (const def of CHANNEL_DEFS) {
      accountsByChannel.set(def.key, []);
    }

    for (const slotId of sortedSlots) {
      const state = slotState.get(slotId) || {};
      for (const def of CHANNEL_DEFS) {
        if (!state[def.key]) continue;
        const mk = metricKey(def.key, slotId);
        const m = metrics.get(mk) || emptyMetric;
        const conn = connected.get(mk);
        accountsByChannel.get(def.key)!.push({
          channel: def.key,
          slotId,
          label: conn?.label || `${def.label} · ${slotId}`,
          externalId: conn?.externalId || externalByKey.get(mk) || '',
          connected: true,
          isExtra: false, // se asigna a continuación según orden de slots
          billingMode: 'incluido',
          messagesSentMonth: m.sentMonth,
          messagesReceivedMonth: m.receivedMonth,
          storageMb: round(m.storageBytes / (1024 * 1024), 1),
          contactsCount: m.contactsCount,
          estimatedMetaCostUsd: 0,
          estimatedSmsCostUsd: 0,
        });
      }
    }

    let estimatedMetaUsd = 0;
    let estimatedSmsUsd = 0;
    const channels = [] as any[];
    for (const def of CHANNEL_DEFS) {
      const accounts = accountsByChannel.get(def.key) || [];
      accounts.forEach((acc, idx) => {
        acc.isExtra = idx >= INCLUDED_ACCOUNTS_PER_CHANNEL;
        acc.billingMode = acc.isExtra ? 'consumo' : 'incluido';
        if (def.key === 'whatsapp') {
          acc.estimatedMetaCostUsd = estimateWhatsAppMetaCostUsd({
            sentMonth: acc.messagesSentMonth,
            connectedNumbers: 1,
          }).totalUsd;
        } else if (def.key === 'sms') {
          acc.estimatedSmsCostUsd = round(acc.messagesSentMonth * SMS_TWILIO_EST_USD_PER_MSG);
        }
      });

      const sentMonth = accounts.reduce((a, c) => a + c.messagesSentMonth, 0);
      const receivedMonth = accounts.reduce((a, c) => a + c.messagesReceivedMonth, 0);
      const storageMb = round(accounts.reduce((a, c) => a + c.storageMb, 0), 1);
      const contactsCount = accounts.reduce((a, c) => a + c.contactsCount, 0);
      const channelMetaUsd = round(accounts.reduce((a, c) => a + c.estimatedMetaCostUsd, 0));
      const channelSmsUsd = round(accounts.reduce((a, c) => a + c.estimatedSmsCostUsd, 0));
      estimatedMetaUsd += channelMetaUsd;
      estimatedSmsUsd += channelSmsUsd;

      const waEstimate =
        def.key === 'whatsapp'
          ? estimateWhatsAppMetaCostUsd({
              sentMonth,
              connectedNumbers: Math.max(1, accounts.length),
            })
          : null;

      channels.push({
        channel: def.key,
        label: def.label,
        color: def.color,
        iconFile: def.iconFile,
        pricingModel: def.pricingModel,
        connectedCount: accounts.length,
        includedCount: Math.min(accounts.length, INCLUDED_ACCOUNTS_PER_CHANNEL),
        extraCount: Math.max(0, accounts.length - INCLUDED_ACCOUNTS_PER_CHANNEL),
        messagesSentMonth: sentMonth,
        messagesReceivedMonth: receivedMonth,
        storageMb,
        contactsCount,
        estimatedMessagingCostUsd: round(channelMetaUsd + channelSmsUsd),
        freeServiceRemaining: waEstimate ? waEstimate.freeServiceRemaining : null,
        billableServiceMessages: waEstimate ? waEstimate.billableServiceMessages : null,
        accounts,
      });
    }

    const activeChannelsCount = channels.reduce((a, c) => a + c.connectedCount, 0);
    const neonEstimate = estimateNeonLaunchCostUsd({
      storageBytes,
      totalMessagesMonth: messagesSentMonth + messagesReceivedMonth,
      activeChannelsCount,
    });
    const estimatedNeonStorageUsd = neonEstimate.storageCostUsd;
    const estimatedNeonComputeUsd = neonEstimate.computeCostUsd;
    const estimatedNeonTotalUsd = neonEstimate.totalUsd;
    estimatedMetaUsd = round(estimatedMetaUsd);
    estimatedSmsUsd = round(estimatedSmsUsd);

    const slots = sortedSlots.map((slotId) => {
      const state = slotState.get(slotId) || {};
      const connectedChannels = CHANNEL_DEFS.filter((d) => state[d.key]).map((d) => d.key);
      const accountsInSlot = channels
        .flatMap((c) => c.accounts)
        .filter((a) => a.slotId === slotId);
      const extraChannels = accountsInSlot.filter((a) => a.isExtra).map((a) => a.channel);
      const sentMonth = accountsInSlot.reduce((a, c) => a + c.messagesSentMonth, 0);
      const receivedMonth = accountsInSlot.reduce((a, c) => a + c.messagesReceivedMonth, 0);
      const contactsCount = accountsInSlot.reduce((a, c) => a + c.contactsCount, 0);
      return {
        slotId,
        connectedChannels,
        extraChannels,
        messagesSentMonth: sentMonth,
        messagesReceivedMonth: receivedMonth,
        storageMb: round(accountsInSlot.reduce((a, c) => a + c.storageMb, 0), 1),
        contactsCount,
        hasExtraAccounts: extraChannels.length > 0,
        estimatedMessagingCostUsd: round(
          accountsInSlot.reduce((a, c) => a + c.estimatedMetaCostUsd + c.estimatedSmsCostUsd, 0)
        ),
      };
    });

    const totalConnectedAccounts = channels.reduce((a, c) => a + c.connectedCount, 0);
    const totalIncludedAccounts = Math.min(
      totalConnectedAccounts,
      channels.length * INCLUDED_ACCOUNTS_PER_CHANNEL
    );
    const totalExtraAccounts = Math.max(0, totalConnectedAccounts - totalIncludedAccounts);
    const activeSlotsCount = slots.filter((s) => s.connectedChannels.length > 0).length;

    res.json({
      company: {
        id: companyId,
        name: company.iconos_company_name || company.name || 'Empresa',
        planType: company.plan_type || 'Base',
        iaPlan: company.ia_plan || 'Básico',
        storageLimitMb: Number(company.storage_limit_mb || 1024),
        messageLimit: Number(company.message_limit || 1000),
        userLimit: Number(company.user_limit || 0),
        userCount,
        storageUsedMb,
        messagesSentMonth,
        messagesReceivedMonth,
      },
      billing: {
        includedAccountsPerChannel: INCLUDED_ACCOUNTS_PER_CHANNEL,
        maxSlots: MAX_SLOTS_PER_COMPANY,
        payPerUseEnabled: payPerUse.enabled,
        payPerUseAcceptedAt: payPerUse.acceptedAt,
        totalConnectedAccounts,
        totalIncludedAccounts,
        totalExtraAccounts,
        activeSlotsCount,
        estimatedMetaUsd,
        estimatedSmsUsd,
        estimatedNeonStorageUsd,
        estimatedNeonComputeUsd,
        estimatedNeonTotalUsd,
        estimatedTotalMonthlyUsd: round(
          estimatedMetaUsd + estimatedSmsUsd + estimatedNeonTotalUsd
        ),
        neonStorageGb: neonEstimate.storageGb,
        neonEstimatedComputeHours: neonEstimate.estimatedComputeHours,
        currency: 'USD',
        rates: {
          metaWhatsappPe: META_WHATSAPP_RATES_PE_USD,
          smsTwilioPerMsg: SMS_TWILIO_EST_USD_PER_MSG,
          neonLaunch: NEON_LAUNCH_RATES_USD,
        },
      },
      channels,
      slots,
      updatedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    logger.error('Error al obtener estatus de ecosistema', error);
    res.status(500).json({ error: 'Error al obtener estatus de ecosistema' });
  }
};
