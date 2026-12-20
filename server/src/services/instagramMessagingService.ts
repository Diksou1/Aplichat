import axios from 'axios';
import { SettingsModel } from '../models/Settings.js';
import { UserModel } from '../models/User.js';
import { MessageModel } from '../models/Message.js';
import { query } from '../config/database.js';
import { logger } from '../utils/logger.js';
import { loadMetaCredentialsFromDb, getMetaAppId, getMetaAppSecret } from '../config/metaCredentials.js';
import { exchangeLongLivedMetaToken } from './metaOAuthExchange.js';
import { isUserBlocked } from '../utils/blockedUser.js';

const GRAPH = 'https://graph.facebook.com/v21.0';

/** Campos válidos para POST /{page-id}/subscribed_apps (Page). `comments` NO es válido aquí. */
const IG_PAGE_SUBSCRIBED_FIELDS =
  'messages,messaging_postbacks,message_echoes,message_deliveries,message_reads,standby,feed';
const MS_PAGE_SUBSCRIBED_FIELDS =
  'messages,messaging_postbacks,messaging_optins,message_deliveries,message_reads,standby,feed';

const syncThrottle = new Map<string, number>();
const graphSyncThrottle = new Map<string, number>();
const SYNC_MIN_INTERVAL_MS = 10_000;
const GRAPH_SYNC_MIN_MS = 60_000;
const GRAPH_SYNC_FORCE_MIN_MS = 20_000;
const pageCredsCache = new Map<string, { pageId: string; pageToken: string; expiresAt: number }>();
const PAGE_CREDS_CACHE_TTL_MS = 60 * 60_000;
const tokenValidCache = new Map<string, { ok: boolean; expiresAt: number }>();
const TOKEN_VALID_CACHE_TTL_MS = 30 * 60_000;
/** Renovar token ~14 días antes de que venza (Meta long-lived ~60 días). */
const PROACTIVE_REFRESH_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;
const PROFILE_ENRICH_TTL_MS = 2 * 60 * 60_000;
const profileEnrichCache = new Map<string, number>();

function looksLikeRawId(value: string | null | undefined): boolean {
  const v = String(value || '').trim();
  return !v || /^\d{8,}$/.test(v);
}

export async function fetchInstagramContactProfile(
  senderId: string,
  pageToken: string
): Promise<{ name: string | null; avatarUrl: string | null; username: string | null } | null> {
  const id = String(senderId || '').trim();
  if (!id || !pageToken) return null;

  const fieldSets = [
    'name,username,profile_pic',
    'name,username,profile_picture_url',
    'username,profile_pic',
  ];

  for (const fields of fieldSets) {
    try {
      const { data, status } = await axios.get<Record<string, unknown> & { error?: { message?: string } }>(
        `${GRAPH}/${encodeURIComponent(id)}`,
        { params: { fields, access_token: pageToken }, validateStatus: () => true }
      );
      if (status >= 400 || data?.error) continue;

      const username = String(data.username || '').trim();
      const nameRaw = String(data.name || '').trim();
      const name = nameRaw || (username ? `@${username}` : '') || null;
      const avatarUrl =
        String(data.profile_pic || data.profile_picture_url || '').trim() || null;
      if (name || avatarUrl || username) {
        return { name, avatarUrl, username: username || null };
      }
    } catch {
      // try next field set
    }
  }
  return null;
}

export async function enrichInstagramContactProfile(
  senderId: string,
  companyId: string,
  slotId: string = 'slot-1',
  pageToken?: string,
  hint?: { name?: string; username?: string }
): Promise<void> {
  const id = String(senderId || '').trim();
  if (!id) return;

  const cacheKey = `${companyId}:${slotId}:${id}`;
  const cachedAt = profileEnrichCache.get(cacheKey);
  if (cachedAt && Date.now() - cachedAt < PROFILE_ENRICH_TTL_MS) return;

  const user = await UserModel.findByPhone(id, 'instagram', slotId);
  if (!user) return;

  const needsName = looksLikeRawId(user.name) || looksLikeRawId(user.phone) && !user.name;
  const needsAvatar = !String(user.avatar_url || '').trim();
  if (!needsName && !needsAvatar) return;

  const token = pageToken || (await getMetaPageAccessToken('instagram', companyId, slotId))?.pageToken;
  if (!token) return;

  const prof = await fetchInstagramContactProfile(id, token);
  const updates: { name?: string; avatar_url?: string } = {};

  const hintedName = String(hint?.name || '').trim();
  const hintedUser = String(hint?.username || '').trim();
  const resolvedName =
    prof?.name ||
    hintedName ||
    (hintedUser ? `@${hintedUser.replace(/^@/, '')}` : '') ||
    null;

  if (resolvedName && (looksLikeRawId(user.name) || !String(user.name || '').trim())) {
    updates.name = resolvedName;
  }
  const proxyAvatar = `/api/instagram/user/avatar/${encodeURIComponent(id)}`;
  if (needsAvatar || !String(user.avatar_url || '').includes('/api/instagram/user/avatar/')) {
    updates.avatar_url = proxyAvatar;
  }
  if (prof?.avatarUrl && needsAvatar) {
    updates.avatar_url = proxyAvatar;
  }

  if (Object.keys(updates).length === 0) return;

  if (!updates.avatar_url && needsAvatar) {
    profileEnrichCache.set(cacheKey, Date.now());
  } else {
    profileEnrichCache.set(cacheKey, Date.now());
  }
  await UserModel.update(user.id, updates);
  logger.info('Perfil Instagram contacto actualizado', {
    companyId,
    senderId: id.slice(0, 10),
    name: updates.name,
    hasAvatar: !!updates.avatar_url,
  });
}

async function enrichInstagramContactsNeedingProfile(
  companyId: string,
  slotId: string,
  pageToken: string
): Promise<void> {
  const result = await query(
    `SELECT id, phone, name, avatar_url FROM users
     WHERE channel = 'instagram' AND slot_id = $1
       AND (company_id = $2 OR company_id IS NULL)
       AND (
         avatar_url IS NULL OR avatar_url = ''
         OR name IS NULL OR name = '' OR name = phone OR name ~ '^[0-9]{8,}$'
       )
     ORDER BY last_seen DESC
     LIMIT 40`,
    [slotId, companyId]
  );

  for (const row of result.rows) {
    await enrichInstagramContactProfile(String(row.phone), companyId, slotId, pageToken);
  }
}

async function messageExists(mid: string): Promise<boolean> {
  if (!mid) return false;
  const r = await query('SELECT 1 FROM messages WHERE whatsapp_message_id = $1 LIMIT 1', [mid]);
  return r.rows.length > 0;
}

/** Extrae la fecha real de expiración del mensaje de error de Meta Graph API. */
export function parseMetaTokenExpiryFromError(error?: string): string | undefined {
  const text = String(error || '');
  const m = text.match(
    /expired on [^,]+,\s*(\d{1,2}-[A-Za-z]{3}-\d{2})\s+(\d{2}:\d{2}:\d{2})\s+([A-Z]{2,5})/i
  );
  if (!m) return undefined;
  const parsed = Date.parse(`${m[1]} ${m[2]} ${m[3]}`);
  if (!Number.isFinite(parsed)) return undefined;
  return new Date(parsed).toISOString();
}

/** Meta long-lived user tokens duran ~60 días si no devuelven expires_in. */
const DEFAULT_LONG_LIVED_SEC = 60 * 24 * 60 * 60;

async function persistRefreshedInstagramToken(
  companyId: string,
  slotId: string,
  newToken: string,
  expiresIn?: number,
  reason = 'Instagram token refreshed'
): Promise<void> {
  const resolvedExpiresIn =
    expiresIn && expiresIn > 0 ? expiresIn : DEFAULT_LONG_LIVED_SEC;
  await SettingsModel.set('instagram_user_access_token', newToken, reason, companyId, slotId);
  await SettingsModel.set(
    'instagram_token_expires_at',
    new Date(Date.now() + resolvedExpiresIn * 1000).toISOString(),
    'Instagram token expiry',
    companyId,
    slotId
  );
  pageCredsCache.delete(`instagram:${companyId}:${slotId}`);
  tokenValidCache.set(`${companyId}:${slotId}`, {
    ok: true,
    expiresAt: Date.now() + TOKEN_VALID_CACHE_TTL_MS,
  });
}

/** Corrige fecha de expiración obsoleta cuando el token sigue siendo válido ante Meta. */
export async function reconcileInstagramExpiryMetadata(
  companyId: string,
  slotId: string = 'slot-1'
): Promise<string | undefined> {
  const raw = String(
    (await SettingsModel.get('instagram_token_expires_at', companyId, slotId)) || ''
  ).trim();
  const expMs = raw ? Date.parse(raw) : NaN;
  const stale = !Number.isFinite(expMs) || expMs <= Date.now();

  if (stale) {
    await refreshInstagramTokenIfDue(companyId, slotId);
  }

  const afterRefresh = String(
    (await SettingsModel.get('instagram_token_expires_at', companyId, slotId)) || ''
  ).trim();
  const afterMs = afterRefresh ? Date.parse(afterRefresh) : NaN;
  if (Number.isFinite(afterMs) && afterMs > Date.now()) {
    return new Date(afterMs).toISOString();
  }

  const fallback = new Date(Date.now() + DEFAULT_LONG_LIVED_SEC * 1000).toISOString();
  await SettingsModel.set(
    'instagram_token_expires_at',
    fallback,
    'Instagram token expiry (reconciled)',
    companyId,
    slotId
  );
  return fallback;
}

export async function validateInstagramAccessToken(
  userToken: string
): Promise<{ valid: boolean; error?: string }> {
  const token = String(userToken || '').trim();
  if (!token) return { valid: false, error: 'no_token' };
  try {
    const res = await axios.get(`${GRAPH}/me`, {
      params: { fields: 'id', access_token: token },
      validateStatus: () => true,
    });
    if (res.status < 400 && res.data?.id) return { valid: true };
    return { valid: false, error: String(res.data?.error?.message || `HTTP ${res.status}`) };
  } catch (e: any) {
    return { valid: false, error: e?.message || 'validate_failed' };
  }
}

/** Valida el token guardado e intenta refrescarlo; si falla, hay que reconectar OAuth. */
export async function ensureInstagramTokenValid(
  companyId: string,
  slotId: string = 'slot-1'
): Promise<{ ok: boolean; needsReconnect: boolean; error?: string }> {
  const cacheKey = `${companyId}:${slotId}`;
  const cached = tokenValidCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.ok
      ? { ok: true, needsReconnect: false }
      : { ok: false, needsReconnect: true, error: 'token_invalid' };
  }

  const token = String(
    (await SettingsModel.get('instagram_user_access_token', companyId, slotId)) || ''
  ).trim();
  if (!token) {
    tokenValidCache.set(cacheKey, { ok: false, expiresAt: Date.now() + TOKEN_VALID_CACHE_TTL_MS });
    return { ok: false, needsReconnect: true, error: 'no_token' };
  }

  const validation = await validateInstagramAccessToken(token);
  if (validation.valid) {
    tokenValidCache.set(cacheKey, { ok: true, expiresAt: Date.now() + TOKEN_VALID_CACHE_TTL_MS });
    return { ok: true, needsReconnect: false };
  }

  try {
    const refreshed = await exchangeLongLivedMetaToken(token);
    const newToken = String(refreshed.accessToken || '').trim();
    if (newToken) {
      const recheck = await validateInstagramAccessToken(newToken);
      if (recheck.valid) {
        await persistRefreshedInstagramToken(
          companyId,
          slotId,
          newToken,
          refreshed.expiresIn,
          'Instagram token refreshed'
        );
        logger.info('Instagram token refrescado automáticamente', { companyId, slotId });
        return { ok: true, needsReconnect: false };
      }
    }
  } catch {
    // refresh falló — requiere OAuth manual
  }

  logger.error('Instagram token inválido — reconectar en Ajustes', {
    companyId,
    slotId,
    error: validation.error,
  });
  tokenValidCache.set(cacheKey, { ok: false, expiresAt: Date.now() + TOKEN_VALID_CACHE_TTL_MS });
  return { ok: false, needsReconnect: true, error: validation.error };
}

const messengerTokenValidCache = new Map<string, { ok: boolean; expiresAt: number }>();

async function messengerTokenLooksShortLived(companyId: string, slotId: string): Promise<boolean> {
  const expiresAtRaw = String(
    (await SettingsModel.get('messenger_token_expires_at', companyId, slotId)) || ''
  ).trim();
  const updatedAtRaw = String(
    (await SettingsModel.get('messenger_updated_at', companyId, slotId)) || ''
  ).trim();
  const expMs = expiresAtRaw ? Date.parse(expiresAtRaw) : NaN;
  const updatedMs = updatedAtRaw ? Date.parse(updatedAtRaw) : NaN;
  if (!Number.isFinite(expMs)) return false;
  if (!Number.isFinite(updatedMs)) {
    return expMs - Date.now() < 7 * 24 * 60 * 60 * 1000;
  }
  const lifetimeMs = expMs - updatedMs;
  return lifetimeMs > 0 && lifetimeMs < 7 * 24 * 60 * 60 * 1000;
}

async function fetchAndPersistMessengerPageToken(
  companyId: string,
  slotId: string,
  userToken?: string
): Promise<{ pageId: string; pageToken: string } | null> {
  const token = String(
    userToken ||
      (await SettingsModel.get('messenger_user_access_token', companyId, slotId)) ||
      ''
  ).trim();
  if (!token) return null;

  const preferredPageId = String(
    (await SettingsModel.get('messenger_facebook_page_id', companyId, slotId)) || ''
  ).trim();

  try {
    const { data } = await axios.get<{
      data?: Array<{ id: string; access_token?: string }>;
      error?: { message?: string };
    }>(`${GRAPH}/me/accounts`, {
      params: { fields: 'id,access_token', limit: 50, access_token: token },
      validateStatus: () => true,
    });

    if (data?.error) {
      logger.warn('fetchAndPersistMessengerPageToken: /me/accounts', {
        companyId,
        err: data.error.message,
      });
      return null;
    }

    const pages = data?.data || [];
    const picked =
      (preferredPageId ? pages.find((p) => p.id === preferredPageId) : undefined) || pages[0];
    const pageId = String(picked?.id || '').trim();
    const pageToken = String(picked?.access_token || '').trim();
    if (!pageId || !pageToken) return null;

    await SettingsModel.set(
      'messenger_page_access_token',
      pageToken,
      'Messenger page access token',
      companyId,
      slotId
    );
    await SettingsModel.set('messenger_facebook_page_id', pageId, 'Messenger FB page id', companyId, slotId);
    await SettingsModel.set(
      'messenger_page_token_updated_at',
      new Date().toISOString(),
      'Messenger page token updated',
      companyId,
      slotId
    );

    const cacheKey = `messenger:${companyId}:${slotId}`;
    const result = { pageId, pageToken };
    pageCredsCache.set(cacheKey, { ...result, expiresAt: Date.now() + PAGE_CREDS_CACHE_TTL_MS });
    return result;
  } catch (e: any) {
    logger.warn('fetchAndPersistMessengerPageToken', { companyId, error: e?.message || e });
    return null;
  }
}

async function persistRefreshedMessengerToken(
  companyId: string,
  slotId: string,
  newToken: string,
  expiresIn?: number,
  reason = 'Messenger token refreshed'
): Promise<void> {
  const resolvedExpiresIn =
    expiresIn && expiresIn > 0 ? expiresIn : DEFAULT_LONG_LIVED_SEC;
  await SettingsModel.set('messenger_user_access_token', newToken, reason, companyId, slotId);
  await SettingsModel.set(
    'messenger_token_expires_at',
    new Date(Date.now() + resolvedExpiresIn * 1000).toISOString(),
    'Messenger token expiry',
    companyId,
    slotId
  );
  pageCredsCache.delete(`messenger:${companyId}:${slotId}`);
  await SettingsModel.set(
    'messenger_page_access_token',
    '',
    'Messenger page token cleared for refresh',
    companyId,
    slotId
  );
  messengerTokenValidCache.set(`messenger:${companyId}:${slotId}`, {
    ok: true,
    expiresAt: Date.now() + TOKEN_VALID_CACHE_TTL_MS,
  });
  await fetchAndPersistMessengerPageToken(companyId, slotId, newToken);
}

export function invalidateMessengerMetaCaches(companyId: string, slotId: string = 'slot-1'): void {
  pageCredsCache.delete(`messenger:${companyId}:${slotId}`);
  messengerTokenValidCache.delete(`messenger:${companyId}:${slotId}`);
}

/** Valida/refresca token de usuario Messenger y fuerza nuevo page token si hace falta. */
export async function ensureMessengerTokenValid(
  companyId: string,
  slotId: string = 'slot-1'
): Promise<{ ok: boolean; needsReconnect: boolean; error?: string }> {
  const cacheKey = `messenger:${companyId}:${slotId}`;
  const cached = messengerTokenValidCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.ok
      ? { ok: true, needsReconnect: false }
      : { ok: false, needsReconnect: true, error: 'token_invalid' };
  }

  let token = String(
    (await SettingsModel.get('messenger_user_access_token', companyId, slotId)) || ''
  ).trim();
  if (!token) {
    messengerTokenValidCache.set(cacheKey, { ok: false, expiresAt: Date.now() + TOKEN_VALID_CACHE_TTL_MS });
    return { ok: false, needsReconnect: true, error: 'no_token' };
  }

  if (await messengerTokenLooksShortLived(companyId, slotId)) {
    try {
      const upgraded = await exchangeLongLivedMetaToken(token);
      const newToken = String(upgraded.accessToken || '').trim();
      if (newToken) {
        const recheck = await validateInstagramAccessToken(newToken);
        if (recheck.valid) {
          await persistRefreshedMessengerToken(
            companyId,
            slotId,
            newToken,
            upgraded.expiresIn,
            'Messenger short-lived token upgraded'
          );
          token = newToken;
          logger.info('Messenger token corto convertido a larga duración', { companyId, slotId });
        }
      }
    } catch (e: any) {
      logger.warn('ensureMessengerTokenValid: upgrade short-lived failed', {
        companyId,
        slotId,
        error: e?.message || e,
      });
    }
  }

  const validation = await validateInstagramAccessToken(token);
  if (!validation.valid) {
    try {
      const refreshed = await exchangeLongLivedMetaToken(token);
      const newToken = String(refreshed.accessToken || '').trim();
      if (newToken) {
        const recheck = await validateInstagramAccessToken(newToken);
        if (recheck.valid) {
          await persistRefreshedMessengerToken(
            companyId,
            slotId,
            newToken,
            refreshed.expiresIn,
            'Messenger token refreshed'
          );
          token = newToken;
          logger.info('Messenger token refrescado automáticamente', { companyId, slotId });
        }
      }
    } catch {
      // refresh falló — requiere OAuth manual
    }

    if (!token || !(await validateInstagramAccessToken(token)).valid) {
      logger.error('Messenger token inválido — reconectar en Ajustes', {
        companyId,
        slotId,
        error: validation.error,
      });
      messengerTokenValidCache.set(cacheKey, { ok: false, expiresAt: Date.now() + TOKEN_VALID_CACHE_TTL_MS });
      return { ok: false, needsReconnect: true, error: validation.error };
    }
  }

  const pageTokenUpdatedRaw = String(
    (await SettingsModel.get('messenger_page_token_updated_at', companyId, slotId)) || ''
  ).trim();
  const pageTokenUpdatedMs = pageTokenUpdatedRaw ? Date.parse(pageTokenUpdatedRaw) : NaN;
  const pageTokenStale =
    !Number.isFinite(pageTokenUpdatedMs) ||
    Date.now() - pageTokenUpdatedMs > 12 * 60 * 60 * 1000;

  const storedPageToken = String(
    (await SettingsModel.get('messenger_page_access_token', companyId, slotId)) || ''
  ).trim();
  let pageTokenOk = false;
  if (storedPageToken) {
    const probe = await validateInstagramAccessToken(storedPageToken);
    pageTokenOk = probe.valid;
  }

  if (!pageTokenOk || pageTokenStale || (await messengerTokenLooksShortLived(companyId, slotId))) {
    const fetched = await fetchAndPersistMessengerPageToken(companyId, slotId, token);
    if (!fetched?.pageToken) {
      logger.warn('ensureMessengerTokenValid: no se pudo renovar page token', { companyId, slotId });
    }
  }

  messengerTokenValidCache.set(cacheKey, { ok: true, expiresAt: Date.now() + TOKEN_VALID_CACHE_TTL_MS });
  return { ok: true, needsReconnect: false };
}

export async function refreshMessengerPageAccessToken(
  companyId: string,
  slotId: string = 'slot-1'
): Promise<{ pageToken: string; pageId: string } | null> {
  invalidateMessengerMetaCaches(companyId, slotId);
  await SettingsModel.set(
    'messenger_page_access_token',
    '',
    'Messenger page token cleared for refresh',
    companyId,
    slotId
  );
  return getMetaPageAccessToken('messenger', companyId, slotId);
}

export function invalidateInstagramMetaCaches(companyId: string, slotId: string = 'slot-1'): void {
  const key = `instagram:${companyId}:${slotId}`;
  pageCredsCache.delete(key);
  tokenValidCache.delete(`${companyId}:${slotId}`);
  graphSyncThrottle.delete(`${companyId}:${slotId}`);
  syncThrottle.delete(`${companyId}:${slotId}`);
}

export async function getMetaPageAccessToken(
  channel: 'instagram' | 'messenger',
  companyId: string,
  slotId: string = 'slot-1'
): Promise<{ pageToken: string; pageId: string } | null> {
  if (channel === 'messenger') {
    const check = await ensureMessengerTokenValid(companyId, slotId);
    if (!check.ok) return null;
  }

  const cacheKey = `${channel}:${companyId}:${slotId}`;
  const cached = pageCredsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { pageId: cached.pageId, pageToken: cached.pageToken };
  }

  const tokenKey = channel === 'messenger' ? 'messenger_user_access_token' : 'instagram_user_access_token';
  const pageIdKey = channel === 'messenger' ? 'messenger_facebook_page_id' : 'instagram_facebook_page_id';
  const pageTokenKey =
    channel === 'messenger' ? 'messenger_page_access_token' : 'instagram_page_access_token';

  const storedToken = String((await SettingsModel.get(tokenKey, companyId, slotId)) || '').trim();
  if (!storedToken) return null;

  const preferredPageId = String((await SettingsModel.get(pageIdKey, companyId, slotId)) || '').trim();
  const storedPageToken = String((await SettingsModel.get(pageTokenKey, companyId, slotId)) || '').trim();
  if (preferredPageId && storedPageToken) {
    try {
      const probe = await axios.get(`${GRAPH}/me`, {
        params: { fields: 'id', access_token: storedPageToken },
        validateStatus: () => true,
      });
      if (probe.status < 400 && probe.data?.id) {
        const result = { pageId: preferredPageId, pageToken: storedPageToken };
        pageCredsCache.set(cacheKey, {
          ...result,
          expiresAt: Date.now() + PAGE_CREDS_CACHE_TTL_MS,
        });
        return result;
      }
      logger.warn('getMetaPageAccessToken: page token guardado inválido, renovando', {
        channel,
        companyId,
        err: (probe.data as { error?: { message?: string } })?.error?.message,
      });
      await SettingsModel.set(pageTokenKey, '', 'Page token stale cleared', companyId, slotId);
      if (channel === 'messenger') {
        return fetchAndPersistMessengerPageToken(companyId, slotId);
      }
    } catch {
      await SettingsModel.set(pageTokenKey, '', 'Page token stale cleared', companyId, slotId);
    }
  }

  try {
    const meRes = await axios.get(`${GRAPH}/me`, {
      params: { fields: 'id,name', access_token: storedToken },
      validateStatus: () => true,
    });
    const meData = meRes.data as { id?: string; error?: { message?: string; code?: number } };
    if (meData?.id && preferredPageId && meData.id === preferredPageId) {
      const result = { pageId: meData.id, pageToken: storedToken };
      pageCredsCache.set(cacheKey, { ...result, expiresAt: Date.now() + PAGE_CREDS_CACHE_TTL_MS });
      if (channel === 'instagram') {
        await SettingsModel.set(pageTokenKey, storedToken, 'Instagram page access token', companyId, slotId);
      }
      return result;
    }

    const { data } = await axios.get<{
      data?: Array<{ id: string; access_token?: string }>;
      error?: { message?: string; code?: number };
    }>(`${GRAPH}/me/accounts`, {
      params: { fields: 'id,access_token', limit: 50, access_token: storedToken },
      validateStatus: () => true,
    });

    if (data?.error) {
      if (data.error.code === 100 && meData?.id) {
        const result = { pageId: meData.id, pageToken: storedToken };
        pageCredsCache.set(cacheKey, { ...result, expiresAt: Date.now() + PAGE_CREDS_CACHE_TTL_MS });
        return result;
      }
      logger.warn('getMetaPageAccessToken: error /me/accounts', {
        channel,
        companyId,
        err: data.error.message,
      });
      return null;
    }

    const pages = data?.data || [];
    if (pages.length === 0 && meData?.id) {
      const result = { pageId: meData.id, pageToken: storedToken };
      pageCredsCache.set(cacheKey, { ...result, expiresAt: Date.now() + PAGE_CREDS_CACHE_TTL_MS });
      return result;
    }

    const picked =
      (preferredPageId ? pages.find((p) => p.id === preferredPageId) : undefined) || pages[0];
    const pageId = String(picked?.id || '').trim();
    const pageToken = String(picked?.access_token || '').trim();
    if (!pageId || !pageToken) {
      if (meData?.id) {
        const result = { pageId: meData.id, pageToken: storedToken };
        pageCredsCache.set(cacheKey, { ...result, expiresAt: Date.now() + PAGE_CREDS_CACHE_TTL_MS });
        return result;
      }
      return null;
    }

    await SettingsModel.set(pageTokenKey, pageToken, `${channel} page access token`, companyId, slotId);
    if (!preferredPageId) {
      await SettingsModel.set(pageIdKey, pageId, `${channel} FB page id`, companyId, slotId);
    }
    const result = { pageId, pageToken };
    pageCredsCache.set(cacheKey, { ...result, expiresAt: Date.now() + PAGE_CREDS_CACHE_TTL_MS });
    return result;
  } catch (e: any) {
    logger.warn('getMetaPageAccessToken', { channel, companyId, error: e?.message || e });
    return null;
  }
}

/** Registra webhooks de app Meta (instagram + page) hacia nuestro backend. */
export async function ensureMetaMessagingWebhooks(): Promise<void> {
  await loadMetaCredentialsFromDb();
  const appId = getMetaAppId();
  const appSecret = getMetaAppSecret();
  const base = String(process.env.API_PUBLIC_URL || '').trim().replace(/\/$/, '');
  if (!appId || !appSecret || !base) {
    logger.warn('ensureMetaMessagingWebhooks: faltan appId, secret o API_PUBLIC_URL');
    return;
  }

  const callbackUrl = `${base}/api/webhook/instagram`;
  const verifyToken =
    String(process.env.INSTAGRAM_VERIFY_TOKEN || process.env.WHATSAPP_VERIFY_TOKEN || 'whatsapp_bot_crm_secret').trim();
  const appToken = `${appId}|${appSecret}`;

  for (const sub of [
    { object: 'instagram', fields: 'messages,messaging_postbacks,message_echoes,message_reads,standby,comments' },
    { object: 'page', fields: 'messages,messaging_postbacks,message_echoes,message_reads,standby,feed' },
  ]) {
    try {
      const res = await axios.post(`${GRAPH}/${appId}/subscriptions`, null, {
        params: {
          object: sub.object,
          callback_url: callbackUrl,
          verify_token: verifyToken,
          fields: sub.fields,
          access_token: appToken,
        },
        validateStatus: () => true,
      });
      logger.info('Meta webhook subscription', {
        object: sub.object,
        status: res.status,
        ok: res.status < 400,
        error: (res.data as { error?: { message?: string } })?.error?.message,
      });
    } catch (e: any) {
      logger.warn('ensureMetaMessagingWebhooks failed', { object: sub.object, error: e?.message || e });
    }
  }
}

/**
 * Busca la Página de Facebook realmente vinculada a la cuenta IG Business guardada
 * y corrige page_id / page_token si quedó apuntando a otra página (p.ej. "Botica").
 */
export async function repairInstagramPageBinding(
  companyId: string,
  slotId: string = 'slot-1'
): Promise<{ repaired: boolean; pageId?: string; reason?: string }> {
  const igUserId = String(
    (await SettingsModel.get('instagram_business_account_id', companyId, slotId)) || ''
  ).trim();
  const userToken = String(
    (await SettingsModel.get('instagram_user_access_token', companyId, slotId)) || ''
  ).trim();
  if (!igUserId || !userToken) {
    return { repaired: false, reason: 'missing_ig_or_token' };
  }

  const currentPageId = String(
    (await SettingsModel.get('instagram_facebook_page_id', companyId, slotId)) || ''
  ).trim();

  try {
    const { data } = await axios.get<{
      data?: Array<{
        id: string;
        name?: string;
        access_token?: string;
        instagram_business_account?: { id?: string; username?: string };
      }>;
      error?: { message?: string };
    }>(`${GRAPH}/me/accounts`, {
      params: {
        fields: 'id,name,access_token,instagram_business_account{id,username}',
        limit: 100,
        access_token: userToken,
      },
      validateStatus: () => true,
    });

    if (data?.error || !data?.data?.length) {
      return { repaired: false, reason: data?.error?.message || 'no_pages' };
    }

    const pages = data.data;
    let matched =
      pages.find((p) => String(p.instagram_business_account?.id || '') === igUserId) || null;

    if (!matched) {
      for (const p of pages) {
        const pageToken = p.access_token || userToken;
        const { data: pInfo } = await axios.get<{
          instagram_business_account?: { id?: string; username?: string };
          name?: string;
        }>(`${GRAPH}/${p.id}`, {
          params: {
            fields: 'name,instagram_business_account{id,username}',
            access_token: pageToken,
          },
          validateStatus: () => true,
        });
        if (String(pInfo?.instagram_business_account?.id || '') === igUserId) {
          matched = {
            ...p,
            name: pInfo?.name || p.name,
            instagram_business_account: pInfo.instagram_business_account,
          };
          break;
        }
      }
    }

    if (!matched?.id || !matched.access_token) {
      return { repaired: false, reason: 'ig_page_not_in_accounts' };
    }

    const pageId = String(matched.id);
    const pageToken = String(matched.access_token);
    const alreadyOk = pageId === currentPageId;

    await SettingsModel.set(
      'instagram_facebook_page_id',
      pageId,
      'Instagram linked FB page id (repaired)',
      companyId,
      slotId
    );
    await SettingsModel.set(
      'instagram_page_access_token',
      pageToken,
      'Instagram page access token (repaired)',
      companyId,
      slotId
    );
    if (matched.name) {
      await SettingsModel.set(
        'instagram_page_name',
        matched.name,
        'Instagram page name (repaired)',
        companyId,
        slotId
      );
    }
    pageCredsCache.delete(`instagram:${companyId}:${slotId}`);

    const sub = await axios.post(
      `${GRAPH}/${pageId}/subscribed_apps`,
      { subscribed_fields: IG_PAGE_SUBSCRIBED_FIELDS },
      { params: { access_token: pageToken }, validateStatus: () => true }
    );

    logger.info('repairInstagramPageBinding', {
      companyId,
      fromPageId: currentPageId,
      toPageId: pageId,
      alreadyOk,
      subscribeStatus: sub.status,
      subscribeError: (sub.data as { error?: { message?: string } })?.error?.message,
      igUsername: matched.instagram_business_account?.username,
    });

    return { repaired: !alreadyOk || sub.status < 400, pageId };
  } catch (e: any) {
    logger.warn('repairInstagramPageBinding failed', { companyId, error: e?.message || e });
    return { repaired: false, reason: e?.message || 'exception' };
  }
}

export async function ensureInstagramPageSubscribed(companyId: string, slotId: string = 'slot-1'): Promise<void> {
  // Antes de suscribir: corregir página si no es la vinculada al IG Business.
  await repairInstagramPageBinding(companyId, slotId);

  const creds = await getMetaPageAccessToken('instagram', companyId, slotId);
  if (!creds) return;

  try {
    const res = await axios.post(
      `${GRAPH}/${creds.pageId}/subscribed_apps`,
      {
        subscribed_fields: IG_PAGE_SUBSCRIBED_FIELDS,
      },
      { params: { access_token: creds.pageToken }, validateStatus: () => true }
    );
    logger.info('Página suscrita a webhooks IG', {
      companyId,
      pageId: creds.pageId,
      status: res.status,
      error: (res.data as { error?: { message?: string } })?.error?.message,
    });
  } catch (e: any) {
    logger.warn('ensureInstagramPageSubscribed', { companyId, error: e?.message || e });
  }
}

export async function ensureMessengerPageSubscribed(companyId: string, slotId: string = 'slot-1'): Promise<void> {
  const creds = await getMetaPageAccessToken('messenger', companyId, slotId);
  if (!creds) return;

  try {
    const res = await axios.post(
      `${GRAPH}/${creds.pageId}/subscribed_apps`,
      {
        subscribed_fields: MS_PAGE_SUBSCRIBED_FIELDS,
      },
      { params: { access_token: creds.pageToken }, validateStatus: () => true }
    );
    logger.info('Página suscrita a webhooks Messenger/FB', {
      companyId,
      pageId: creds.pageId,
      status: res.status,
      error: (res.data as { error?: { message?: string } })?.error?.message,
    });
  } catch (e: any) {
    logger.warn('ensureMessengerPageSubscribed', { companyId, error: e?.message || e });
  }
}

async function persistSyncedMessage(args: {
  senderId: string;
  mid: string;
  text: string;
  companyId: string;
  slotId: string;
  timestamp: Date;
  pageToken?: string;
  senderHint?: { name?: string; username?: string };
}): Promise<void> {
  const { senderId, mid, text, companyId, slotId, timestamp, pageToken, senderHint } = args;
  if (!senderId || !mid) return;
  if (await messageExists(mid)) return;

  const hintedName = senderHint?.username
    ? `@${String(senderHint.username).replace(/^@/, '')}`
    : senderHint?.name;

  const existing = await UserModel.findByPhone(senderId, 'instagram', slotId);
  if (isUserBlocked(existing)) {
    logger.info('Sync IG ignorado (usuario bloqueado)', { senderId: senderId.slice(0, 8), mid });
    return;
  }

  const user = await UserModel.findOrCreate({
    phone: senderId,
    name: hintedName,
    channel: 'instagram',
    company_id: companyId,
    slot_id: slotId,
    is_bot_enabled: true,
  } as any);

  if (isUserBlocked(user)) {
    logger.info('Sync IG ignorado tras findOrCreate (bloqueado)', { userId: user.id, mid });
    return;
  }

  await MessageModel.create({
    user_id: user.id,
    whatsapp_message_id: mid,
    sender: 'user',
    type: 'text',
    text: text || '(mensaje)',
    status: 'delivered',
    timestamp,
    company_id: companyId,
    slot_id: slotId,
  });
  await UserModel.updateLastSeen(user.id);
  await enrichInstagramContactProfile(senderId, companyId, slotId, pageToken, senderHint);
}

/** Trae conversaciones de Instagram Graph API (fallback si webhooks no llegan). */
export async function syncInstagramInbox(
  companyId: string,
  slotId: string = 'slot-1',
  force = false,
  allowPageRepair = true
): Promise<{ imported: number }> {
  const throttleKey = `${companyId}:${slotId}`;
  const last = syncThrottle.get(throttleKey) || 0;
  if (!force && Date.now() - last < SYNC_MIN_INTERVAL_MS) {
    return { imported: 0 };
  }
  syncThrottle.set(throttleKey, Date.now());

  const graphKey = throttleKey;
  const lastGraph = graphSyncThrottle.get(graphKey) || 0;
  const graphMin = force ? GRAPH_SYNC_FORCE_MIN_MS : GRAPH_SYNC_MIN_MS;
  if (Date.now() - lastGraph < graphMin) {
    return { imported: 0 };
  }
  graphSyncThrottle.set(graphKey, Date.now());

  const igUserId = String(
    (await SettingsModel.get('instagram_business_account_id', companyId, slotId)) || ''
  ).trim();
  if (!igUserId) return { imported: 0 };

  const tokenCheck = await ensureInstagramTokenValid(companyId, slotId);
  if (!tokenCheck.ok) {
    logger.warn('syncInstagramInbox: token Instagram inválido', {
      companyId,
      slotId,
      error: tokenCheck.error,
    });
    return { imported: 0 };
  }

  const creds = await getMetaPageAccessToken('instagram', companyId, slotId);
  if (!creds) return { imported: 0 };

  let imported = 0;

  try {
    const convRes = await axios.get<{
      data?: Array<{
        id: string;
        participants?: { data?: Array<{ id?: string; username?: string; name?: string }> };
      }>;
      error?: { message?: string };
    }>(`${GRAPH}/${creds.pageId}/conversations`, {
      params: {
        platform: 'instagram',
        fields: 'id,updated_time,participants{id,username,name}',
        access_token: creds.pageToken,
        limit: 15,
      },
      validateStatus: () => true,
    });

    if (convRes.status >= 400 || !convRes.data?.data?.length) {
      const errMsg = String(convRes.data?.error?.message || '');
      logger.warn('syncInstagramInbox: sin conversaciones', {
        companyId,
        pageId: creds.pageId,
        igUserId,
        status: convRes.status,
        error: errMsg,
      });

      // Página incorrecta (p.ej. Botica en vez de la vinculada a @tabas.corp)
      if (
        allowPageRepair &&
        /no est[aá] vinculada|not linked|profesional|professional/i.test(errMsg)
      ) {
        const repaired = await repairInstagramPageBinding(companyId, slotId);
        if (repaired.repaired) {
          logger.info('syncInstagramInbox: reintento tras reparar página IG', {
            companyId,
            pageId: repaired.pageId,
          });
          syncThrottle.delete(throttleKey);
          graphSyncThrottle.delete(graphKey);
          return syncInstagramInbox(companyId, slotId, true, false);
        }
      }
      return { imported: 0 };
    }

    const processConversation = async (conv: (typeof convRes.data.data)[number]) => {
      const participantHints = new Map<string, { name?: string; username?: string }>();
      for (const p of conv.participants?.data || []) {
        const pid = String(p.id || '').trim();
        if (!pid || pid === igUserId) continue;
        participantHints.set(pid, {
          name: String(p.name || '').trim() || undefined,
          username: String(p.username || '').trim() || undefined,
        });
      }

      const msgRes = await axios.get<{
        messages?: {
          data?: Array<{
            id?: string;
            message?: string;
            created_time?: string;
            from?: { id?: string; username?: string };
          }>;
        };
        error?: { message?: string };
      }>(`${GRAPH}/${conv.id}`, {
        params: {
          fields: 'messages.limit(12){id,message,from,created_time}',
          access_token: creds.pageToken,
        },
        validateStatus: () => true,
      });

      const messages = msgRes.data?.messages?.data || [];
      for (const msg of messages) {
        const fromId = String(msg.from?.id || '').trim();
        if (!fromId || fromId === igUserId) continue;

        const mid = String(msg.id || '').trim() || `ig-sync-${fromId}-${Date.now()}`;
        const text = String(msg.message || '').trim() || '(mensaje)';
        const ts = msg.created_time ? new Date(msg.created_time) : new Date();

        const exists = await messageExists(mid);
        if (exists) continue;

        await persistSyncedMessage({
          senderId: fromId,
          mid,
          text,
          companyId,
          slotId,
          timestamp: ts,
          pageToken: creds.pageToken,
          senderHint: {
            username: msg.from?.username || participantHints.get(fromId)?.username,
            name: participantHints.get(fromId)?.name,
          },
        });
        imported++;
      }

      for (const [participantId, hint] of participantHints) {
        await enrichInstagramContactProfile(participantId, companyId, slotId, creds.pageToken, hint);
      }
    };

    const conversations = convRes.data.data;
    const batchSize = 5;
    for (let i = 0; i < conversations.length; i += batchSize) {
      await Promise.all(conversations.slice(i, i + batchSize).map((conv) => processConversation(conv)));
    }

    await enrichInstagramContactsNeedingProfile(companyId, slotId, creds.pageToken);

    if (imported > 0) {
      logger.info('syncInstagramInbox importó mensajes', { companyId, slotId, imported });
    }
  } catch (e: any) {
    logger.error('syncInstagramInbox', { companyId, error: e?.message || e });
  }

  return { imported };
}

/**
 * Renueva el token OAuth de Instagram antes de que venza (~60 días más).
 * Solo funciona mientras el token sigue siendo válido; si ya expiró hay que reconectar OAuth.
 */
export async function refreshInstagramTokenIfDue(
  companyId: string,
  slotId: string = 'slot-1'
): Promise<{ refreshed: boolean; error?: string }> {
  const token = String(
    (await SettingsModel.get('instagram_user_access_token', companyId, slotId)) || ''
  ).trim();
  if (!token) return { refreshed: false };

  const validation = await validateInstagramAccessToken(token);
  if (!validation.valid) {
    return { refreshed: false, error: validation.error };
  }

  const expiresAtRaw = String(
    (await SettingsModel.get('instagram_token_expires_at', companyId, slotId)) || ''
  ).trim();
  const expMs = expiresAtRaw ? Date.parse(expiresAtRaw) : NaN;
  const needsRefresh =
    !Number.isFinite(expMs) || expMs - Date.now() < PROACTIVE_REFRESH_WINDOW_MS;
  if (!needsRefresh) return { refreshed: false };

  try {
    const refreshed = await exchangeLongLivedMetaToken(token);
    const newToken = String(refreshed.accessToken || '').trim();
    if (!newToken) return { refreshed: false };

    const recheck = await validateInstagramAccessToken(newToken);
    if (!recheck.valid) return { refreshed: false, error: recheck.error };

    await persistRefreshedInstagramToken(
      companyId,
      slotId,
      newToken,
      refreshed.expiresIn,
      'Instagram token refreshed (proactive)'
    );
    logger.info('Instagram token renovado proactivamente', { companyId, slotId });
    return { refreshed: true };
  } catch (e: any) {
    logger.warn('refreshInstagramTokenIfDue', { companyId, slotId, error: e?.message || e });
    return { refreshed: false, error: e?.message || 'refresh_failed' };
  }
}

let igTokenRefreshInFlight = false;

/** Renueva tokens de Instagram que están por vencer en todas las empresas. */
export async function refreshAllInstagramTokensIfDue(): Promise<void> {
  if (igTokenRefreshInFlight) return;
  igTokenRefreshInFlight = true;
  try {
    const res = await query(
      `SELECT DISTINCT company_id, COALESCE(slot_id, 'slot-1') AS slot_id
       FROM settings
       WHERE key = 'instagram_user_access_token'
         AND company_id IS NOT NULL
         AND value IS NOT NULL
         AND TRIM(value) <> ''`
    );
    for (const row of res.rows) {
      try {
        await refreshInstagramTokenIfDue(row.company_id, row.slot_id || 'slot-1');
      } catch (e: any) {
        logger.warn('refreshAllInstagramTokensIfDue: fallo por empresa', {
          companyId: row.company_id,
          slotId: row.slot_id,
          error: e?.message || e,
        });
      }
    }
  } catch (e: any) {
    logger.error('refreshAllInstagramTokensIfDue', { error: e?.message || e });
  } finally {
    igTokenRefreshInFlight = false;
  }
}

/**
 * Renueva el token OAuth de Messenger antes de que venza (~60 días).
 * También convierte tokens cortos (~2 h) a larga duración automáticamente.
 */
export async function refreshMessengerTokenIfDue(
  companyId: string,
  slotId: string = 'slot-1'
): Promise<{ refreshed: boolean; error?: string }> {
  const token = String(
    (await SettingsModel.get('messenger_user_access_token', companyId, slotId)) || ''
  ).trim();
  if (!token) return { refreshed: false };

  const shortLived = await messengerTokenLooksShortLived(companyId, slotId);
  const expiresAtRaw = String(
    (await SettingsModel.get('messenger_token_expires_at', companyId, slotId)) || ''
  ).trim();
  const expMs = expiresAtRaw ? Date.parse(expiresAtRaw) : NaN;
  const needsRefresh =
    shortLived ||
    !Number.isFinite(expMs) ||
    expMs - Date.now() < PROACTIVE_REFRESH_WINDOW_MS;

  if (!needsRefresh) {
    await fetchAndPersistMessengerPageToken(companyId, slotId, token).catch(() => null);
    return { refreshed: false };
  }

  const validation = await validateInstagramAccessToken(token);
  if (!validation.valid && !shortLived) {
    return { refreshed: false, error: validation.error };
  }

  try {
    const refreshed = await exchangeLongLivedMetaToken(token);
    const newToken = String(refreshed.accessToken || '').trim();
    if (!newToken) return { refreshed: false };

    const recheck = await validateInstagramAccessToken(newToken);
    if (!recheck.valid) return { refreshed: false, error: recheck.error };

    await persistRefreshedMessengerToken(
      companyId,
      slotId,
      newToken,
      refreshed.expiresIn,
      'Messenger token refreshed (proactive)'
    );
    logger.info('Messenger token renovado proactivamente', { companyId, slotId });
    return { refreshed: true };
  } catch (e: any) {
    logger.warn('refreshMessengerTokenIfDue', { companyId, slotId, error: e?.message || e });
    return { refreshed: false, error: e?.message || 'refresh_failed' };
  }
}

let messengerTokenRefreshInFlight = false;

/** Renueva tokens de Messenger que están por vencer en todas las empresas. */
export async function refreshAllMessengerTokensIfDue(): Promise<void> {
  if (messengerTokenRefreshInFlight) return;
  messengerTokenRefreshInFlight = true;
  try {
    const res = await query(
      `SELECT DISTINCT company_id, COALESCE(slot_id, 'slot-1') AS slot_id
       FROM settings
       WHERE key = 'messenger_user_access_token'
         AND company_id IS NOT NULL
         AND value IS NOT NULL
         AND TRIM(value) <> ''`
    );
    for (const row of res.rows) {
      try {
        await refreshMessengerTokenIfDue(row.company_id, row.slot_id || 'slot-1');
      } catch (e: any) {
        logger.warn('refreshAllMessengerTokensIfDue: fallo por empresa', {
          companyId: row.company_id,
          slotId: row.slot_id,
          error: e?.message || e,
        });
      }
    }
  } catch (e: any) {
    logger.error('refreshAllMessengerTokensIfDue', { error: e?.message || e });
  } finally {
    messengerTokenRefreshInFlight = false;
  }
}

let igBackgroundSyncInFlight = false;

/** Sincroniza inbox de todas las empresas con Instagram conectado (no depende del CRM abierto). */
export async function syncAllInstagramInboxes(): Promise<void> {
  if (igBackgroundSyncInFlight) return;
  igBackgroundSyncInFlight = true;
  try {
    const res = await query(
      `SELECT DISTINCT company_id, COALESCE(slot_id, 'slot-1') AS slot_id
       FROM settings
       WHERE key = 'instagram_user_access_token'
         AND company_id IS NOT NULL
         AND value IS NOT NULL
         AND TRIM(value) <> ''`
    );
    for (const row of res.rows) {
      try {
        await refreshInstagramTokenIfDue(row.company_id, row.slot_id || 'slot-1');
        await syncInstagramInbox(row.company_id, row.slot_id || 'slot-1');
      } catch (e: any) {
        logger.warn('syncAllInstagramInboxes: fallo por empresa', {
          companyId: row.company_id,
          slotId: row.slot_id,
          error: e?.message || e,
        });
      }
    }
  } catch (e: any) {
    logger.error('syncAllInstagramInboxes', { error: e?.message || e });
  } finally {
    igBackgroundSyncInFlight = false;
  }
}
