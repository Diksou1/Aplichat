import { query } from '../config/database.js';
import { User, UserModel } from '../models/User.js';
import { SettingsModel } from '../models/Settings.js';
import { logger } from '../utils/logger.js';

const PAUSE_DURATION_MS = 60 * 60 * 1000;

function normalizeChannel(channel?: string | null): string {
  return String(channel || 'whatsapp').trim().toLowerCase() || 'whatsapp';
}

function flowPauseKey(channel: string): string {
  return `bot_flow_paused_${normalizeChannel(channel)}`;
}

/** ¿Flujo del bot pausado para toda una red (WhatsApp, IG, etc.)? */
export async function isChannelBotFlowPaused(
  companyId: string | undefined | null,
  slotId: string | undefined | null,
  channel: string | undefined | null
): Promise<boolean> {
  if (!companyId) return false;
  const v = await SettingsModel.get(flowPauseKey(channel || 'whatsapp'), companyId, slotId || 'slot-1');
  return v === 'true' || v === '1';
}

export async function getChannelBotFlowPauseState(
  companyId: string,
  slotId: string,
  channel: string
): Promise<{ paused: boolean; channel: string }> {
  const ch = normalizeChannel(channel);
  const paused = await isChannelBotFlowPaused(companyId, slotId, ch);
  return { paused, channel: ch };
}

/**
 * Pausa o reanuda el flujo del bot para TODOS los chats de una red (canal).
 * Detiene el reenvío CRM → ERP (PIX) en esa red.
 */
export async function setChannelBotFlowPaused(params: {
  companyId: string;
  slotId?: string;
  channel: string;
  paused: boolean;
}): Promise<{ paused: boolean; channel: string; usersUpdated: number }> {
  const companyId = String(params.companyId || '').trim();
  const slotId = params.slotId || 'slot-1';
  const channel = normalizeChannel(params.channel);
  if (!companyId) throw new Error('companyId requerido');

  await SettingsModel.set(
    flowPauseKey(channel),
    params.paused ? 'true' : 'false',
    params.paused
      ? `Flujo del bot pausado en ${channel} (todos los chats)`
      : `Flujo del bot activo en ${channel}`,
    companyId,
    slotId
  );

  let usersUpdated = 0;
  if (params.paused) {
    const result = await query(
      `UPDATE users
       SET is_bot_enabled = false, bot_paused_at = NOW(), updated_at = NOW()
       WHERE company_id = $1::uuid
         AND slot_id = $2
         AND channel = $3
         AND is_blocked = false
         AND is_bot_enabled = true`,
      [companyId, slotId, channel]
    );
    usersUpdated = result.rowCount ?? 0;
  } else {
    const result = await query(
      `UPDATE users
       SET is_bot_enabled = true, bot_paused_at = NULL, updated_at = NOW()
       WHERE company_id = $1::uuid
         AND slot_id = $2
         AND channel = $3
         AND is_blocked = false
         AND is_bot_enabled = false`,
      [companyId, slotId, channel]
    );
    usersUpdated = result.rowCount ?? 0;
  }

  logger.info('botPause: channel flow updated', {
    companyId,
    slotId,
    channel,
    paused: params.paused,
    usersUpdated,
  });

  return { paused: params.paused, channel, usersUpdated };
}

/** Reanuda bots cuya pausa manual ya superó 1 hora. */
export async function resumeExpiredBotPauses(filters: {
  channel: string;
  slotId: string;
  companyId?: string;
}): Promise<number> {
  const params: string[] = [filters.channel, filters.slotId];
  let companySql = '';
  if (filters.companyId && filters.companyId !== 'default') {
    params.push(filters.companyId);
    companySql = ` AND company_id = $${params.length}::uuid`;
  }

  // No reanudar si el flujo de canal sigue pausado
  if (filters.companyId && filters.companyId !== 'default') {
    const channelPaused = await isChannelBotFlowPaused(filters.companyId, filters.slotId, filters.channel);
    if (channelPaused) return 0;
  }

  const result = await query(
    `UPDATE users
     SET is_bot_enabled = true, bot_paused_at = NULL
     WHERE is_blocked = false
       AND is_bot_enabled = false
       AND bot_paused_at IS NOT NULL
       AND bot_paused_at < NOW() - INTERVAL '1 hour'
       AND channel = $1
       AND slot_id = $2
       ${companySql}`,
    params
  );
  return result.rowCount ?? 0;
}

/** Tras mensaje entrante: reanudar si expiró la pausa o limpiar pausas legacy sin timestamp. */
export async function ensureBotReadyForConversation(user: User): Promise<User> {
  if (user.is_blocked) return user;

  const channelPaused = await isChannelBotFlowPaused(user.company_id, user.slot_id || 'slot-1', user.channel);
  if (channelPaused) {
    if (user.is_bot_enabled) {
      return (await UserModel.update(user.id, { is_bot_enabled: false, bot_paused_at: new Date() })) as User;
    }
    return user;
  }

  if (!user.is_bot_enabled && user.bot_paused_at) {
    const elapsed = Date.now() - new Date(user.bot_paused_at).getTime();
    if (elapsed >= PAUSE_DURATION_MS) {
      return (await UserModel.update(user.id, { is_bot_enabled: true, bot_paused_at: null })) as User;
    }
    return user;
  }

  // Pausas antiguas sin bot_paused_at → volver a activo (nunca si está bloqueado)
  if (!user.is_bot_enabled && !user.bot_paused_at && !user.is_blocked) {
    return (await UserModel.update(user.id, { is_bot_enabled: true, bot_paused_at: null })) as User;
  }

  return user;
}
