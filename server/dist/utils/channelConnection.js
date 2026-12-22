import { ChannelModel } from '../models/Channel.js';
import { SettingsModel } from '../models/Settings.js';
import { getTikTokConnection } from '../services/tiktokService.js';
/**
 * Verifica si la empresa/slot tiene una cuenta realmente conectada en el canal indicado.
 * Se usa en el servidor para bloquear el listado de usuarios, chats y estadísticas
 * mientras la red social no haya iniciado sesión / vinculado una cuenta.
 */
export async function isChannelConnected(channel, companyId, slotId = 'slot-1') {
    const cid = String(companyId || '').trim();
    if (!cid || cid === 'default')
        return false;
    switch (channel) {
        case 'whatsapp': {
            const wa = await ChannelModel.findOneByType(cid, 'whatsapp', slotId).catch(() => null);
            return Boolean(wa &&
                wa.status === 'active' &&
                wa.external_id &&
                wa.external_id !== 'pending_id' &&
                wa.access_token);
        }
        case 'messenger': {
            const token = await SettingsModel.get('messenger_user_access_token', cid, slotId);
            return Boolean(token?.trim());
        }
        case 'instagram': {
            const [token, expiresAt] = await Promise.all([
                SettingsModel.get('instagram_user_access_token', cid, slotId),
                SettingsModel.get('instagram_token_expires_at', cid, slotId),
            ]);
            if (!token?.trim())
                return false;
            const exp = String(expiresAt || '').trim();
            if (exp) {
                const expMs = Date.parse(exp);
                if (Number.isFinite(expMs) && expMs < Date.now())
                    return false;
            }
            return true;
        }
        case 'telegram': {
            const [botToken, webhookUrl] = await Promise.all([
                SettingsModel.get('telegram_bot_token', cid, slotId),
                SettingsModel.get('telegram_webhook_url', cid, slotId),
            ]);
            return Boolean(botToken?.trim() && webhookUrl?.trim());
        }
        case 'sms': {
            const [sid, authToken, phone] = await Promise.all([
                SettingsModel.get('twilio_account_sid', cid, slotId),
                SettingsModel.get('twilio_auth_token', cid, slotId),
                SettingsModel.get('twilio_phone_number', cid, slotId),
            ]);
            return Boolean(sid?.trim() && authToken?.trim() && phone?.trim());
        }
        case 'email': {
            const refreshToken = await SettingsModel.get('gmail_refresh_token', cid, slotId);
            return Boolean(refreshToken?.trim());
        }
        case 'tiktok': {
            const conn = await getTikTokConnection(cid, slotId).catch(() => ({ connected: false }));
            return Boolean(conn.connected);
        }
        case 'leeme':
        case 'chatlive':
        default:
            return false;
    }
}
