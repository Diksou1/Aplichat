import axios from 'axios';
import { query } from '../config/database.js';
import { SettingsModel } from '../models/Settings.js';
import { ChannelModel } from '../models/Channel.js';
import { getGmailAccountEmailAddress } from '../services/gmailService.js';
import { logger } from '../utils/logger.js';
function digitsOnly(phone) {
    return String(phone || '').replace(/\D/g, '');
}
function parseChannelSettings(settings) {
    if (!settings)
        return {};
    if (typeof settings === 'object')
        return settings;
    try {
        return JSON.parse(String(settings));
    }
    catch {
        return {};
    }
}
/** Número público del bot WhatsApp (wa.me) desde settings o Graph API Meta. */
async function resolveWhatsAppBusinessPhone(channel) {
    const settings = parseChannelSettings(channel.settings);
    const cached = String(settings.phoneNumber || settings.display_phone_number || '').trim();
    if (cached && digitsOnly(cached).length >= 8) {
        return digitsOnly(cached);
    }
    const phoneNumberId = String(channel.external_id || '').trim();
    const token = String(channel.access_token || '').trim();
    if (!phoneNumberId || !token || phoneNumberId === 'pending_id')
        return null;
    try {
        const apiVersion = String(settings.apiVersion || process.env.WHATSAPP_API_VERSION || 'v22.0');
        const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}`;
        const res = await axios.get(url, {
            params: { fields: 'display_phone_number', access_token: token },
            timeout: 12000,
        });
        const display = String(res.data?.display_phone_number || '').trim();
        const digits = digitsOnly(display);
        if (digits.length < 8)
            return null;
        const nextSettings = { ...settings, phoneNumber: display, display_phone_number: display };
        try {
            await query(`UPDATE channels SET settings = $1::jsonb, updated_at = NOW() WHERE id = $2`, [JSON.stringify(nextSettings), channel.id]);
        }
        catch {
            /* no bloquear respuesta */
        }
        return digits;
    }
    catch (err) {
        logger.warn('No se pudo obtener display_phone_number de WhatsApp', {
            phoneNumberId,
            error: err.response?.data?.error?.message || err.message,
        });
        return null;
    }
}
export async function getPublicOrderChannels(companyId, slotId = 'slot-1') {
    const [gmailRefreshToken, instagramUserToken, messengerUserToken, tgToken, tgWebhook, tgUsername, twilioSid, twilioToken, twilioPhone,] = await Promise.all([
        SettingsModel.get('gmail_refresh_token', companyId, slotId),
        SettingsModel.get('instagram_user_access_token', companyId, slotId),
        SettingsModel.get('messenger_user_access_token', companyId, slotId),
        SettingsModel.get('telegram_bot_token', companyId, slotId),
        SettingsModel.get('telegram_webhook_url', companyId, slotId),
        SettingsModel.get('telegram_bot_username', companyId, slotId),
        SettingsModel.get('twilio_account_sid', companyId, slotId),
        SettingsModel.get('twilio_auth_token', companyId, slotId),
        SettingsModel.get('twilio_phone_number', companyId, slotId),
    ]);
    const channels = await ChannelModel.findAll(companyId, slotId);
    const whatsappChannel = channels.find(c => c.type === 'whatsapp');
    const whatsappConnected = whatsappChannel?.status === 'active' &&
        !!whatsappChannel.external_id &&
        !!whatsappChannel.access_token &&
        whatsappChannel.external_id !== 'pending_id';
    const out = [];
    if (whatsappConnected && whatsappChannel) {
        const phone = await resolveWhatsAppBusinessPhone(whatsappChannel);
        if (phone) {
            out.push({
                id: 'whatsapp',
                name: 'WhatsApp',
                icon: 'whatsapp.png',
                phone,
            });
        }
    }
    if (tgToken?.trim() && tgWebhook?.trim() && tgUsername?.trim()) {
        out.push({
            id: 'telegram',
            name: 'Telegram',
            icon: 'telegram.png',
            username: String(tgUsername).replace(/^@/, ''),
        });
    }
    if (instagramUserToken?.trim()) {
        const igUser = (await SettingsModel.get('instagram_business_username', companyId, slotId)) || '';
        out.push({
            id: 'instagram',
            name: 'Instagram',
            icon: 'instagram.png',
            ...(igUser.trim() ? { username: igUser.trim().replace(/^@/, '') } : {}),
        });
    }
    if (messengerUserToken?.trim()) {
        const pageId = (await SettingsModel.get('messenger_facebook_page_id', companyId, slotId)) || '';
        out.push({
            id: 'messenger',
            name: 'Messenger',
            icon: 'messenger.png',
            ...(pageId.trim() ? { pageId: pageId.trim() } : {}),
        });
    }
    if (twilioSid?.trim() && twilioToken?.trim() && twilioPhone?.trim()) {
        out.push({
            id: 'sms',
            name: 'SMS',
            icon: 'sms.png',
            phone: digitsOnly(String(twilioPhone)),
        });
    }
    if (gmailRefreshToken?.trim()) {
        try {
            const email = await getGmailAccountEmailAddress(companyId, slotId);
            if (email) {
                out.push({
                    id: 'email',
                    name: 'Gmail',
                    icon: 'email.png',
                    email,
                });
            }
        }
        catch {
            /* sin email público */
        }
    }
    return out;
}
//# sourceMappingURL=publicOrderChannelsService.js.map