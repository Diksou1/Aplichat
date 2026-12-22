import { UserModel } from '../models/User.js';
import { MessageModel } from '../models/Message.js';
import { BotService } from '../services/botService.js';
import { logger } from '../utils/logger.js';
import { query } from '../config/database.js';
import { invalidateConversationsCache } from './conversationsController.js';
import { isUserBlocked } from '../utils/blockedUser.js';
async function resolveTwilioTenant(req) {
    const slotId = String(req.slotId || req.query.slotId || 'slot-1').trim() || 'slot-1';
    try {
        const to = String(req.body?.To || '').trim();
        if (to) {
            const byPhone = await query(`SELECT company_id, slot_id FROM settings
         WHERE key = 'twilio_phone_number'
           AND company_id IS NOT NULL
           AND regexp_replace(COALESCE(value, ''), '\\D', '', 'g') = regexp_replace($1, '\\D', '', 'g')
         ORDER BY updated_at DESC NULLS LAST
         LIMIT 1`, [to]);
            if (byPhone.rows[0]?.company_id) {
                return {
                    companyId: String(byPhone.rows[0].company_id),
                    slotId: String(byPhone.rows[0].slot_id || slotId),
                };
            }
        }
        const r = await query(`SELECT company_id, slot_id FROM settings
       WHERE key = 'twilio_account_sid'
         AND company_id IS NOT NULL
         AND COALESCE(value, '') <> ''
         AND slot_id = $1
       ORDER BY updated_at DESC NULLS LAST
       LIMIT 1`, [slotId]);
        if (r.rows[0]?.company_id) {
            return { companyId: String(r.rows[0].company_id), slotId: String(r.rows[0].slot_id || slotId) };
        }
        const any = await query(`SELECT company_id, slot_id FROM settings
       WHERE key = 'twilio_account_sid'
         AND company_id IS NOT NULL
         AND COALESCE(value, '') <> ''
       ORDER BY updated_at DESC NULLS LAST
       LIMIT 1`);
        if (any.rows[0]?.company_id) {
            return {
                companyId: String(any.rows[0].company_id),
                slotId: String(any.rows[0].slot_id || slotId),
            };
        }
    }
    catch (e) {
        logger.error('resolveTwilioTenant error', e?.message || e);
    }
    return { companyId: null, slotId };
}
/**
 * Manejador para el webhook de Twilio
 */
export const handleTwilioWebhook = async (req, res) => {
    try {
        res.type('text/xml').send('<Response></Response>');
        const body = req.body;
        const messageSid = body.MessageSid || body.SmsSid;
        const from = body.From;
        const text = body.Body || '';
        const numMedia = parseInt(body.NumMedia || '0', 10);
        if (!from)
            return void logger.warn('Twilio webhook sin número de origen');
        const { companyId, slotId } = await resolveTwilioTenant(req);
        const existing = await UserModel.findByPhone(from, 'sms', slotId);
        if (isUserBlocked(existing)) {
            logger.info('SMS ignorado (usuario bloqueado)', { from: String(from).slice(-4) });
            return;
        }
        const user = await UserModel.findOrCreate({
            phone: from,
            name: from,
            channel: 'sms',
            is_bot_enabled: true,
            slot_id: slotId,
            company_id: companyId || undefined,
        });
        if (isUserBlocked(user)) {
            logger.info('SMS ignorado tras findOrCreate (bloqueado)', { userId: user.id });
            return;
        }
        let mediaUrl = numMedia > 0 ? body.MediaUrl0 : undefined;
        let mimeType = numMedia > 0 ? body.MediaContentType0 : undefined;
        await MessageModel.create({
            user_id: user.id,
            whatsapp_message_id: messageSid,
            sender: 'user',
            type: numMedia > 0 ? 'image' : 'text',
            text,
            media_url: mediaUrl,
            mime_type: mimeType,
            status: 'delivered',
            timestamp: new Date(),
            slot_id: slotId,
            company_id: companyId || user.company_id || null,
        });
        await UserModel.updateLastSeen(user.id);
        if (companyId)
            invalidateConversationsCache(companyId, slotId, 'sms');
        if (text.trim())
            BotService.processIncomingMessage(user.id, text, messageSid).catch(() => { });
    }
    catch (error) {
        logger.error('Error Twilio webhook', error);
    }
};
//# sourceMappingURL=twilioWebhookController.js.map