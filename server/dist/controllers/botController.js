import { getWhatsAppService } from '../services/whatsappService.js';
import { getGmailAccountEmailAddress, hasGmailRefreshToken } from '../services/gmailService.js';
import { logger } from '../utils/logger.js';
import { SettingsModel } from '../models/Settings.js';
import { ChannelModel } from '../models/Channel.js';
const CACHE_DURATION = 1000 * 60 * 30; // 30 min — evita llamadas repetidas a me/accounts
const profileCache = new Map();
function cacheGet(key, companyId, slotId = 'slot-1') {
    const compositeKey = `${companyId}:${slotId}:${key}`;
    const e = profileCache.get(compositeKey);
    if (e && Date.now() - e.at < CACHE_DURATION)
        return e.payload;
    return null;
}
function cacheSet(key, payload, companyId, slotId = 'slot-1') {
    profileCache.set(`${companyId}:${slotId}:${key}`, { payload, at: Date.now() });
}
const META_IG_PROFILE_CACHE_KEY = 'meta_ig_profile';
const META_MESSENGER_PROFILE_CACHE_KEY = 'meta_messenger_profile';
function invalidateMetaProfileCaches(companyId, slotId = 'slot-1') {
    profileCache.delete(`${companyId}:${slotId}:${META_IG_PROFILE_CACHE_KEY}`);
    profileCache.delete(`${companyId}:${slotId}:${META_MESSENGER_PROFILE_CACHE_KEY}`);
}
/** Tras conectar/desconectar o cambiar credenciales, forzar lectura fresca. */
export function invalidateBotProfileCache(channel = 'all', slotId = 'slot-1', companyId) {
    if (!companyId)
        return;
    const prefix = `${companyId}:${slotId}`;
    if (channel === 'all' || channel === 'whatsapp')
        profileCache.delete(`${prefix}:whatsapp`);
    if (channel === 'all' || channel === 'email')
        profileCache.delete(`${prefix}:email`);
    if (channel === 'all' || channel === 'instagram' || channel === 'messenger')
        invalidateMetaProfileCaches(companyId, slotId);
    if (channel === 'all' || channel === 'telegram')
        profileCache.delete(`${prefix}:telegram`);
    if (channel === 'all' || channel === 'sms')
        profileCache.delete(`${prefix}:sms`);
    if (channel === 'all' || channel === 'tiktok')
        profileCache.delete(`${prefix}:tiktok`);
}
const GRAPH_V = 'https://graph.facebook.com/v21.0';
function avatarFallback(label, hex) {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(label)}&background=${hex}&color=fff&size=128`;
}
function resolveInstagramAvatar(savedAvatar, label) {
    const saved = String(savedAvatar || '').trim();
    if (saved.startsWith('http') && !saved.includes('ui-avatars.com'))
        return saved;
    return avatarFallback(label, 'E4405F');
}
function applySavedInstagramAvatar(payload, savedAvatar) {
    const saved = String(savedAvatar || '').trim();
    if (!saved.startsWith('http') || saved.includes('ui-avatars.com'))
        return payload;
    const current = String(payload.avatar || '').trim();
    if (!current || current.includes('ui-avatars.com')) {
        return { ...payload, avatar: saved };
    }
    return payload;
}
function payloadFromIgUserFields(data, pageNameHint, savedAvatar = '') {
    const username = String(data.username || '').trim();
    const name = String(data.name || username || pageNameHint || 'Instagram').trim();
    const display = username ? `@${username}` : name;
    const aboutParts = [data.biography ? String(data.biography) : ''];
    if (typeof data.followers_count === 'number')
        aboutParts.push(`${data.followers_count.toLocaleString()} seguidores`);
    const graphAvatar = String(data.profile_picture_url || '').trim();
    return {
        name: display,
        about: aboutParts.filter(Boolean).join(' · ') || 'Cuenta Instagram conectada',
        avatar: graphAvatar || resolveInstagramAvatar(savedAvatar, name),
        phoneNumber: '',
        address: '',
        description: data.biography ? String(data.biography) : '',
        email: '',
        websites: [],
        vertical: '',
    };
}
/** Instagram Business suele exigir el token de la **página**, no el de usuario, para foto y username. */
async function fetchInstagramUserProfile(igUserId, accessToken, nameHint = '', savedAvatar = '') {
    try {
        const url = new URL(`${GRAPH_V}/${igUserId}`);
        url.searchParams.set('fields', 'username,name,profile_picture_url,biography,followers_count');
        url.searchParams.set('access_token', accessToken);
        const r = await fetch(url.toString());
        const data = (await r.json());
        const hasData = !!(data.username || data.name || data.profile_picture_url);
        if (r.ok && !data.error && hasData) {
            return payloadFromIgUserFields(data, nameHint, savedAvatar);
        }
        if (data.error?.message) {
            logger.warn('Graph IG user', { igUserId, message: data.error.message });
        }
    }
    catch (e) {
        logger.warn('fetchInstagramUserProfile', e);
    }
    return null;
}
async function fetchFacebookPageProfile(pageId, accessToken, pageNameHint) {
    try {
        const url = new URL(`${GRAPH_V}/${pageId}`);
        url.searchParams.set('fields', 'name,picture.type(large)');
        url.searchParams.set('access_token', accessToken);
        const r = await fetch(url.toString());
        const data = (await r.json());
        if (r.ok && !data.error && data.name) {
            const name = String(data.name);
            return {
                name,
                about: pageNameHint && pageNameHint !== name
                    ? `${name} · ${pageNameHint}`
                    : 'Página conectada (Facebook / Meta)',
                avatar: data.picture?.data?.url || avatarFallback(name, '0084FF'),
                phoneNumber: '',
                address: '',
                description: '',
                email: '',
                websites: [],
                vertical: '',
            };
        }
    }
    catch (e) {
        logger.warn('fetchFacebookPageProfile', e);
    }
    return null;
}
/** Páginas del usuario + page access tokens (válidos para Instagram Graph). */
async function fetchManagedPages(userToken) {
    try {
        const url = new URL(`${GRAPH_V}/me/accounts`);
        url.searchParams.set('fields', 'id,name,access_token,instagram_business_account{username,name,profile_picture_url,biography,followers_count}');
        url.searchParams.set('limit', '50');
        url.searchParams.set('access_token', userToken);
        const r = await fetch(url.toString());
        const body = (await r.json());
        if (!r.ok || body.error) {
            if (body.error?.message)
                logger.warn('me/accounts', { message: body.error.message });
            return [];
        }
        return body.data || [];
    }
    catch (e) {
        logger.warn('fetchManagedPages', e);
        return [];
    }
}
function igAccountId(p) {
    const ig = p.instagram_business_account;
    if (ig && typeof ig === 'object' && 'id' in ig && ig.id)
        return String(ig.id).trim();
    return '';
}
function scorePageForSelection(p, fbPageId, igBusinessId) {
    let score = 0;
    if (fbPageId && p.id === fbPageId)
        score += 100;
    if (igBusinessId && igAccountId(p) === igBusinessId)
        score += 80;
    if (igAccountId(p))
        score += 20;
    if (p.access_token)
        score += 5;
    return score;
}
function pageTokenForInstagram(pages, igBusinessId, fbPageId, userToken) {
    const linked = pages.find((p) => igAccountId(p) === igBusinessId || p.id === fbPageId);
    return String(linked?.access_token || userToken).trim();
}
/** Perfil Instagram: solo cuenta IG Business (@username), nunca la página de Facebook. */
async function buildMetaInstagramProfilePayload(companyId, slotId = 'slot-1') {
    const userToken = ((await SettingsModel.get('instagram_user_access_token', companyId, slotId)) || '').trim();
    if (!userToken)
        return null;
    const igBusinessId = ((await SettingsModel.get('instagram_business_account_id', companyId, slotId)) || '').trim();
    const igUsername = ((await SettingsModel.get('instagram_business_username', companyId, slotId)) || '').trim();
    const pageName = ((await SettingsModel.get('instagram_page_name', companyId, slotId)) || '').trim();
    const fbPageId = ((await SettingsModel.get('instagram_facebook_page_id', companyId, slotId)) || '').trim();
    const storedPageToken = ((await SettingsModel.get('instagram_page_access_token', companyId, slotId)) || '').trim();
    const savedAvatar = ((await SettingsModel.get('instagram_page_avatar', companyId, slotId)) || '').trim();
    if (storedPageToken && igBusinessId) {
        const igPayload = await fetchInstagramUserProfile(igBusinessId, storedPageToken, pageName, savedAvatar);
        if (igPayload)
            return igPayload;
    }
    if (igUsername && storedPageToken && igBusinessId) {
        const igPayload = await fetchInstagramUserProfile(igBusinessId, storedPageToken, igUsername, savedAvatar);
        if (igPayload)
            return igPayload;
    }
    const pages = await fetchManagedPages(userToken);
    if (pages.length > 0) {
        const withIg = pages.filter((p) => igAccountId(p));
        const ordered = [...(withIg.length > 0 ? withIg : pages)].sort((a, b) => scorePageForSelection(b, fbPageId, igBusinessId) -
            scorePageForSelection(a, fbPageId, igBusinessId));
        for (const p of ordered) {
            const pageToken = (p.access_token || '').trim();
            if (!pageToken)
                continue;
            const linkedIgId = igAccountId(p);
            if (!linkedIgId && p.id !== fbPageId && !igBusinessId)
                continue;
            const igNode = p.instagram_business_account;
            if (igNode && typeof igNode === 'object' && 'username' in igNode) {
                const igFields = igNode;
                if (igFields.username || igFields.name || igFields.profile_picture_url) {
                    if (!igFields.profile_picture_url && igAccountId(p)) {
                        const igPayload = await fetchInstagramUserProfile(igAccountId(p), pageToken, pageName || p.name, savedAvatar);
                        if (igPayload)
                            return igPayload;
                    }
                    return payloadFromIgUserFields(igFields, pageName || p.name, savedAvatar);
                }
            }
            const igId = linkedIgId || (p.id === fbPageId ? igBusinessId : '');
            if (igId) {
                const igPayload = await fetchInstagramUserProfile(igId, pageToken, pageName || p.name, savedAvatar);
                if (igPayload)
                    return igPayload;
            }
        }
    }
    if (igBusinessId) {
        const token = pageTokenForInstagram(pages, igBusinessId, fbPageId, userToken);
        const igPayload = await fetchInstagramUserProfile(igBusinessId, token, pageName, savedAvatar);
        if (igPayload)
            return igPayload;
    }
    if (igUsername) {
        const token = pageTokenForInstagram(pages, igBusinessId, fbPageId, userToken);
        if (igBusinessId) {
            const igPayload = await fetchInstagramUserProfile(igBusinessId, token, igUsername, savedAvatar);
            if (igPayload)
                return igPayload;
        }
        const label = igUsername.replace(/^@/, '');
        return {
            name: igUsername.startsWith('@') ? igUsername : `@${igUsername}`,
            about: 'Cuenta Instagram conectada',
            avatar: resolveInstagramAvatar(savedAvatar, label),
            phoneNumber: '',
            address: '',
            description: '',
            email: '',
            websites: [],
            vertical: '',
        };
    }
    if (pageName) {
        return {
            name: pageName,
            about: 'Cuenta conectada; actualiza para ver el @ de Instagram.',
            avatar: resolveInstagramAvatar(savedAvatar, pageName),
            phoneNumber: '',
            address: '',
            description: '',
            email: '',
            websites: [],
            vertical: '',
        };
    }
    return {
        name: 'Instagram / Meta',
        about: 'Token guardado; reconecta con OAuth para enlazar página e Instagram Business.',
        avatar: resolveInstagramAvatar(savedAvatar, 'IG'),
        phoneNumber: '',
        address: '',
        description: '',
        email: '',
        websites: [],
        vertical: '',
    };
}
/**
 * Perfil para Messenger: identidad de la **página** (foto azul / nombre de página), no la cuenta IG Business.
 */
async function buildMetaMessengerProfilePayload(companyId, slotId = 'slot-1') {
    const userToken = ((await SettingsModel.get('messenger_user_access_token', companyId, slotId)) || '').trim();
    if (!userToken)
        return null;
    const pageName = ((await SettingsModel.get('messenger_page_name', companyId, slotId)) || '').trim();
    const fbPageId = ((await SettingsModel.get('messenger_facebook_page_id', companyId, slotId)) || '').trim();
    const pages = await fetchManagedPages(userToken);
    if (pages.length > 0) {
        const ordered = [...pages].sort((a, b) => scorePageForSelection(b, fbPageId, '') - scorePageForSelection(a, fbPageId, ''));
        for (const p of ordered) {
            const pageToken = (p.access_token || '').trim();
            if (!pageToken)
                continue;
            const pagePayload = await fetchFacebookPageProfile(p.id, pageToken, pageName || p.name);
            if (pagePayload)
                return pagePayload;
        }
    }
    if (fbPageId) {
        const pagePayload = await fetchFacebookPageProfile(fbPageId, userToken, pageName);
        if (pagePayload)
            return pagePayload;
    }
    const savedAvatar = (await SettingsModel.get('messenger_page_avatar', companyId, slotId)) || '';
    if (pageName) {
        return {
            name: pageName,
            about: 'Página de Messenger activa.',
            avatar: savedAvatar || avatarFallback(pageName, '0084FF'),
            phoneNumber: '',
            address: '',
            description: '',
            email: '',
            websites: [],
            vertical: '',
        };
    }
    return {
        name: 'Messenger',
        about: 'Token guardado; enlaza la página de Facebook para ver nombre y foto.',
        avatar: avatarFallback('Messenger', '0084FF'),
        phoneNumber: '',
        address: '',
        description: '',
        email: '',
        websites: [],
        vertical: '',
    };
}
async function buildTelegramBotProfilePayload(companyId, slotId = 'slot-1') {
    const [botUsername, botName] = await Promise.all([
        SettingsModel.get('telegram_bot_username', companyId, slotId),
        SettingsModel.get('telegram_bot_name', companyId, slotId),
    ]);
    const u = String(botUsername || '').trim();
    const n = String(botName || '').trim();
    if (!u && !n)
        return null;
    const display = u ? `@${u}` : n || 'Telegram Bot';
    return {
        name: display,
        about: 'Bot Telegram conectado',
        avatar: avatarFallback(u ? `@${u}` : display, '26A5E4'),
        phoneNumber: '',
        address: '',
        description: '',
        email: '',
        websites: [],
        vertical: '',
    };
}
async function buildTwilioProfilePayload(companyId, slotId = 'slot-1') {
    const phone = await SettingsModel.get('twilio_phone_number', companyId, slotId);
    if (!phone)
        return null;
    return {
        name: 'SMS / Twilio',
        about: 'Twilio conectado',
        avatar: avatarFallback('SMS', 'F22F46'),
        phoneNumber: String(phone).trim(),
        address: '',
        description: '',
        email: '',
        websites: [],
        vertical: '',
    };
}
/**
 * Perfil según canal: WhatsApp (Meta) o Email (Gmail API getProfile).
 */
export const getBotProfile = async (req, res) => {
    const slotId = req.slotId || 'slot-1';
    const companyId = req.user?.company_id;
    const channel = String(req.query.channel || 'whatsapp').toLowerCase();
    if (!companyId) {
        res.status(401).json({ error: 'Contexto de empresa no encontrado' });
        return;
    }
    const apiPublic = (process.env.API_PUBLIC_URL || '').trim().replace(/\/$/, '') ||
        `${req.protocol}://${req.get('host')}`;
    if (channel === 'email') {
        try {
            if (String(req.query.refresh || '') === 'true') {
                profileCache.delete(`${companyId}:${slotId}:email`);
            }
            const hit = cacheGet('email', companyId, slotId);
            if (hit) {
                res.json(hit);
                return;
            }
            const hasToken = await hasGmailRefreshToken(companyId, slotId);
            if (!hasToken) {
                res.status(404).json({ error: 'Gmail no conectado o token inválido', connected: false, channel: 'email' });
                return;
            }
            let emailAddr = await getGmailAccountEmailAddress(companyId, slotId);
            if (!emailAddr) {
                emailAddr = (await SettingsModel.get('gmail_account_email', companyId, slotId))?.trim() || '';
            }
            if (emailAddr) {
                await SettingsModel.set('gmail_account_email', emailAddr, 'Gmail account email', companyId, slotId);
            }
            const displayName = emailAddr || 'Gmail conectado';
            const localPart = emailAddr.includes('@') ? emailAddr.split('@')[0] : 'gmail';
            const payload = {
                name: displayName,
                about: emailAddr
                    ? 'Cuenta Gmail conectada al CRM'
                    : 'Token OAuth guardado. Activa Gmail API en Google Cloud y pulsa actualizar.',
                avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(localPart)}&background=EA4335&color=fff`,
                phoneNumber: '',
                address: '',
                description: '',
                email: emailAddr || '',
                websites: [],
                vertical: '',
                channel: 'email',
                id: emailAddr || 'gmail',
                connected: true,
            };
            cacheSet('email', payload, companyId, slotId);
            res.json(payload);
        }
        catch (error) {
            logger.error('Error al obtener perfil Gmail:', error.message);
            res.status(500).json({ error: 'Error al obtener perfil Gmail', connected: false });
        }
        return;
    }
    if (channel === 'instagram' || channel === 'messenger') {
        try {
            const cacheKey = channel === 'messenger' ? META_MESSENGER_PROFILE_CACHE_KEY : META_IG_PROFILE_CACHE_KEY;
            if (req.query.refresh === 'true') {
                profileCache.delete(`${companyId}:${slotId}:${cacheKey}`);
            }
            const hit = cacheGet(cacheKey, companyId, slotId);
            if (hit) {
                if (channel === 'instagram') {
                    const savedAvatar = String((await SettingsModel.get('instagram_page_avatar', companyId, slotId)) || '').trim();
                    res.json({ ...applySavedInstagramAvatar(hit, savedAvatar), channel });
                    return;
                }
                res.json({ ...hit, channel });
                return;
            }
            const base = channel === 'messenger'
                ? await buildMetaMessengerProfilePayload(companyId, slotId)
                : await buildMetaInstagramProfilePayload(companyId, slotId);
            if (!base) {
                res.json({
                    connected: false,
                    channel,
                    name: channel === 'instagram' ? 'Instagram' : 'Messenger',
                    about: 'Cuenta no conectada',
                    avatar: avatarFallback(channel === 'instagram' ? 'IG' : 'MSG', channel === 'instagram' ? 'E4405F' : '0084FF')
                });
                return;
            }
            if (channel === 'instagram') {
                const savedAvatar = String((await SettingsModel.get('instagram_page_avatar', companyId, slotId)) || '').trim();
                const merged = applySavedInstagramAvatar(base, savedAvatar);
                const avatar = String(merged.avatar || '').trim();
                if (avatar.startsWith('http') && !avatar.includes('ui-avatars.com')) {
                    await SettingsModel.set('instagram_page_avatar', avatar, 'Instagram page avatar', companyId, slotId);
                }
                cacheSet(cacheKey, merged, companyId, slotId);
                res.json({ ...merged, channel, id: merged.phoneNumber || merged.id || '' });
                return;
            }
            cacheSet(cacheKey, base, companyId, slotId);
            res.json({ ...base, channel, id: base.phoneNumber || base.id || '' });
        }
        catch (error) {
            logger.error('Error al obtener perfil Instagram/Messenger:', error.message);
            res.status(500).json({ error: 'Error al obtener perfil Instagram/Messenger' });
        }
        return;
    }
    if (channel === 'telegram') {
        try {
            if (req.query.refresh === 'true') {
                profileCache.delete(`${companyId}:${slotId}:telegram`);
            }
            const hit = cacheGet('telegram', companyId, slotId);
            if (hit && req.query.refresh !== 'true') {
                res.json({ ...hit, channel: 'telegram' });
                return;
            }
            const base = await buildTelegramBotProfilePayload(companyId, slotId);
            if (!base) {
                res.json({
                    connected: false,
                    channel: 'telegram',
                    name: 'Telegram Bot',
                    about: 'Bot no conectado',
                    avatar: avatarFallback('TG', '26A5E4')
                });
                return;
            }
            // La <img> del CRM no envía JWT: el avatar debe llevar company/slot en la URL.
            const avatarQs = new URLSearchParams({
                companyId: String(companyId),
                slotId: String(slotId || 'slot-1'),
            });
            const payload = {
                ...base,
                avatar: `${apiPublic}/api/telegram/bot/avatar?${avatarQs.toString()}`,
                id: base.name,
            };
            cacheSet('telegram', payload, companyId, slotId);
            res.json({ ...payload, channel: 'telegram' });
        }
        catch (error) {
            logger.error('Error al obtener perfil Telegram:', error.message);
            res.status(500).json({ error: 'Error al obtener perfil Telegram' });
        }
        return;
    }
    if (channel === 'sms') {
        try {
            const hit = cacheGet('sms', companyId, slotId);
            if (hit) {
                res.json({ ...hit, channel: 'sms' });
                return;
            }
            const base = await buildTwilioProfilePayload(companyId, slotId);
            if (!base) {
                res.status(404).json({ error: 'Twilio no conectado' });
                return;
            }
            cacheSet('sms', base, companyId, slotId);
            res.json({ ...base, channel: 'sms', id: base.phoneNumber });
        }
        catch (error) {
            logger.error('Error al obtener perfil Twilio:', error.message);
            res.status(500).json({ error: 'Error al obtener perfil Twilio' });
        }
        return;
    }
    if (channel === 'tiktok') {
        try {
            if (String(req.query.refresh || '') === 'true') {
                profileCache.delete(`${companyId}:${slotId}:tiktok`);
            }
            const hit = cacheGet('tiktok', companyId, slotId);
            if (hit) {
                res.json({ ...hit, channel: 'tiktok' });
                return;
            }
            const { getFreshTikTokConnection, fetchTikTokUserInfo, ensureTikTokAccessToken, TIKTOK_SETTINGS } = await import('../services/tiktokService.js');
            let conn = await getFreshTikTokConnection(companyId, slotId);
            if (!conn.connected) {
                res.json({
                    connected: false,
                    channel: 'tiktok',
                    name: 'TikTok',
                    about: conn.refreshError || 'Cuenta no conectada',
                    avatar: avatarFallback('TT', 'FE2C55'),
                    status: conn.needsReconnect ? 'Reconectar' : 'Sin conexión',
                });
                return;
            }
            // Si falta nombre/avatar, intentar refrescar desde API (scope user.info.basic)
            if (!conn.displayName || !conn.avatarUrl) {
                try {
                    const ensured = await ensureTikTokAccessToken(companyId, slotId);
                    if (ensured.ok) {
                        const profile = await fetchTikTokUserInfo(ensured.accessToken);
                        if (profile.displayName) {
                            await SettingsModel.set(TIKTOK_SETTINGS.displayName, profile.displayName, 'TikTok display name', companyId, slotId);
                        }
                        if (profile.avatarUrl) {
                            await SettingsModel.set(TIKTOK_SETTINGS.avatarUrl, profile.avatarUrl, 'TikTok avatar', companyId, slotId);
                        }
                        if (profile.displayName || profile.avatarUrl) {
                            conn = await getFreshTikTokConnection(companyId, slotId);
                        }
                    }
                }
                catch (e) {
                    logger.warn('TikTok profile refresh', e?.message || e);
                }
            }
            const name = conn.displayName ||
                (await SettingsModel.get(TIKTOK_SETTINGS.openId, companyId, slotId)) ||
                'TikTok conectado';
            const avatar = conn.avatarUrl ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(String(name).slice(0, 24))}&background=FE2C55&color=fff`;
            const payload = {
                connected: true,
                channel: 'tiktok',
                name: String(name),
                about: 'Login Kit OK · Inbox NO activo (falta Business Messaging)',
                avatar,
                id: conn.openId || 'tiktok',
                status: 'Conectado (sin mensajería)',
            };
            cacheSet('tiktok', payload, companyId, slotId);
            res.json(payload);
        }
        catch (error) {
            logger.error('Error al obtener perfil TikTok:', error.message);
            res.status(500).json({ error: 'Error al obtener perfil TikTok', connected: false });
        }
        return;
    }
    if (channel !== 'whatsapp') {
        res.status(404).json({ error: `Perfil no disponible para canal '${channel}'` });
        return;
    }
    try {
        const whatsappDisabled = (await SettingsModel.get('whatsapp_disabled', companyId, slotId)) ?? 'true';
        if (whatsappDisabled === 'true') {
            const channels = await ChannelModel.findAll(companyId, slotId);
            const hasActiveChannel = channels.some(c => c.type === 'whatsapp' && c.status === 'active');
            if (hasActiveChannel) {
                logger.info('Auto-habilitando WhatsApp al detectar canal activo pero deshabilitado en settings');
                await SettingsModel.set('whatsapp_disabled', 'false', 'Autocorregido por detección de canal activo', companyId, slotId);
            }
            else {
                res.json({
                    connected: false,
                    channel: 'whatsapp',
                    name: 'WhatsApp',
                    about: 'Sin cuenta conectada',
                    avatar: avatarFallback('WA', '00a884'),
                    phoneNumber: ''
                });
                return;
            }
        }
        const hit = cacheGet('whatsapp', companyId, slotId);
        if (hit) {
            res.json(hit);
            return;
        }
        let whatsappService;
        try {
            whatsappService = await getWhatsAppService(companyId, slotId);
        }
        catch (err) {
            // Si no hay canal configurado, devolvemos estado desconectado en lugar de fallar con 500
            res.json({
                connected: false,
                channel: 'whatsapp',
                name: 'WhatsApp',
                about: 'Sin cuenta conectada',
                avatar: avatarFallback('WA', '00a884'),
                phoneNumber: ''
            });
            return;
        }
        const channels = await ChannelModel.findAll(companyId, slotId);
        const whatsappChannel = channels.find(c => c.type === 'whatsapp');
        if (whatsappChannel && whatsappChannel.external_id === 'pending_id') {
            try {
                const { default: axios } = await import('axios');
                const meUrl = `https://graph.facebook.com/v21.0/me?fields=whatsapp_business_accounts&access_token=${whatsappChannel.access_token}`;
                const meR = await axios.get(meUrl);
                const wabaIds = [];
                if (meR.data?.whatsapp_business_accounts?.data) {
                    meR.data.whatsapp_business_accounts.data.forEach((acc) => wabaIds.push(acc.id));
                }
                let resolved = false;
                for (const wabaId of wabaIds) {
                    const phonesUrl = `https://graph.facebook.com/v21.0/${wabaId}/phone_numbers?access_token=${whatsappChannel.access_token}`;
                    const phonesR = await axios.get(phonesUrl);
                    const firstPhone = phonesR.data?.data?.[0];
                    if (firstPhone && firstPhone.id) {
                        const realPhoneId = firstPhone.id;
                        const displayPhone = String(firstPhone.display_phone_number || '').trim();
                        let verifiedName = String(firstPhone.verified_name || '').trim();
                        if (!verifiedName || verifiedName === 'WhatsApp Business') {
                            const appUrl = `https://graph.facebook.com/v21.0/1868394237179539?fields=name&access_token=${whatsappChannel.access_token}`;
                            const appR = await axios.get(appUrl).catch(() => null);
                            if (appR?.data?.name)
                                verifiedName = appR.data.name;
                        }
                        if (!verifiedName)
                            verifiedName = 'Iconos';
                        const { query } = await import('../config/database.js');
                        await query('UPDATE channels SET external_id = $1, name = $2, updated_at = NOW() WHERE id = $3', [realPhoneId, verifiedName, whatsappChannel.id]);
                        logger.info('Canal WhatsApp resuelto con éxito desde /me', { realPhoneId });
                        invalidateBotProfileCache('whatsapp', slotId, companyId);
                        res.json({
                            name: verifiedName,
                            about: 'Cuenta vinculada (Sincronizada)',
                            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(verifiedName)}&background=00a884&color=fff`,
                            phoneNumber: displayPhone,
                            address: '',
                            description: '',
                            email: '',
                            websites: [],
                            vertical: '',
                            connected: true,
                            channel: 'whatsapp',
                            id: displayPhone,
                        });
                        resolved = true;
                        break;
                    }
                }
                if (resolved)
                    return;
            }
            catch (err) {
                logger.warn('Fallo en búsqueda profunda de IDs', { error: err.response?.data || err.message });
            }
        }
        const phoneDetails = await whatsappService.getPhoneNumberDetails();
        let profileData = null;
        try {
            profileData = await whatsappService.getBusinessProfile();
        }
        catch (e) {
            logger.warn('WhatsApp business profile falló; usando fallback');
            profileData = null;
        }
        const displayPhone = String(phoneDetails?.display_phone_number || '').trim();
        const verifiedName = String(phoneDetails?.verified_name || '').trim();
        const profile = profileData?.data?.[0] || {};
        const payload = {
            name: verifiedName || profile.name || displayPhone || 'WhatsApp Business',
            about: profile.about || 'Disponible',
            avatar: profile.profile_picture_url ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(verifiedName || 'WA')}&background=00a884&color=fff&size=128`,
            phoneNumber: displayPhone || 'Número no disponible',
            address: profile.address || '',
            description: profile.description || '',
            email: profile.email || '',
            websites: profile.websites || [],
            vertical: profile.vertical || '',
            connected: true,
            channel: 'whatsapp',
            id: displayPhone || whatsappChannel?.id || '',
        };
        cacheSet('whatsapp', payload, companyId, slotId);
        res.json(payload);
    }
    catch (error) {
        const metaMsg = error?.response?.data?.error?.message || error?.message || 'Error desconocido';
        logger.error('Error crítico al obtener perfil del bot:', metaMsg);
        res.status(500).json({ error: 'Error al obtener perfil del bot', details: metaMsg });
    }
};
//# sourceMappingURL=botController.js.map