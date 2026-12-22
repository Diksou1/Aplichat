import { SettingsModel } from '../models/Settings.js';
import { UserModel } from '../models/User.js';
import { MessageModel } from '../models/Message.js';
import { logger } from '../utils/logger.js';
import { query } from '../config/database.js';
import { invalidateBotProfileCache } from './botController.js';
import { invalidateConversationsCache } from './conversationsController.js';
import { invalidateIntegStatusCache } from './integrationsController.js';
function tgApiBase(botToken) { return `https://api.telegram.org/bot${botToken}`; }
function tgFileBase(botToken) { return `https://api.telegram.org/file/bot${botToken}`; }
async function tgGetMe(botToken) { const r = await fetch(`${tgApiBase(botToken)}/getMe`); return (await r.json()); }
async function tgSetWebhook(botToken, webhookUrl) { const url = new URL(`${tgApiBase(botToken)}/setWebhook`); url.searchParams.set('url', webhookUrl); const r = await fetch(url.toString(), { method: 'POST' }); return (await r.json()); }
async function tgGetUserProfilePhotos(botToken, userId) { const url = new URL(`${tgApiBase(botToken)}/getUserProfilePhotos`); url.searchParams.set('user_id', userId); url.searchParams.set('limit', '1'); const r = await fetch(url.toString()); return (await r.json()); }
async function tgGetFile(botToken, fileId) { const url = new URL(`${tgApiBase(botToken)}/getFile`); url.searchParams.set('file_id', fileId); const r = await fetch(url.toString()); return (await r.json()); }
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let cachedBotAvatars = new Map();
const BOT_AVATAR_TTL_MS = 10 * 60_000;
async function resolveTelegramTenant(req) {
    const fromReqCompany = String(req.companyId || req.query.companyId || '').trim();
    let slotId = String(req.slotId || req.query.slotId || 'slot-1').trim() || 'slot-1';
    if (fromReqCompany && UUID_RE.test(fromReqCompany)) {
        return { companyId: fromReqCompany, slotId };
    }
    // Webhook legacy /api/webhook/telegram o /slot-1: resolver empresa por token del slot.
    try {
        const r = await query(`SELECT company_id, slot_id FROM settings
       WHERE key = 'telegram_bot_token'
         AND company_id IS NOT NULL
         AND COALESCE(value, '') <> ''
         AND slot_id = $1
       ORDER BY updated_at DESC NULLS LAST
       LIMIT 1`, [slotId]);
        if (r.rows[0]?.company_id) {
            return { companyId: String(r.rows[0].company_id), slotId: String(r.rows[0].slot_id || slotId) };
        }
        // Último recurso: cualquier bot Telegram configurado (single-tenant)
        const any = await query(`SELECT company_id, slot_id FROM settings
       WHERE key = 'telegram_bot_token'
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
        logger.error('resolveTelegramTenant error', e?.message || e);
    }
    return { companyId: null, slotId };
}
function telegramUserAvatarPath(chatId, companyId, slotId) {
    const qs = new URLSearchParams();
    if (companyId)
        qs.set('companyId', String(companyId));
    if (slotId)
        qs.set('slotId', String(slotId));
    const q = qs.toString();
    return `/api/telegram/user/avatar/${encodeURIComponent(chatId)}${q ? `?${q}` : ''}`;
}
export const getTelegramStatus = async (req, res) => {
    try {
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        const [botToken, botUsername, botName, webhookUrl] = await Promise.all([
            SettingsModel.get('telegram_bot_token', companyId, slotId),
            SettingsModel.get('telegram_bot_username', companyId, slotId),
            SettingsModel.get('telegram_bot_name', companyId, slotId),
            SettingsModel.get('telegram_webhook_url', companyId, slotId),
        ]);
        res.json({ connected: Boolean(botToken?.trim() && webhookUrl?.trim()), botUsername: botUsername?.trim() || null, webhookUrl: webhookUrl?.trim() || null });
    }
    catch (e) {
        logger.error('Error Telegram status', e.message);
        res.status(500).json({ error: 'Error al obtener estado' });
    }
};
export const connectTelegram = async (req, res) => {
    try {
        const { botToken, webhookUrl } = req.body;
        if (!botToken || !webhookUrl)
            return void res.status(400).json({ error: 'Faltan campos' });
        const me = await tgGetMe(botToken);
        if (!me.ok || !me.result?.is_bot)
            return void res.status(400).json({ error: me.description || 'Token inválido' });
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        // Forzar webhook con companyId para que el inbound resuelva el tenant.
        let finalWebhook = String(webhookUrl || '').trim();
        if (companyId) {
            try {
                const u = new URL(finalWebhook);
                const parts = u.pathname.replace(/\/+$/, '').split('/').filter(Boolean);
                const hasCompany = parts.some((p) => UUID_RE.test(p));
                if (!hasCompany) {
                    u.pathname = `/api/webhook/telegram/${companyId}/${slotId}`;
                    finalWebhook = u.toString();
                }
            }
            catch {
                // keep original
            }
        }
        const hook = await tgSetWebhook(botToken, finalWebhook);
        if (!hook.ok)
            return void res.status(400).json({ error: hook.description || 'Fallo webhook' });
        await Promise.all([
            SettingsModel.set('telegram_bot_token', botToken, undefined, companyId, slotId),
            SettingsModel.set('telegram_webhook_url', finalWebhook, undefined, companyId, slotId),
            SettingsModel.set('telegram_bot_username', me.result.username || '', undefined, companyId, slotId),
            SettingsModel.set('telegram_bot_name', me.result.first_name || '', undefined, companyId, slotId),
            SettingsModel.set('telegram_bot_id', String(me.result.id), undefined, companyId, slotId),
        ]);
        invalidateBotProfileCache('telegram', slotId, companyId);
        invalidateIntegStatusCache(companyId, slotId);
        res.json({ ok: true, data: { connected: true, botUsername: me.result.username || null, webhookUrl: finalWebhook } });
    }
    catch (e) {
        logger.error('Error connect Telegram', e.message);
        res.status(500).json({ error: e.message });
    }
};
export const disconnectTelegram = async (req, res) => {
    try {
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        const botToken = await SettingsModel.get('telegram_bot_token', companyId, slotId);
        if (botToken)
            await fetch(`https://api.telegram.org/bot${botToken}/deleteWebhook`).catch(() => { });
        await Promise.all([
            SettingsModel.set('telegram_bot_token', '', undefined, companyId, slotId),
            SettingsModel.set('telegram_webhook_url', '', undefined, companyId, slotId),
            SettingsModel.set('telegram_bot_username', '', undefined, companyId, slotId),
            SettingsModel.set('telegram_bot_name', '', undefined, companyId, slotId),
            SettingsModel.set('telegram_bot_id', '', undefined, companyId, slotId),
        ]);
        invalidateBotProfileCache('telegram', slotId, companyId);
        invalidateIntegStatusCache(companyId, slotId);
        res.json({ ok: true });
    }
    catch (e) {
        logger.error('Error disconnect Telegram', e.message);
        res.status(500).json({ error: 'Error al desconectar' });
    }
};
export const telegramBotAvatar = async (req, res) => {
    try {
        // <img src> no manda Authorization: aceptar companyId/slotId por query (solo sirve para foto pública del bot).
        const slotId = String(req.slotId || req.query.slotId || 'slot-1').trim() || 'slot-1';
        const companyId = String(req.user?.company_id || req.query.companyId || '').trim() || undefined;
        const [botToken, botId, botUsername, botName] = await Promise.all([
            SettingsModel.get('telegram_bot_token', companyId, slotId),
            SettingsModel.get('telegram_bot_id', companyId, slotId),
            SettingsModel.get('telegram_bot_username', companyId, slotId),
            SettingsModel.get('telegram_bot_name', companyId, slotId),
        ]);
        const token = String(botToken || '').trim();
        let uid = String(botId || '').trim();
        const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(botUsername || botName || 'TG')}&background=26A5E4&color=fff&size=256`;
        if (!token)
            return void res.redirect(302, fallbackAvatar);
        if (req.query.refresh === 'true')
            cachedBotAvatars.delete(`${companyId || ''}:${slotId}`);
        if (!uid) {
            const me = await tgGetMe(token);
            if (me.ok && me.result?.id) {
                uid = String(me.result.id);
                await Promise.all([
                    SettingsModel.set('telegram_bot_id', uid, undefined, companyId, slotId),
                    SettingsModel.set('telegram_bot_username', me.result.username || '', undefined, companyId, slotId),
                    SettingsModel.set('telegram_bot_name', me.result.first_name || '', undefined, companyId, slotId),
                ]);
            }
            else
                return void res.redirect(302, fallbackAvatar);
        }
        const cacheKey = `${companyId || ''}:${slotId}`;
        const cachedBotAvatar = cachedBotAvatars.get(cacheKey) || null;
        if (cachedBotAvatar && Date.now() - cachedBotAvatar.at < BOT_AVATAR_TTL_MS) {
            const r = await fetch(`${tgFileBase(token)}/${cachedBotAvatar.filePath}`);
            if (r.ok) {
                res.setHeader('Content-Type', r.headers.get('content-type') || 'image/jpeg');
                res.setHeader('Cache-Control', 'public, max-age=300');
                res.status(200).send(Buffer.from(await r.arrayBuffer()));
                return;
            }
            cachedBotAvatars.delete(cacheKey);
        }
        let fileId;
        const chatInfo = await fetch(`${tgApiBase(token)}/getChat?chat_id=${uid}`).then(r => r.json());
        if (chatInfo.ok && chatInfo.result?.photo)
            fileId = chatInfo.result.photo.big_file_id || chatInfo.result.photo.small_file_id;
        if (!fileId) {
            const photos = await tgGetUserProfilePhotos(token, uid);
            fileId = photos.ok ? photos.result?.photos?.[0]?.slice(-1)?.[0]?.file_id : undefined;
        }
        if (!fileId)
            return void res.redirect(302, fallbackAvatar);
        const file = await tgGetFile(token, fileId);
        const filePath = file.ok ? String(file.result?.file_path || '').trim() : '';
        if (!filePath)
            return void res.redirect(302, fallbackAvatar);
        cachedBotAvatars.set(cacheKey, { filePath, at: Date.now() });
        const r = await fetch(`${tgFileBase(token)}/${filePath}`);
        if (!r.ok)
            return void res.redirect(302, fallbackAvatar);
        res.setHeader('Content-Type', r.headers.get('content-type') || 'image/jpeg');
        res.setHeader('Cache-Control', 'public, max-age=300');
        res.status(200).send(Buffer.from(await r.arrayBuffer()));
    }
    catch (e) {
        res.status(404).end();
    }
};
export const telegramWebhook = async (req, res) => {
    try {
        const { companyId, slotId } = await resolveTelegramTenant(req);
        const update = (req.body || {});
        if (update.callback_query) {
            const cq = update.callback_query;
            const chatId = String(cq.message?.chat?.id || cq.from?.id || '').trim();
            const from = cq.from || {};
            const display = [from.first_name, from.last_name].filter(Boolean).join(' ') || from.username || `User ${chatId}`;
            const user = await UserModel.findOrCreate({
                phone: chatId,
                name: display,
                channel: 'telegram',
                slot_id: slotId,
                company_id: companyId || undefined,
                avatar_url: telegramUserAvatarPath(chatId, companyId, slotId),
            });
            await MessageModel.create({
                user_id: user.id,
                whatsapp_message_id: `tg-cb-${cq.id}`,
                sender: 'user',
                type: 'text',
                text: String(cq.data || '').trim(),
                status: 'delivered',
                timestamp: new Date(),
                slot_id: slotId,
                company_id: companyId || user.company_id || null,
            });
            const botToken = await SettingsModel.get('telegram_bot_token', companyId || undefined, slotId);
            if (botToken) {
                fetch(`${tgApiBase(botToken)}/answerCallbackQuery`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ callback_query_id: cq.id }),
                }).catch(() => { });
            }
            await UserModel.updateLastSeen(user.id);
            if (companyId)
                invalidateConversationsCache(companyId, slotId, 'telegram');
            return void res.json({ ok: true });
        }
        const msg = update.message || update.edited_message || null;
        if (!msg || !msg.chat)
            return void res.json({ ok: true });
        const chatId = String(msg.chat.id ?? '').trim();
        const chat = msg.chat;
        const display = [chat.title, chat.first_name, chat.last_name].filter(Boolean).join(' ') ||
            (chat.username ? `@${chat.username}` : `TG ${chatId}`);
        const avatarPath = telegramUserAvatarPath(chatId, companyId, slotId);
        const user = await UserModel.findOrCreate({
            phone: chatId,
            name: display,
            channel: 'telegram',
            slot_id: slotId,
            company_id: companyId || undefined,
            avatar_url: avatarPath,
        });
        if (!user.avatar_url || user.avatar_url.includes('ui-avatars.com') || !String(user.avatar_url).includes('companyId=')) {
            await UserModel.update(user.id, { avatar_url: avatarPath });
        }
        let text = String(msg.text || msg.caption || '').trim() || '(archivo)';
        let msgType = 'text';
        let interactiveData = null;
        if (msg.location) {
            msgType = 'location';
            interactiveData = { latitude: msg.location.latitude, longitude: msg.location.longitude };
            text = `📍 Ubicación: https://www.google.com/maps?q=${msg.location.latitude},${msg.location.longitude}`;
        }
        await MessageModel.create({
            user_id: user.id,
            whatsapp_message_id: String(msg.message_id || update.update_id),
            sender: 'user',
            type: msgType,
            text,
            status: 'delivered',
            timestamp: msg.date ? new Date(Number(msg.date) * 1000) : new Date(),
            interactive: interactiveData,
            slot_id: slotId,
            company_id: companyId || user.company_id || null,
        });
        await UserModel.updateLastSeen(user.id);
        if (companyId)
            invalidateConversationsCache(companyId, slotId, 'telegram');
        res.json({ ok: true });
    }
    catch (e) {
        logger.error('telegramWebhook error', e.message);
        res.json({ ok: true });
    }
};
export const telegramUserAvatar = async (req, res) => {
    try {
        const userId = String(req.params.userId || '').trim();
        const slotId = String(req.slotId || req.query.slotId || 'slot-1').trim() || 'slot-1';
        let companyId = String(req.user?.company_id || req.query.companyId || '').trim() || undefined;
        if (!companyId && userId) {
            const u = await UserModel.findByPhone(userId, 'telegram', slotId);
            if (u?.company_id)
                companyId = String(u.company_id);
        }
        if (!companyId) {
            const tenant = await resolveTelegramTenant(req);
            if (tenant.companyId)
                companyId = tenant.companyId;
        }
        const botToken = await SettingsModel.get('telegram_bot_token', companyId, slotId);
        if (!botToken || !userId)
            return void res.status(404).end();
        let fileId;
        try {
            const chatInfo = await fetch(`${tgApiBase(botToken)}/getChat?chat_id=${encodeURIComponent(userId)}`).then((r) => r.json());
            if (chatInfo.ok && chatInfo.result?.photo) {
                fileId = chatInfo.result.photo.big_file_id || chatInfo.result.photo.small_file_id;
            }
        }
        catch {
            // ignore
        }
        if (!fileId) {
            const photos = await tgGetUserProfilePhotos(botToken, userId);
            fileId = photos.ok ? photos.result?.photos?.[0]?.slice(-1)?.[0]?.file_id : undefined;
        }
        if (!fileId) {
            const user = await UserModel.findByPhone(userId, 'telegram', slotId);
            return void res.redirect(302, `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || userId)}&background=26A5E4&color=fff&size=256`);
        }
        const file = await tgGetFile(botToken, fileId);
        if (!file.ok || !file.result?.file_path)
            return void res.status(404).end();
        const r = await fetch(`${tgFileBase(botToken)}/${file.result.file_path}`);
        if (!r.ok)
            return void res.status(404).end();
        res.setHeader('Content-Type', r.headers.get('content-type') || 'image/jpeg');
        res.setHeader('Cache-Control', 'public, max-age=300');
        res.status(200).send(Buffer.from(await r.arrayBuffer()));
    }
    catch (e) {
        res.status(404).end();
    }
};
//# sourceMappingURL=telegramController.js.map