import crypto from 'crypto';
import axios from 'axios';
import { SettingsModel } from '../models/Settings.js';
import { logger } from '../utils/logger.js';
import { getGmailAccountEmailAddress } from '../services/gmailService.js';
const DEFAULT_GMAIL_REDIRECT_URI = (process.env.API_PUBLIC_URL || 'http://localhost:8080').replace(/\/$/, '') +
    '/api/public/gmail/oauth/callback';
const DEFAULT_GMAIL_SCOPES = 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.modify';
const GOOGLE_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const pendingOAuthStates = new Map();
function cleanupPendingStates() {
    const now = Date.now();
    for (const [k, v] of pendingOAuthStates) {
        if (v.exp < now)
            pendingOAuthStates.delete(k);
    }
}
function normalizeScopes(raw) {
    return String(raw || '')
        .split(/[\s\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .join(' ');
}
function frontendBase() {
    return (process.env.FRONTEND_ORIGIN ||
        process.env.FRONTEND_URL ||
        'https://apli-chats.web.app').replace(/\/$/, '');
}
function frontendSuccessUrl() {
    return `${frontendBase()}/?gmail_connected=1&settings_tab=integrations&integrationSelectedKey=email`;
}
function frontendErrorUrl(code, detail) {
    const q = new URLSearchParams({
        gmail_error: '1',
        settings_tab: 'integrations',
        integrationSelectedKey: 'email',
        reason: code,
    });
    if (detail)
        q.set('detail', detail.slice(0, 300));
    return `${frontendBase()}/?${q.toString()}`;
}
async function loadGmailSetting(key, companyId, slotId = 'slot-1') {
    const envMap = {
        gmail_client_id: process.env.GMAIL_CLIENT_ID,
        gmail_client_secret: process.env.GMAIL_CLIENT_SECRET,
        gmail_redirect_uri: process.env.GMAIL_REDIRECT_URI,
        gmail_scopes: process.env.GMAIL_SCOPES,
    };
    if (companyId) {
        const scoped = await SettingsModel.get(key, companyId, slotId);
        if (scoped?.trim())
            return scoped.trim();
    }
    const global = await SettingsModel.get(key);
    if (global?.trim())
        return global.trim();
    return String(envMap[key] || '').trim();
}
/**
 * GET /api/gmail/oauth/login — redirige a la pantalla de consentimiento de Google.
 */
export const gmailOAuthLogin = async (req, res) => {
    try {
        const companyId = String(req.user?.company_id || '').trim();
        const slotId = String(req.slotId || req.query.slotId || 'slot-1').trim() || 'slot-1';
        const [clientId, redirectUri, scopes] = await Promise.all([
            loadGmailSetting('gmail_client_id', companyId || undefined, slotId),
            loadGmailSetting('gmail_redirect_uri', companyId || undefined, slotId),
            loadGmailSetting('gmail_scopes', companyId || undefined, slotId),
        ]);
        const cid = String(clientId || '').trim();
        if (!cid) {
            res.redirect(302, frontendErrorUrl('missing_client_id'));
            return;
        }
        if (!companyId) {
            res.redirect(302, frontendErrorUrl('missing_company'));
            return;
        }
        const redir = String(redirectUri || '').trim() || DEFAULT_GMAIL_REDIRECT_URI;
        const scope = normalizeScopes(scopes || DEFAULT_GMAIL_SCOPES);
        cleanupPendingStates();
        const nonce = crypto.randomBytes(24).toString('hex');
        const state = `${companyId}|${slotId}|${nonce}`;
        pendingOAuthStates.set(state, {
            exp: Date.now() + OAUTH_STATE_TTL_MS,
            companyId,
            slotId,
        });
        const params = new URLSearchParams({
            client_id: cid,
            redirect_uri: redir,
            response_type: 'code',
            scope,
            access_type: 'offline',
            prompt: 'consent',
            include_granted_scopes: 'true',
            state,
        });
        const url = `${GOOGLE_AUTH}?${params.toString()}`;
        logger.info('Gmail OAuth: redirigiendo a Google', { companyId, slotId, redirectUri: redir });
        res.redirect(302, url);
    }
    catch (e) {
        logger.error('Gmail OAuth login', e);
        res.redirect(302, frontendErrorUrl('login_failed'));
    }
};
/**
 * GET /api/public/gmail/oauth/callback — intercambia code por tokens y guarda refresh_token.
 */
export const gmailOAuthCallback = async (req, res) => {
    try {
        const qErr = String(req.query.error || '').trim();
        if (qErr) {
            logger.warn('Gmail OAuth callback error from Google', { error: qErr });
            res.redirect(302, frontendErrorUrl(qErr === 'access_denied' ? 'access_denied' : 'google_error', qErr));
            return;
        }
        const code = String(req.query.code || '').trim();
        const state = String(req.query.state || '').trim();
        if (!code || !state) {
            res.redirect(302, frontendErrorUrl('missing_code'));
            return;
        }
        cleanupPendingStates();
        let companyId = '';
        let slotId = 'slot-1';
        const pending = pendingOAuthStates.get(state);
        if (pending && pending.exp >= Date.now()) {
            companyId = pending.companyId;
            slotId = pending.slotId;
            pendingOAuthStates.delete(state);
        }
        else {
            // Fallback: state = companyId|slotId|nonce (si el Map se perdió entre instancias)
            const parts = state.split('|');
            if (parts.length >= 3 && parts[0]) {
                companyId = parts[0];
                slotId = parts[1] || 'slot-1';
            }
            else {
                res.redirect(302, frontendErrorUrl('invalid_state'));
                return;
            }
        }
        const [clientId, clientSecret, redirectUri] = await Promise.all([
            loadGmailSetting('gmail_client_id', companyId, slotId),
            loadGmailSetting('gmail_client_secret', companyId, slotId),
            loadGmailSetting('gmail_redirect_uri', companyId, slotId),
        ]);
        const cid = String(clientId || '').trim();
        const secret = String(clientSecret || '').trim();
        const redir = String(redirectUri || '').trim() || DEFAULT_GMAIL_REDIRECT_URI;
        if (!cid || !secret) {
            res.redirect(302, frontendErrorUrl('missing_credentials'));
            return;
        }
        const body = new URLSearchParams({
            code,
            client_id: cid,
            client_secret: secret,
            redirect_uri: redir,
            grant_type: 'authorization_code',
        });
        const { data } = await axios.post(GOOGLE_TOKEN, body.toString(), {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        });
        const refresh = String(data.refresh_token || '').trim();
        if (!refresh) {
            logger.warn('Gmail OAuth: respuesta sin refresh_token (prueba de nuevo con prompt=consent o revoca acceso en Google)');
            res.redirect(302, frontendErrorUrl('no_refresh_token'));
            return;
        }
        await SettingsModel.set('gmail_refresh_token', refresh, 'Gmail OAuth Refresh Token', companyId, slotId);
        try {
            const emailAddr = await getGmailAccountEmailAddress(companyId, slotId);
            if (emailAddr) {
                await SettingsModel.set('gmail_account_email', emailAddr, 'Gmail account email', companyId, slotId);
            }
        }
        catch (profileErr) {
            logger.warn('Gmail OAuth: no se pudo leer email de la cuenta', {
                err: profileErr instanceof Error ? profileErr.message : String(profileErr),
            });
        }
        try {
            const { invalidateIntegStatusCache } = await import('./integrationsController.js');
            const { invalidateBotProfileCache } = await import('./botController.js');
            invalidateIntegStatusCache(companyId, slotId);
            invalidateBotProfileCache('email', slotId, companyId);
        }
        catch {
            /* ignore cache invalidate */
        }
        logger.info('Gmail OAuth: refresh_token guardado', { companyId, slotId });
        res.redirect(302, frontendSuccessUrl());
    }
    catch (e) {
        const apiMsg = e?.response?.data?.error_description || e?.response?.data?.error || e?.message || String(e);
        logger.error('Gmail OAuth callback', { apiMsg, data: e?.response?.data });
        res.redirect(302, frontendErrorUrl('token_exchange_failed', apiMsg));
    }
};
