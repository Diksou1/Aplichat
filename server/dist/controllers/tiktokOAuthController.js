import crypto from 'crypto';
import { SettingsModel } from '../models/Settings.js';
import { logger } from '../utils/logger.js';
import { query } from '../config/database.js';
import { invalidateIntegStatusCache } from './integrationsController.js';
import { invalidateBotProfileCache } from './botController.js';
import { buildTikTokAuthorizeUrl, clearTikTokTokens, exchangeTikTokCode, fetchTikTokUserInfo, getFreshTikTokConnection, getTikTokAppCredentials, getTikTokRedirectUri, getTikTokScopes, persistTikTokTokens, TIKTOK_SETTINGS, listTikTokConversations, } from '../services/tiktokService.js';
import { UserModel } from '../models/User.js';
import { MessageModel } from '../models/Message.js';
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
async function savePendingState(state, companyId, slotId = 'slot-1') {
    const expires = new Date(Date.now() + OAUTH_STATE_TTL_MS);
    try {
        await query(`INSERT INTO temp_oauth_states (state, expires, company_id, slot_id)
       VALUES ($1, $2, $3, $4)`, [state, expires, companyId, slotId]);
    }
    catch {
        await query(`INSERT INTO temp_oauth_states (state, expires, company_id)
       VALUES ($1, $2, $3)`, [state, expires, companyId]);
    }
}
async function getPopPendingState(state) {
    const res = await query('DELETE FROM temp_oauth_states WHERE state = $1 AND expires > NOW() RETURNING state', [state]);
    return res.rows.length > 0;
}
function apiBaseUrl(req) {
    const force = process.env.API_PUBLIC_URL?.trim();
    if (force)
        return force.replace(/\/$/, '');
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    return `${proto}://${host}`.replace(/\/$/, '');
}
function frontendSuccessUrl() {
    const base = String(process.env.FRONTEND_ORIGIN || process.env.FRONTEND_URL || 'https://apli-chats.web.app')
        .trim()
        .replace(/\/$/, '');
    return `${base}/?tiktok_connected=1&integrationSelectedKey=tiktok&settings_tab=integrations`;
}
function frontendErrorUrl(reason, detail) {
    const base = String(process.env.FRONTEND_ORIGIN || process.env.FRONTEND_URL || 'https://apli-chats.web.app')
        .trim()
        .replace(/\/$/, '');
    const q = new URLSearchParams({
        tiktok_error: '1',
        integrationSelectedKey: 'tiktok',
        reason,
    });
    if (detail)
        q.set('detail', detail.slice(0, 300));
    return `${base}/?${q.toString()}`;
}
export const getTikTokMeta = async (req, res) => {
    try {
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        const app = await getTikTokAppCredentials(companyId, slotId);
        res.json({
            oauthConfigured: Boolean(app),
            redirectUri: getTikTokRedirectUri(apiBaseUrl(req)),
            scopes: getTikTokScopes(),
            webhookUrl: `${apiBaseUrl(req)}/api/webhook/tiktok`,
            hasClientKeyOnServer: Boolean(app?.clientKey),
            hasClientSecretOnServer: Boolean(app?.clientSecret),
        });
    }
    catch (e) {
        logger.error('getTikTokMeta', e);
        res.status(500).json({ error: e?.message || 'Error' });
    }
};
export const saveTikTokAppCredentials = async (req, res) => {
    try {
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        if (!companyId) {
            res.status(400).json({ error: 'Empresa no identificada' });
            return;
        }
        const clientKey = String(req.body?.clientKey || '').trim();
        const clientSecret = String(req.body?.clientSecret || '').trim();
        if (!clientKey) {
            res.status(400).json({ error: 'Falta client key' });
            return;
        }
        await SettingsModel.set(TIKTOK_SETTINGS.clientKey, clientKey, 'TikTok client key', companyId, slotId);
        if (clientSecret) {
            await SettingsModel.set(TIKTOK_SETTINGS.clientSecret, clientSecret, 'TikTok client secret', companyId, slotId);
        }
        const businessId = String(req.body?.businessId || '').trim();
        if (businessId) {
            await SettingsModel.set(TIKTOK_SETTINGS.businessId, businessId, 'TikTok business id', companyId, slotId);
        }
        invalidateIntegStatusCache(companyId, slotId);
        res.json({ success: true });
    }
    catch (e) {
        logger.error('saveTikTokAppCredentials', e);
        res.status(500).json({ error: e?.message || 'Error al guardar' });
    }
};
export const getTikTokStatus = async (req, res) => {
    try {
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        if (!companyId) {
            res.status(400).json({ error: 'Empresa no identificada' });
            return;
        }
        const conn = await getFreshTikTokConnection(companyId, slotId);
        const app = await getTikTokAppCredentials(companyId, slotId);
        const businessId = String((await SettingsModel.get(TIKTOK_SETTINGS.businessId, companyId, slotId)) || '').trim();
        res.json({
            ...conn,
            oauthConfigured: Boolean(app),
            needsReconnect: Boolean(conn.needsReconnect),
            businessId: businessId || undefined,
            messagingReady: Boolean(businessId),
            messagingNote: 'Login Kit = cuenta conectada para publicar videos. ' +
                'Los DMs del Business Suite solo llegan al CRM con Business Messaging API aprobada, ' +
                'Business ID guardado y webhook https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api/webhook/tiktok.',
        });
    }
    catch (e) {
        logger.error('getTikTokStatus', e);
        res.status(500).json({ error: e?.message || 'Error' });
    }
};
/** GET /tiktok/oauth/login — inicia OAuth (requiere JWT). */
export const startTikTokOAuth = async (req, res) => {
    try {
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        if (!companyId) {
            res.status(400).json({ error: 'Empresa no identificada' });
            return;
        }
        const app = await getTikTokAppCredentials(companyId, slotId);
        if (!app) {
            res.status(400).json({
                error: 'Configura TIKTOK_CLIENT_KEY y TIKTOK_CLIENT_SECRET (env) o guárdalos en Integraciones → TikTok.',
            });
            return;
        }
        const nonce = crypto.randomBytes(16).toString('hex');
        const state = `${companyId}|${slotId}|${nonce}`;
        await savePendingState(state, companyId, slotId);
        const redirectUri = getTikTokRedirectUri(apiBaseUrl(req));
        const url = buildTikTokAuthorizeUrl({
            clientKey: app.clientKey,
            redirectUri,
            state,
        });
        res.json({ success: true, url, redirectUri });
    }
    catch (e) {
        logger.error('startTikTokOAuth', e);
        res.status(500).json({ error: e?.message || 'Error al iniciar OAuth' });
    }
};
/** GET /tiktok/oauth/callback — público (TikTok redirige aquí). */
export const tiktokOAuthCallback = async (req, res) => {
    try {
        const code = String(req.query.code || '').trim();
        const state = String(req.query.state || '').trim();
        const err = String(req.query.error || req.query.error_description || '').trim();
        if (err) {
            res.redirect(302, frontendErrorUrl('denied', err));
            return;
        }
        if (!code || !state) {
            res.redirect(302, frontendErrorUrl('missing_code'));
            return;
        }
        const okState = await getPopPendingState(state);
        if (!okState) {
            res.redirect(302, frontendErrorUrl('invalid_state'));
            return;
        }
        const [companyId, slotId] = state.split('|');
        if (!companyId || !slotId) {
            res.redirect(302, frontendErrorUrl('bad_state'));
            return;
        }
        const app = await getTikTokAppCredentials(companyId, slotId);
        if (!app) {
            res.redirect(302, frontendErrorUrl('missing_app_creds'));
            return;
        }
        const redirectUri = getTikTokRedirectUri(apiBaseUrl(req));
        const tokens = await exchangeTikTokCode({
            clientKey: app.clientKey,
            clientSecret: app.clientSecret,
            code,
            redirectUri,
        });
        let displayName;
        let avatarUrl;
        try {
            const profile = await fetchTikTokUserInfo(tokens.accessToken);
            displayName = profile.displayName;
            avatarUrl = profile.avatarUrl;
        }
        catch (e) {
            logger.warn('TikTok user info after OAuth', e?.message || e);
        }
        await persistTikTokTokens(companyId, slotId, {
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            expiresIn: tokens.expiresIn,
            openId: tokens.openId,
            displayName,
            avatarUrl,
        });
        invalidateIntegStatusCache(companyId, slotId);
        try {
            invalidateBotProfileCache('all', slotId, companyId);
        }
        catch {
            /* ignore */
        }
        logger.info('TikTok OAuth connected', { companyId, slotId, openId: tokens.openId.slice(0, 8) });
        res.redirect(302, frontendSuccessUrl());
    }
    catch (e) {
        logger.error('tiktokOAuthCallback', e);
        res.redirect(302, frontendErrorUrl('exchange_failed', e?.message || 'error'));
    }
};
export const disconnectTikTok = async (req, res) => {
    try {
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        if (!companyId) {
            res.status(400).json({ error: 'Empresa no identificada' });
            return;
        }
        await clearTikTokTokens(companyId, slotId);
        invalidateIntegStatusCache(companyId, slotId);
        res.json({ success: true });
    }
    catch (e) {
        logger.error('disconnectTikTok', e);
        res.status(500).json({ error: e?.message || 'Error al desconectar' });
    }
};
/** Sincroniza conversaciones TikTok Business Messaging (o explica por qué Login Kit no trae DMs). */
export const syncTikTokInboxHandler = async (req, res) => {
    try {
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        if (!companyId) {
            res.status(400).json({ success: false, error: 'Empresa no identificada' });
            return;
        }
        const listed = await listTikTokConversations({ companyId, slotId, limit: 30 });
        if (listed.ok === false) {
            res.status(400).json({
                success: false,
                imported: 0,
                needsBusinessMessaging: true,
                error: listed.error,
            });
            return;
        }
        let imported = 0;
        for (const conv of listed.conversations) {
            const contactId = String(conv.participantId || conv.id).trim();
            if (!contactId)
                continue;
            const user = await UserModel.findOrCreate({
                phone: contactId,
                name: conv.participantName || undefined,
                channel: 'tiktok',
                company_id: companyId,
                slot_id: slotId,
                is_bot_enabled: true,
            });
            const mid = `tt-sync-${conv.id}`;
            const existing = await MessageModel.findByWhatsAppMessageId(mid, slotId);
            if (existing)
                continue;
            await MessageModel.create({
                user_id: user.id,
                whatsapp_message_id: mid,
                sender: 'user',
                text: '(Conversación TikTok sincronizada)',
                type: 'text',
                status: 'received',
                timestamp: new Date(),
                company_id: companyId,
                slot_id: slotId,
            }, { skipSideEffects: true });
            imported++;
        }
        res.json({
            success: true,
            imported,
            conversations: listed.conversations.length,
        });
    }
    catch (e) {
        logger.error('syncTikTokInboxHandler', e?.message || e);
        res.status(500).json({ success: false, error: e?.message || 'Error al sincronizar TikTok' });
    }
};
//# sourceMappingURL=tiktokOAuthController.js.map