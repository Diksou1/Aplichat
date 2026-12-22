/**
 * Webhook TikTok Business Messaging (cuando el producto esté aprobado).
 * GET verify + POST eventos de mensaje.
 */
import type { Request, Response } from 'express';
import { logger } from '../utils/logger.js';
import { query } from '../config/database.js';
import { UserModel } from '../models/User.js';
import { MessageModel } from '../models/Message.js';
import { TIKTOK_SETTINGS } from '../services/tiktokService.js';

async function findCompanyByTikTokOpenIdOrBusiness(
  id: string
): Promise<{ companyId: string; slotId: string } | null> {
  const needle = String(id || '').trim();
  if (!needle) return null;
  const res = await query(
    `SELECT company_id, slot_id, key FROM settings
     WHERE company_id IS NOT NULL
       AND key = ANY($1::text[])
       AND value = $2
     LIMIT 1`,
    [[TIKTOK_SETTINGS.openId, TIKTOK_SETTINGS.businessId], needle]
  );
  const row = res.rows[0];
  if (!row?.company_id) return null;
  return {
    companyId: String(row.company_id),
    slotId: String(row.slot_id || 'slot-1'),
  };
}

export const verifyTikTokWebhook = async (req: Request, res: Response): Promise<void> => {
  // TikTok / Meta-style challenge: echo challenge if token matches.
  const mode = String(req.query['hub.mode'] || req.query.mode || '').trim();
  const token = String(req.query['hub.verify_token'] || req.query.verify_token || '').trim();
  const challenge = String(req.query['hub.challenge'] || req.query.challenge || '').trim();
  const expected = String(
    process.env.TIKTOK_VERIFY_TOKEN || process.env.INSTAGRAM_VERIFY_TOKEN || process.env.WHATSAPP_VERIFY_TOKEN || ''
  ).trim();

  if ((mode === 'subscribe' || !mode) && challenge && (!expected || token === expected)) {
    res.status(200).send(challenge);
    return;
  }
  res.status(403).json({ error: 'Verification failed' });
};

export const handleTikTokWebhook = async (req: Request, res: Response): Promise<void> => {
  // Ack inmediato; procesar en background.
  res.status(200).json({ ok: true });

  try {
    const body = req.body || {};
    logger.info('TikTok webhook recibido', {
      keys: Object.keys(body || {}),
      type: body.type || body.event || body.event_type,
    });

    const events: unknown[] = Array.isArray(body.entries)
      ? body.entries
      : Array.isArray(body.data)
        ? body.data
        : Array.isArray(body)
          ? body
          : [body];

    for (const raw of events) {
      if (!raw || typeof raw !== 'object') continue;
      const ev = raw as Record<string, unknown>;
      const message =
        (ev.message as Record<string, unknown> | undefined) ||
        (ev.content as Record<string, unknown> | undefined) ||
        ev;

      const text = String(
        (message as any).text?.body ||
          (message as any).text ||
          (message as any).content ||
          ev.text ||
          ''
      ).trim();
      const senderId = String(
        (ev.from as any)?.id ||
          ev.sender_id ||
          ev.open_id ||
          (message as any).from_user_id ||
          ''
      ).trim();
      const businessOrOpenId = String(
        ev.business_id || ev.to_user_id || ev.recipient_id || ev.open_id || ''
      ).trim();
      const mid = String(
        (message as any).message_id || ev.message_id || ev.id || `tt-${Date.now()}`
      ).trim();

      if (!text || !senderId) continue;

      const tenant =
        (await findCompanyByTikTokOpenIdOrBusiness(businessOrOpenId)) ||
        (await findCompanyByTikTokOpenIdOrBusiness(senderId));
      if (!tenant) {
        logger.warn('TikTok webhook: empresa no encontrada', {
          businessOrOpenId: businessOrOpenId.slice(0, 10),
        });
        continue;
      }

      const user = await UserModel.findOrCreate({
        phone: senderId,
        name: String((ev.from as any)?.display_name || (ev.from as any)?.username || '').trim() || undefined,
        channel: 'tiktok',
        company_id: tenant.companyId,
        slot_id: tenant.slotId,
        is_bot_enabled: true,
      });

      const existing = await MessageModel.findByWhatsAppMessageId(mid, tenant.slotId);
      if (existing) continue;

      await MessageModel.create({
        user_id: user.id,
        whatsapp_message_id: mid,
        sender: 'user',
        text,
        type: 'text',
        status: 'received',
        timestamp: new Date(),
        company_id: tenant.companyId,
        slot_id: tenant.slotId,
      });
      await UserModel.updateLastSeen(user.id);
      logger.info('TikTok mensaje entrante guardado', {
        companyId: tenant.companyId,
        userId: user.id,
        mid: mid.slice(0, 16),
      });
    }
  } catch (e: any) {
    logger.error('handleTikTokWebhook', e?.message || e);
  }
};
