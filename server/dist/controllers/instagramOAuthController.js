import axios from 'axios';
import { SettingsModel } from '../models/Settings.js';
import { logger } from '../utils/logger.js';
import { loadMetaCredentialsFromDb, getMetaAppId, getMetaAppSecret, saveMetaCredentialsToDb, } from '../config/metaCredentials.js';
import { invalidateBotProfileCache } from './botController.js';
import { invalidateIntegStatusCache } from './integrationsController.js';
import { ensureMetaMessagingWebhooks, ensureInstagramPageSubscribed, syncInstagramInbox, getMetaPageAccessToken, fetchInstagramContactProfile, validateInstagramAccessToken, invalidateInstagramMetaCaches, ensureInstagramTokenValid, refreshInstagramTokenIfDue, parseMetaTokenExpiryFromError, reconcileInstagramExpiryMetadata, } from '../services/instagramMessagingService.js';
import { UserModel } from '../models/User.js';
import { query } from '../config/database.js';
import { INSTAGRAM_OAUTH_SCOPES, getMetaBusinessLoginConfigId, getMetaBusinessPortfolioId } from '../config/metaOAuthScopes.js';
import { exchangeLongLivedMetaToken, exchangeMetaOAuthCode } from '../services/metaOAuthExchange.js';
const GRAPH = 'https://graph.facebook.com/v21.0';
const DIALOG = 'https://www.facebook.com/v21.0/dialog/oauth';
/** Page subscribed_apps: no usar `comments` (Meta lo rechaza). */
const IG_PAGE_SUBSCRIBED_FIELDS = 'messages,messaging_postbacks,message_echoes,message_deliveries,message_reads,standby,feed';
const SETTINGS = {
    userToken: 'instagram_user_access_token',
    expiresAt: 'instagram_token_expires_at',
    fbPageId: 'instagram_facebook_page_id',
    pageAccessToken: 'instagram_page_access_token',
    igBusinessId: 'instagram_business_account_id',
    pageName: 'instagram_page_name',
    updatedAt: 'instagram_updated_at',
};
async function persistInstagramBusinessUsername(igBusinessId, accessToken, companyId, slotId = 'slot-1') {
    try {
        const { data } = await axios.get(`${GRAPH}/${igBusinessId}`, { params: { fields: 'username,profile_picture_url', access_token: accessToken } });
        const username = String(data?.username || '').trim();
        if (username) {
            await SettingsModel.set('instagram_business_username', username, 'Instagram @username', companyId, slotId);
        }
        if (data?.profile_picture_url) {
            await SettingsModel.set('instagram_page_avatar', data.profile_picture_url, 'Instagram page avatar', companyId, slotId);
        }
    }
    catch (e) {
        logger.warn('No se pudo guardar username de Instagram', e);
    }
}
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
async function savePendingState(state) {
    const expires = new Date(Date.now() + OAUTH_STATE_TTL_MS);
    await query('INSERT INTO temp_oauth_states (state, expires) VALUES ($1, $2)', [state, expires]);
}
async function getPopPendingState(state) {
    const res = await query('DELETE FROM temp_oauth_states WHERE state = $1 AND expires > NOW() RETURNING state', [state]);
    return res.rows.length > 0;
}
function apiBaseUrl(req) {
    const force = process.env.API_PUBLIC_URL?.trim();
    if (force)
        return force.replace(/\/$/, '');
    const host = req.get('host') || `localhost:${process.env.PORT || 8080}`;
    const proto = req.protocol || 'http';
    return `${proto}://${host}`;
}
function frontBaseUrl() {
    return (process.env.FRONTEND_URL || 'https://nudo-crm.web.app').replace(/\/$/, '');
}
function redirectUriFromReq(req) {
    return `${apiBaseUrl(req)}/api/instagram/oauth/callback`;
}
export const saveMetaCredentials = async (req, res) => {
    try {
        const { metaAppId, metaAppSecret } = req.body;
        await saveMetaCredentialsToDb(metaAppId, metaAppSecret);
        res.json({ success: true });
    }
    catch (e) {
        res.status(400).json({ error: e.message });
    }
};
export const getMeta = async (req, res) => {
    try {
        await loadMetaCredentialsFromDb();
        const appId = getMetaAppId();
        const hasAppSecret = Boolean(getMetaAppSecret());
        res.json({
            appId,
            hasAppSecret,
            oauthConfigured: Boolean(appId && hasAppSecret),
            businessLoginConfigId: getMetaBusinessLoginConfigId(),
            businessPortfolioId: getMetaBusinessPortfolioId(),
            oauthMode: getMetaBusinessLoginConfigId() ? 'business_login_config' : 'scope_list',
        });
    }
    catch (e) {
        logger.error('getMeta', e);
        res.status(500).json({ error: 'Error al leer configuración Meta' });
    }
};
export const getStatus = async (req, res) => {
    try {
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        const [token, expiresAt, pageName, igbaId, updatedAt, avatar] = await Promise.all([
            SettingsModel.get(SETTINGS.userToken, companyId, slotId),
            SettingsModel.get(SETTINGS.expiresAt, companyId, slotId),
            SettingsModel.get(SETTINGS.pageName, companyId, slotId),
            SettingsModel.get(SETTINGS.igBusinessId, companyId, slotId),
            SettingsModel.get(SETTINGS.updatedAt, companyId, slotId),
            SettingsModel.get('instagram_page_avatar', companyId, slotId),
        ]);
        const hasToken = Boolean(token?.trim());
        let tokenValid = false;
        let tokenError;
        if (hasToken) {
            await refreshInstagramTokenIfDue(companyId, slotId);
            const tokenCheck = await ensureInstagramTokenValid(companyId, slotId);
            const liveToken = String((await SettingsModel.get(SETTINGS.userToken, companyId, slotId)) || token || '').trim();
            const validation = await validateInstagramAccessToken(liveToken);
            tokenValid = validation.valid;
            tokenError = validation.error || (tokenCheck.ok ? undefined : tokenCheck.error);
        }
        let resolvedExpiresAt;
        if (hasToken && tokenValid) {
            resolvedExpiresAt = await reconcileInstagramExpiryMetadata(companyId, slotId);
        }
        else if (hasToken && !tokenValid) {
            const parsedExpiry = parseMetaTokenExpiryFromError(tokenError);
            if (parsedExpiry) {
                resolvedExpiresAt = parsedExpiry;
                await SettingsModel.set(SETTINGS.expiresAt, parsedExpiry, 'Instagram token expiry (from Meta error)', companyId, slotId);
            }
        }
        res.json({
            connected: hasToken && tokenValid,
            tokenExpired: hasToken && !tokenValid,
            needsReconnect: hasToken && !tokenValid,
            tokenError,
            pageName: pageName || undefined,
            instagramBusinessAccountId: igbaId || undefined,
            expiresAt: resolvedExpiresAt || undefined,
            updatedAt: updatedAt || undefined,
            avatar: avatar || undefined,
        });
    }
    catch (e) {
        logger.error('getStatus instagram', e);
        res.status(500).json({ error: 'Error al leer estado Instagram' });
    }
};
export const saveManualConnection = async (req, res) => {
    try {
        const { userAccessToken, facebookPageId, instagramBusinessAccountId, expiresAtIso, expiresInDays } = req.body;
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        if (!userAccessToken) {
            res.status(400).json({ error: 'userAccessToken requerido' });
            return;
        }
        let expiresAt = '';
        if (expiresAtIso) {
            const d = Date.parse(expiresAtIso);
            if (Number.isFinite(d))
                expiresAt = new Date(d).toISOString();
        }
        else if (Number.isFinite(expiresInDays) && expiresInDays > 0) {
            expiresAt = new Date(Date.now() + expiresInDays * 86400000).toISOString();
        }
        else {
            expiresAt = new Date(Date.now() + DEFAULT_LONG_LIVED_SEC * 1000).toISOString();
        }
        await SettingsModel.set(SETTINGS.userToken, userAccessToken, 'Instagram user access token (manual)', companyId, slotId);
        await SettingsModel.set(SETTINGS.expiresAt, expiresAt, 'Instagram token expiry', companyId, slotId);
        if (facebookPageId)
            await SettingsModel.set(SETTINGS.fbPageId, facebookPageId, 'Instagram FB page id', companyId, slotId);
        if (instagramBusinessAccountId)
            await SettingsModel.set(SETTINGS.igBusinessId, instagramBusinessAccountId, 'Instagram business account id', companyId, slotId);
        await SettingsModel.set(SETTINGS.updatedAt, new Date().toISOString(), 'Instagram connection updated', companyId, slotId);
        invalidateBotProfileCache('instagram', slotId, companyId);
        invalidateIntegStatusCache(companyId, slotId);
        res.json({ success: true });
    }
    catch (e) {
        res.status(500).json({ error: e.message });
    }
};
export const disconnect = async (req, res) => {
    try {
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        logger.info('Iniciando desconexión de Instagram...', { companyId, slotId });
        await SettingsModel.set(SETTINGS.userToken, '', undefined, companyId, slotId);
        await SettingsModel.set(SETTINGS.expiresAt, '', undefined, companyId, slotId);
        await SettingsModel.set(SETTINGS.fbPageId, '', undefined, companyId, slotId);
        await SettingsModel.set(SETTINGS.pageAccessToken, '', undefined, companyId, slotId);
        await SettingsModel.set(SETTINGS.igBusinessId, '', undefined, companyId, slotId);
        await SettingsModel.set(SETTINGS.pageName, '', undefined, companyId, slotId);
        await SettingsModel.set(SETTINGS.updatedAt, '', undefined, companyId, slotId);
        // Conservar instagram_page_avatar y @username para mostrar foto tras desconectar
        invalidateBotProfileCache('instagram', slotId, companyId);
        invalidateIntegStatusCache(companyId, slotId);
        invalidateInstagramMetaCaches(companyId, slotId);
        logger.info('Instagram desconectado correctamente');
        res.json({ success: true, connected: false });
    }
    catch (e) {
        logger.error('Error al desconectar Instagram', e);
        res.json({ success: true, connected: false, warning: 'Limpieza parcial' });
    }
};
const META_SCOPES = INSTAGRAM_OAUTH_SCOPES;
/** Meta long-lived user tokens duran ~60 días si no devuelven expires_in. */
const DEFAULT_LONG_LIVED_SEC = 60 * 24 * 60 * 60;
async function ensureInstagramExpiresAt(companyId, slotId, expiresAt, updatedAt, persistIfMissing = true) {
    const trimmed = String(expiresAt || '').trim();
    if (trimmed) {
        const ms = Date.parse(trimmed);
        if (Number.isFinite(ms))
            return new Date(ms).toISOString();
    }
    if (!persistIfMissing)
        return undefined;
    const baseMs = updatedAt ? Date.parse(updatedAt) : Date.now();
    const fallbackMs = (Number.isFinite(baseMs) ? baseMs : Date.now()) + DEFAULT_LONG_LIVED_SEC * 1000;
    const iso = new Date(fallbackMs).toISOString();
    await SettingsModel.set(SETTINGS.expiresAt, iso, 'Instagram token expiry (estimated)', companyId, slotId);
    return iso;
}
async function persistInstagramAccessToken(accessToken, companyId, slotId, expiresIn) {
    let token = accessToken;
    const longLived = await exchangeLongLivedMetaToken(token);
    token = longLived.accessToken;
    const resolvedExpiresIn = longLived.expiresIn && longLived.expiresIn > 0
        ? longLived.expiresIn
        : expiresIn && expiresIn > 0
            ? expiresIn
            : DEFAULT_LONG_LIVED_SEC;
    const expMs = Date.now() + resolvedExpiresIn * 1000;
    await SettingsModel.set(SETTINGS.expiresAt, new Date(expMs).toISOString(), 'Instagram token expiry', companyId, slotId);
    await SettingsModel.set(SETTINGS.userToken, token, 'Instagram user access token (OAuth)', companyId, slotId);
    try {
        const { data: accounts } = await axios.get(`${GRAPH}/me/accounts`, {
            params: {
                fields: 'id,name,access_token,instagram_business_account{id,username},connected_instagram_account{id,username}',
                limit: 100,
                access_token: token,
            },
        });
        const pages = accounts?.data || [];
        let foundIg = false;
        const existingIgId = String((await SettingsModel.get(SETTINGS.igBusinessId, companyId, slotId)) || '').trim();
        // Priorizar la página cuya IG Business coincide con la cuenta ya guardada (@tabas.corp).
        const ranked = [...pages].sort((a, b) => {
            const aId = String(a.instagram_business_account?.id || '');
            const bId = String(b.instagram_business_account?.id || '');
            const aMatch = existingIgId && aId === existingIgId ? 2 : aId ? 1 : 0;
            const bMatch = existingIgId && bId === existingIgId ? 2 : bId ? 1 : 0;
            return bMatch - aMatch;
        });
        for (const p of ranked) {
            const pageToken = p.access_token || token;
            let igAccount = p.instagram_business_account ||
                p.connected_instagram_account ||
                null;
            if (!igAccount?.id) {
                try {
                    const { data: pInfo } = await axios.get(`${GRAPH}/${p.id}`, {
                        params: {
                            fields: 'name,instagram_business_account{id,username},connected_instagram_account{id,username},picture.type(large)',
                            access_token: pageToken,
                        },
                        validateStatus: () => true,
                    });
                    igAccount =
                        pInfo?.instagram_business_account ||
                            pInfo?.connected_instagram_account ||
                            null;
                    if (igAccount?.id && pInfo?.name) {
                        p.name = pInfo.name;
                    }
                }
                catch {
                    /* ignore page detail errors */
                }
            }
            if (!igAccount?.id)
                continue;
            // Si ya hay IG guardado, no aceptar otra cuenta distinta.
            if (existingIgId && String(igAccount.id) !== existingIgId)
                continue;
            await SettingsModel.set(SETTINGS.igBusinessId, igAccount.id, 'Instagram business account id', companyId, slotId);
            await SettingsModel.set(SETTINGS.fbPageId, p.id, 'Instagram linked FB page id', companyId, slotId);
            await SettingsModel.set(SETTINGS.pageAccessToken, pageToken, 'Instagram page access token', companyId, slotId);
            await SettingsModel.set(SETTINGS.pageName, p.name || '', 'Instagram page name', companyId, slotId);
            await persistInstagramBusinessUsername(igAccount.id, pageToken, companyId, slotId);
            try {
                await axios.post(`${GRAPH}/${p.id}/subscribed_apps`, { subscribed_fields: IG_PAGE_SUBSCRIBED_FIELDS }, { params: { access_token: pageToken }, validateStatus: () => true });
                logger.info('App suscrita exitosamente a la página para Instagram Messaging', { pageId: p.id });
            }
            catch (subErr) {
                logger.warn('Error al suscribir App a la página (IG)', subErr);
            }
            foundIg = true;
            break;
        }
        // No asignar una página sin IG Business (rompe DMs: queda p.ej. "Botica" sin Instagram).
        if (!foundIg) {
            logger.warn('persistInstagramAccessToken: ninguna página con Instagram Business', {
                companyId,
                pages: pages.length,
                existingIgId: existingIgId || undefined,
            });
        }
    }
    catch (ex) {
        logger.warn('No se pudieron resolver páginas para Instagram', ex);
    }
    await SettingsModel.set(SETTINGS.updatedAt, new Date().toISOString(), 'Instagram connection updated', companyId, slotId);
    invalidateBotProfileCache('instagram', slotId, companyId);
    invalidateIntegStatusCache(companyId, slotId);
    invalidateInstagramMetaCaches(companyId, slotId);
    void ensureMetaMessagingWebhooks();
    void ensureInstagramPageSubscribed(companyId, slotId);
}
export const completeOAuthFromCode = async (req, res) => {
    try {
        const code = String(req.body?.code || '').trim();
        if (!code) {
            res.status(400).json({ error: 'code requerido' });
            return;
        }
        const companyId = req.user?.company_id || '';
        const slotId = req.slotId || 'slot-1';
        const redirectUri = String(req.body?.redirectUri || '').trim() || undefined;
        const { accessToken, expiresIn } = await exchangeMetaOAuthCode(code, redirectUri);
        await persistInstagramAccessToken(accessToken, companyId, slotId, expiresIn);
        res.json({ success: true, connected: true });
    }
    catch (e) {
        logger.error('completeOAuthFromCode instagram', e);
        res.status(500).json({ error: e.message || 'Error al completar OAuth de Instagram' });
    }
};
export const startOAuth = async (req, res) => {
    try {
        await loadMetaCredentialsFromDb();
        const clientId = getMetaAppId();
        const secret = getMetaAppSecret();
        if (!clientId || !secret) {
            res.status(400).send('Falta App ID / clave secreta. Guárdalas en el CRM primero.');
            return;
        }
        const slotId = req.slotId || 'slot-1';
        const companyId = req.user?.company_id || '';
        const state = `${Date.now()}-${Math.random().toString(36).slice(2)}|${slotId}|${companyId}`;
        await savePendingState(state);
        const redirect = redirectUriFromReq(req);
        const configId = getMetaBusinessLoginConfigId();
        const params = new URLSearchParams({
            client_id: clientId,
            redirect_uri: redirect,
            state,
            response_type: 'code',
        });
        // Con config_id (Aplichat) Meta usa los permisos de la configuración de negocio.
        // Si además enviamos scope, Facebook suele mostrar solo el subconjunto antiguo.
        if (configId) {
            params.set('config_id', configId);
        }
        else {
            params.set('scope', META_SCOPES);
        }
        res.redirect(302, `${DIALOG}?${params.toString()}`);
    }
    catch (e) {
        logger.error('startOAuth instagram', e);
        res.status(500).send('Error iniciando OAuth');
    }
};
export const oauthCallback = async (req, res) => {
    const errUrl = (reason) => `${frontBaseUrl()}/?integrationSelectedKey=instagram&meta_oauth=error&reason=${encodeURIComponent(reason)}`;
    try {
        const code = String(req.query.code || '').trim();
        const state = String(req.query.state || '').trim();
        if (!code) {
            res.redirect(302, errUrl('missing_code'));
            return;
        }
        const [stateToken, slotId = 'slot-1', companyId = ''] = state.split('|');
        const valid = await getPopPendingState(state);
        if (!valid) {
            logger.warn('Instagram OAuth: State inválido o expirado (se continúa por flexibilidad)');
        }
        await loadMetaCredentialsFromDb();
        const redirect = redirectUriFromReq(req);
        const { accessToken, expiresIn } = await exchangeMetaOAuthCode(code, redirect);
        await persistInstagramAccessToken(accessToken, companyId, slotId, expiresIn);
        res.send(`
      <html>
        <body style="font-family: sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; background: #111; color: white; text-align: center;">
          <div style="padding: 20px; border-radius: 20px; border: 1px solid #E1306C; background: #1a1a1a;">
            <h2 style="color: #E1306C;">¡Instagram Conectado!</h2>
            <p>Actualizando CRM...</p>
            <script>
              if (window.opener) window.opener.postMessage({ type: 'META_OAUTH_SUCCESS' }, '*');
              setTimeout(() => { window.close(); }, 1500);
            </script>
          </div>
        </body>
      </html>
    `);
    }
    catch (e) {
        logger.error('oauthCallback instagram', e);
        res.send('<html><body>Error en la conexión Instagram</body></html>');
    }
};
export const linkAccessToken = async (accessToken, companyId, slotId = 'slot-1') => {
    const cid = String(companyId || '').trim();
    if (!cid) {
        const err = new Error('Empresa no identificada. Vuelve a iniciar sesión e intenta de nuevo.');
        err.statusCode = 401;
        throw err;
    }
    const prevPageId = String((await SettingsModel.get(SETTINGS.fbPageId, cid, slotId)) || '').trim();
    const prevPageToken = String((await SettingsModel.get(SETTINGS.pageAccessToken, cid, slotId)) || '').trim();
    const prevUserToken = String((await SettingsModel.get(SETTINGS.userToken, cid, slotId)) || '').trim();
    const prevIgId = String((await SettingsModel.get(SETTINGS.igBusinessId, cid, slotId)) || '').trim();
    try {
        await persistInstagramAccessToken(accessToken, cid, slotId);
        const igId = String((await SettingsModel.get(SETTINGS.igBusinessId, cid, slotId)) || '').trim();
        const pageId = String((await SettingsModel.get(SETTINGS.fbPageId, cid, slotId)) || '').trim();
        const pageToken = String((await SettingsModel.get(SETTINGS.pageAccessToken, cid, slotId)) || '').trim();
        if (!igId || !pageId || !pageToken) {
            const err = new Error('No se encontró una Página de Facebook vinculada a Instagram profesional (@cuenta Business/Creator). ' +
                'Entra con el Facebook dueño de la Página de @tabas.corp y asegúrate de que Instagram esté vinculado a esa Página en Meta Business Suite.');
            err.statusCode = 400;
            throw err;
        }
        // Verificar que la página realmente puede usar Instagram Messaging (evita guardar "Botica" sin IG).
        const convProbe = await axios.get(`${GRAPH}/${pageId}/conversations`, {
            params: { platform: 'instagram', fields: 'id', limit: 1, access_token: pageToken },
            validateStatus: () => true,
        });
        if (convProbe.status >= 400 || convProbe.data?.error) {
            const err = new Error(convProbe.data?.error?.message ||
                'La Página conectada no tiene Instagram profesional vinculado. Vincula @tabas.corp a tu Página en Meta y vuelve a Reconectar con esa cuenta de Facebook.');
            err.statusCode = 400;
            throw err;
        }
    }
    catch (e) {
        // Restaurar tokens previos si el link nuevo no es usable (no dejar el bot a medias).
        try {
            if (prevUserToken) {
                await SettingsModel.set(SETTINGS.userToken, prevUserToken, 'Instagram user token restored', cid, slotId);
            }
            if (prevPageId) {
                await SettingsModel.set(SETTINGS.fbPageId, prevPageId, 'Instagram page id restored', cid, slotId);
            }
            if (prevPageToken) {
                await SettingsModel.set(SETTINGS.pageAccessToken, prevPageToken, 'Instagram page token restored', cid, slotId);
            }
            if (prevIgId) {
                await SettingsModel.set(SETTINGS.igBusinessId, prevIgId, 'Instagram business id restored', cid, slotId);
            }
            invalidateInstagramMetaCaches(cid, slotId);
        }
        catch {
            /* ignore restore errors */
        }
        logger.error('linkAccessToken instagram', e.message);
        throw e;
    }
};
export const debugConnection = async (req, res) => {
    try {
        const token = await SettingsModel.get(SETTINGS.userToken);
        if (!token) {
            res.status(404).json({ error: 'No hay token configurado' });
            return;
        }
        const { data } = await axios.get(`${GRAPH}/debug_token`, {
            params: { input_token: token, access_token: token }
        });
        res.json(data);
    }
    catch (e) {
        res.status(500).json({ error: e.message });
    }
};
export const syncInstagramInboxHandler = async (req, res) => {
    try {
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        if (!companyId) {
            res.status(400).json({ success: false, error: 'Empresa no identificada' });
            return;
        }
        const result = await syncInstagramInbox(companyId, slotId, true);
        res.json({ success: true, ...result });
    }
    catch (e) {
        res.status(500).json({ success: false, error: e.message || 'Error al sincronizar Instagram' });
    }
};
export const ensureInstagramWebhooksHandler = async (req, res) => {
    try {
        const companyId = req.user?.company_id;
        const slotId = req.slotId || 'slot-1';
        await ensureMetaMessagingWebhooks();
        if (companyId)
            await ensureInstagramPageSubscribed(companyId, slotId);
        res.json({ success: true, message: 'Webhooks de Instagram/Messenger registrados' });
    }
    catch (e) {
        res.status(500).json({ success: false, error: e.message || 'Error al registrar webhooks' });
    }
};
const igAvatarCache = new Map();
const IG_AVATAR_TTL_MS = 10 * 60_000;
export const instagramUserAvatar = async (req, res) => {
    const igsid = String(req.params.userId || '').trim();
    const slotId = String(req.slotId || req.query.slot || 'slot-1');
    const user = await UserModel.findByPhone(igsid, 'instagram', slotId);
    const companyId = String(user?.company_id || '').trim();
    const fallbackName = encodeURIComponent(user?.name || igsid || 'IG');
    const fallback = `https://ui-avatars.com/api/?name=${fallbackName}&background=E4405F&color=fff&size=128`;
    if (!igsid || !companyId) {
        res.redirect(302, fallback);
        return;
    }
    const cacheKey = `${companyId}:${slotId}:${igsid}`;
    const cached = igAvatarCache.get(cacheKey);
    if (cached && Date.now() - cached.at < IG_AVATAR_TTL_MS) {
        res.setHeader('Content-Type', cached.type);
        res.setHeader('Cache-Control', 'public, max-age=600');
        res.status(200).send(cached.buf);
        return;
    }
    try {
        const creds = await getMetaPageAccessToken('instagram', companyId, slotId);
        if (creds) {
            const prof = await fetchInstagramContactProfile(igsid, creds.pageToken);
            if (prof?.avatarUrl) {
                const img = await axios.get(prof.avatarUrl, { responseType: 'arraybuffer', validateStatus: () => true });
                if (img.status < 400 && img.data) {
                    const type = String(img.headers['content-type'] || 'image/jpeg');
                    const buf = Buffer.from(img.data);
                    igAvatarCache.set(cacheKey, { buf, type, at: Date.now() });
                    res.setHeader('Content-Type', type);
                    res.setHeader('Cache-Control', 'public, max-age=600');
                    res.status(200).send(buf);
                    return;
                }
            }
            const username = String(prof?.username || '').trim() || String(user?.name || '').replace(/^@/, '').trim();
            if (username && !/^\d+$/.test(username)) {
                const unavatar = `https://unavatar.io/instagram/${encodeURIComponent(username)}`;
                const img = await axios.get(unavatar, { responseType: 'arraybuffer', validateStatus: () => true, timeout: 8000 });
                if (img.status < 400 && img.data && String(img.headers['content-type'] || '').startsWith('image/')) {
                    const type = String(img.headers['content-type'] || 'image/jpeg');
                    const buf = Buffer.from(img.data);
                    igAvatarCache.set(cacheKey, { buf, type, at: Date.now() });
                    res.setHeader('Content-Type', type);
                    res.setHeader('Cache-Control', 'public, max-age=600');
                    res.status(200).send(buf);
                    return;
                }
            }
        }
    }
    catch (e) {
        logger.warn('instagramUserAvatar', { igsid: igsid.slice(0, 8), error: e?.message || e });
    }
    res.redirect(302, fallback);
};
//# sourceMappingURL=instagramOAuthController.js.map