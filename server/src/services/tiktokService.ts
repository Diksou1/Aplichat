/**
 * TikTok Login Kit + Content Posting + Business Messaging (cuando esté aprobado).
 */
import axios from 'axios';
import { SettingsModel } from '../models/Settings.js';
import { logger } from '../utils/logger.js';

const TT_AUTH = 'https://www.tiktok.com/v2/auth/authorize/';
const TT_TOKEN = 'https://open.tiktokapis.com/v2/oauth/token/';
const TT_API = 'https://open.tiktokapis.com';

export const TIKTOK_SETTINGS = {
  accessToken: 'tiktok_access_token',
  refreshToken: 'tiktok_refresh_token',
  expiresAt: 'tiktok_token_expires_at',
  openId: 'tiktok_open_id',
  displayName: 'tiktok_display_name',
  avatarUrl: 'tiktok_avatar_url',
  updatedAt: 'tiktok_updated_at',
  clientKey: 'tiktok_client_key',
  clientSecret: 'tiktok_client_secret',
  businessId: 'tiktok_business_id',
} as const;

/** Scope mínimo Login Kit (docs oficiales). user.info.profile solo si está activo en la app TikTok. */
export const DEFAULT_TIKTOK_SCOPES = 'user.info.basic';

export type TikTokCredentials = {
  clientKey: string;
  clientSecret: string;
};

export async function getTikTokAppCredentials(
  companyId?: string,
  slotId: string = 'slot-1'
): Promise<TikTokCredentials | null> {
  const [keySetting, secretSetting] = await Promise.all([
    companyId ? SettingsModel.get(TIKTOK_SETTINGS.clientKey, companyId, slotId) : null,
    companyId ? SettingsModel.get(TIKTOK_SETTINGS.clientSecret, companyId, slotId) : null,
  ]);
  const clientKey = String(
    keySetting || process.env.TIKTOK_CLIENT_KEY || ''
  ).trim();
  const clientSecret = String(
    secretSetting || process.env.TIKTOK_CLIENT_SECRET || ''
  ).trim();
  if (!clientKey || !clientSecret) return null;
  return { clientKey, clientSecret };
}

export function getTikTokRedirectUri(apiPublicUrl?: string): string {
  const fromEnv = String(process.env.TIKTOK_REDIRECT_URI || '').trim();
  if (fromEnv) return fromEnv;
  const base = String(apiPublicUrl || process.env.API_PUBLIC_URL || '')
    .trim()
    .replace(/\/$/, '');
  return `${base}/api/tiktok/oauth/callback`;
}

export function getTikTokScopes(): string {
  return String(process.env.TIKTOK_SCOPES || DEFAULT_TIKTOK_SCOPES)
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(',');
}

export function buildTikTokAuthorizeUrl(args: {
  clientKey: string;
  redirectUri: string;
  state: string;
  scopes?: string;
}): string {
  const params = new URLSearchParams({
    client_key: args.clientKey,
    scope: args.scopes || getTikTokScopes(),
    response_type: 'code',
    redirect_uri: args.redirectUri,
    state: args.state,
  });
  return `${TT_AUTH}?${params.toString()}`;
}

export async function exchangeTikTokCode(args: {
  clientKey: string;
  clientSecret: string;
  code: string;
  redirectUri: string;
}): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  openId: string;
  scope?: string;
}> {
  const body = new URLSearchParams({
    client_key: args.clientKey,
    client_secret: args.clientSecret,
    code: args.code,
    grant_type: 'authorization_code',
    redirect_uri: args.redirectUri,
  });
  const res = await axios.post(TT_TOKEN, body.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    validateStatus: () => true,
  });
  const data = res.data?.data || res.data || {};
  const accessToken = String(data.access_token || '').trim();
  const refreshToken = String(data.refresh_token || '').trim();
  const openId = String(data.open_id || '').trim();
  const expiresIn = Number(data.expires_in || 0);
  if (res.status >= 400 || !accessToken || !openId) {
    const msg =
      res.data?.error_description ||
      res.data?.error ||
      res.data?.message ||
      'No se pudo intercambiar el código de TikTok';
    throw new Error(String(msg));
  }
  return {
    accessToken,
    refreshToken,
    expiresIn: Number.isFinite(expiresIn) ? expiresIn : 86400,
    openId,
    scope: data.scope ? String(data.scope) : undefined,
  };
}

export async function refreshTikTokAccessToken(args: {
  clientKey: string;
  clientSecret: string;
  refreshToken: string;
}): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  openId?: string;
}> {
  const body = new URLSearchParams({
    client_key: args.clientKey,
    client_secret: args.clientSecret,
    grant_type: 'refresh_token',
    refresh_token: args.refreshToken,
  });
  const res = await axios.post(TT_TOKEN, body.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    validateStatus: () => true,
  });
  const data = res.data?.data || res.data || {};
  const accessToken = String(data.access_token || '').trim();
  const refreshToken = String(data.refresh_token || args.refreshToken).trim();
  const expiresIn = Number(data.expires_in || 0);
  if (res.status >= 400 || !accessToken) {
    throw new Error(
      String(res.data?.error_description || res.data?.error || 'No se pudo renovar el token de TikTok')
    );
  }
  return {
    accessToken,
    refreshToken,
    expiresIn: Number.isFinite(expiresIn) ? expiresIn : 86400,
    openId: data.open_id ? String(data.open_id) : undefined,
  };
}

export async function fetchTikTokUserInfo(accessToken: string): Promise<{
  openId?: string;
  displayName?: string;
  avatarUrl?: string;
}> {
  // Solo fields de user.info.basic — pedir username (profile) hace fallar /user/info/
  const res = await axios.get(`${TT_API}/v2/user/info/`, {
    params: {
      fields: 'open_id,union_id,avatar_url,avatar_url_100,display_name',
    },
    headers: { Authorization: `Bearer ${accessToken}` },
    validateStatus: () => true,
  });
  if (res.status >= 400) {
    throw new Error(
      String(
        res.data?.error?.message ||
          res.data?.error_description ||
          res.data?.message ||
          `TikTok user/info HTTP ${res.status}`
      )
    );
  }
  const user = res.data?.data?.user || res.data?.data || {};
  return {
    openId: user.open_id ? String(user.open_id) : undefined,
    displayName: String(user.display_name || '').trim() || undefined,
    avatarUrl: String(user.avatar_url || user.avatar_url_100 || '').trim() || undefined,
  };
}

export async function persistTikTokTokens(
  companyId: string,
  slotId: string,
  tokens: {
    accessToken: string;
    refreshToken?: string;
    expiresIn: number;
    openId: string;
    displayName?: string;
    avatarUrl?: string;
  }
): Promise<void> {
  const expiresAt = new Date(Date.now() + Math.max(60, tokens.expiresIn) * 1000).toISOString();
  await SettingsModel.set(TIKTOK_SETTINGS.accessToken, tokens.accessToken, 'TikTok access token', companyId, slotId);
  if (tokens.refreshToken) {
    await SettingsModel.set(
      TIKTOK_SETTINGS.refreshToken,
      tokens.refreshToken,
      'TikTok refresh token',
      companyId,
      slotId
    );
  }
  await SettingsModel.set(TIKTOK_SETTINGS.expiresAt, expiresAt, 'TikTok token expiry', companyId, slotId);
  await SettingsModel.set(TIKTOK_SETTINGS.openId, tokens.openId, 'TikTok open_id', companyId, slotId);
  if (tokens.displayName) {
    await SettingsModel.set(
      TIKTOK_SETTINGS.displayName,
      tokens.displayName,
      'TikTok display name',
      companyId,
      slotId
    );
  }
  if (tokens.avatarUrl) {
    await SettingsModel.set(TIKTOK_SETTINGS.avatarUrl, tokens.avatarUrl, 'TikTok avatar', companyId, slotId);
  }
  await SettingsModel.set(
    TIKTOK_SETTINGS.updatedAt,
    new Date().toISOString(),
    'TikTok updated at',
    companyId,
    slotId
  );
}

export async function clearTikTokTokens(companyId: string, slotId: string): Promise<void> {
  for (const key of [
    TIKTOK_SETTINGS.accessToken,
    TIKTOK_SETTINGS.refreshToken,
    TIKTOK_SETTINGS.expiresAt,
    TIKTOK_SETTINGS.openId,
    TIKTOK_SETTINGS.displayName,
    TIKTOK_SETTINGS.avatarUrl,
    TIKTOK_SETTINGS.updatedAt,
    TIKTOK_SETTINGS.businessId,
  ]) {
    await SettingsModel.set(key, '', `clear ${key}`, companyId, slotId);
  }
}

export async function getTikTokConnection(
  companyId: string,
  slotId: string = 'slot-1'
): Promise<{
  connected: boolean;
  openId?: string;
  displayName?: string;
  avatarUrl?: string;
  expiresAt?: string;
  tokenExpired?: boolean;
  hasRefreshToken?: boolean;
}> {
  const [accessToken, refreshToken, expiresAt, openId, displayName, avatarUrl] = await Promise.all([
    SettingsModel.get(TIKTOK_SETTINGS.accessToken, companyId, slotId),
    SettingsModel.get(TIKTOK_SETTINGS.refreshToken, companyId, slotId),
    SettingsModel.get(TIKTOK_SETTINGS.expiresAt, companyId, slotId),
    SettingsModel.get(TIKTOK_SETTINGS.openId, companyId, slotId),
    SettingsModel.get(TIKTOK_SETTINGS.displayName, companyId, slotId),
    SettingsModel.get(TIKTOK_SETTINGS.avatarUrl, companyId, slotId),
  ]);
  const token = String(accessToken || '').trim();
  const refresh = String(refreshToken || '').trim();
  const exp = String(expiresAt || '').trim();
  const expired = Boolean(token && exp && Date.parse(exp) < Date.now());
  // Conectado si hay access vigente, o si aún podemos renovar con refresh.
  const connected = (Boolean(token) && !expired) || Boolean(refresh);
  return {
    connected,
    openId: String(openId || '').trim() || undefined,
    displayName: String(displayName || '').trim() || undefined,
    avatarUrl: String(avatarUrl || '').trim() || undefined,
    expiresAt: exp || undefined,
    tokenExpired: expired,
    hasRefreshToken: Boolean(refresh),
  };
}

/**
 * Renueva el access token si está por vencer y devuelve el estado de conexión actualizado.
 * TikTok no permite alargar expires_in; el refresh mantiene la sesión sin OAuth manual.
 */
export async function getFreshTikTokConnection(
  companyId: string,
  slotId: string = 'slot-1'
): Promise<{
  connected: boolean;
  openId?: string;
  displayName?: string;
  avatarUrl?: string;
  expiresAt?: string;
  tokenExpired?: boolean;
  hasRefreshToken?: boolean;
  needsReconnect?: boolean;
  refreshError?: string;
}> {
  const before = await getTikTokConnection(companyId, slotId);
  if (!before.hasRefreshToken && !before.connected) {
    return { ...before, needsReconnect: false };
  }

  const ensured = await ensureTikTokAccessToken(companyId, slotId);
  if (ensured.ok === false) {
    const afterFail = await getTikTokConnection(companyId, slotId);
    return {
      ...afterFail,
      connected: false,
      tokenExpired: true,
      needsReconnect: true,
      refreshError: ensured.error,
    };
  }

  const after = await getTikTokConnection(companyId, slotId);
  return {
    ...after,
    connected: true,
    tokenExpired: false,
    needsReconnect: false,
  };
}

export async function ensureTikTokAccessToken(
  companyId: string,
  slotId: string = 'slot-1'
): Promise<{ ok: true; accessToken: string; openId: string } | { ok: false; error: string }> {
  const [accessToken, refreshToken, expiresAt, openId] = await Promise.all([
    SettingsModel.get(TIKTOK_SETTINGS.accessToken, companyId, slotId),
    SettingsModel.get(TIKTOK_SETTINGS.refreshToken, companyId, slotId),
    SettingsModel.get(TIKTOK_SETTINGS.expiresAt, companyId, slotId),
    SettingsModel.get(TIKTOK_SETTINGS.openId, companyId, slotId),
  ]);
  const token = String(accessToken || '').trim();
  const oid = String(openId || '').trim();
  const refresh = String(refreshToken || '').trim();

  if (!token && !refresh) {
    return { ok: false, error: 'TikTok no conectado. Ve a Ajustes → Integraciones → TikTok.' };
  }

  const expMs = Date.parse(String(expiresAt || ''));
  const needsRefresh =
    !token || !Number.isFinite(expMs) || expMs < Date.now() + 5 * 60 * 1000;

  if (!needsRefresh && token && oid) {
    return { ok: true, accessToken: token, openId: oid };
  }

  if (!refresh) {
    return { ok: false, error: 'Token de TikTok vencido. Reconecta en Ajustes → Integraciones → TikTok.' };
  }

  const app = await getTikTokAppCredentials(companyId, slotId);
  if (!app) {
    return { ok: false, error: 'Faltan TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET en el servidor.' };
  }

  try {
    const renewed = await refreshTikTokAccessToken({
      clientKey: app.clientKey,
      clientSecret: app.clientSecret,
      refreshToken: refresh,
    });
    await persistTikTokTokens(companyId, slotId, {
      accessToken: renewed.accessToken,
      refreshToken: renewed.refreshToken,
      expiresIn: renewed.expiresIn,
      openId: renewed.openId || oid,
    });
    return { ok: true, accessToken: renewed.accessToken, openId: renewed.openId || oid };
  } catch (e: any) {
    logger.warn('ensureTikTokAccessToken refresh failed', { companyId, error: e?.message || e });
    return { ok: false, error: e?.message || 'No se pudo renovar TikTok' };
  }
}

/** Publica un video con Content Posting API (PULL_FROM_URL). */
export async function publishTikTokVideo(args: {
  companyId: string;
  slotId: string;
  caption: string;
  mediaUrl: string;
}): Promise<{ publishId: string }> {
  const ready = await ensureTikTokAccessToken(args.companyId, args.slotId);
  if (ready.ok === false) throw new Error(ready.error);
  const accessToken = ready.accessToken;

  const mediaUrl = String(args.mediaUrl || '').trim();
  if (!/^https?:\/\//i.test(mediaUrl)) {
    throw new Error('El video de TikTok debe tener una URL pública https');
  }

  const title = String(args.caption || '').trim().slice(0, 2200) || 'Publicación Apli Chat';

  // Prefer privacy level permitido por la app (sin auditoría suele ser SELF_ONLY).
  let privacyLevel = 'SELF_ONLY';
  try {
    const creatorRes = await axios.post(
      `${TT_API}/v2/post/publish/creator_info/query/`,
      {},
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
        },
        validateStatus: () => true,
      }
    );
    const levels: string[] = creatorRes.data?.data?.privacy_level_options || [];
    if (levels.includes('PUBLIC_TO_EVERYONE')) privacyLevel = 'PUBLIC_TO_EVERYONE';
    else if (levels.includes('FOLLOWER_OF_CREATOR')) privacyLevel = 'FOLLOWER_OF_CREATOR';
    else if (levels.includes('MUTUAL_FOLLOW_FRIENDS')) privacyLevel = 'MUTUAL_FOLLOW_FRIENDS';
    else if (levels.includes('SELF_ONLY')) privacyLevel = 'SELF_ONLY';
    else if (levels[0]) privacyLevel = levels[0];
  } catch (e: any) {
    logger.warn('TikTok creator_info query failed', { error: e?.message || e });
  }

  const initRes = await axios.post(
    `${TT_API}/v2/post/publish/video/init/`,
    {
      post_info: {
        title,
        privacy_level: privacyLevel,
        disable_duet: false,
        disable_comment: false,
        disable_stitch: false,
      },
      source_info: {
        source: 'PULL_FROM_URL',
        video_url: mediaUrl,
      },
    },
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      validateStatus: () => true,
    }
  );

  const publishId = String(initRes.data?.data?.publish_id || '').trim();
  if (initRes.status >= 400 || initRes.data?.error?.code || !publishId) {
    const msg =
      initRes.data?.error?.message ||
      initRes.data?.message ||
      'No se pudo iniciar la publicación en TikTok';
    throw new Error(String(msg));
  }

  logger.info('TikTok publish init ok', {
    companyId: args.companyId,
    publishId,
    privacyLevel,
  });
  return { publishId };
}

/** Envía DM vía Business Messaging API (requiere producto aprobado + business_id). */
export async function sendTikTokBusinessMessage(args: {
  companyId: string;
  slotId: string;
  conversationId: string;
  text: string;
}): Promise<string> {
  const ready = await ensureTikTokAccessToken(args.companyId, args.slotId);
  if (ready.ok === false) throw new Error(ready.error);

  const businessId = String(
    (await SettingsModel.get(TIKTOK_SETTINGS.businessId, args.companyId, args.slotId)) || ''
  ).trim();
  if (!businessId) {
    throw new Error(
      'Mensajería TikTok pendiente: guarda tiktok_business_id y aprueba Business Messaging API en developers.tiktok.com'
    );
  }

  const res = await axios.post(
    `${TT_API}/v2/business/message/send/`,
    {
      business_id: businessId,
      recipient_type: 'CONVERSATION',
      recipient: args.conversationId,
      message_type: 'TEXT',
      text: { body: String(args.text || '').slice(0, 2000) },
    },
    {
      headers: {
        Authorization: `Bearer ${ready.accessToken}`,
        'Content-Type': 'application/json',
      },
      validateStatus: () => true,
    }
  );

  const messageId = String(res.data?.data?.message?.message_id || res.data?.data?.message_id || '').trim();
  if (res.status >= 400 || !messageId) {
    throw new Error(
      String(res.data?.error?.message || res.data?.message || 'No se pudo enviar el mensaje de TikTok')
    );
  }
  return messageId;
}

/** Lista conversaciones TikTok Business Messaging (últimos 90 días). Requiere business_id. */
export async function listTikTokConversations(args: {
  companyId: string;
  slotId: string;
  limit?: number;
}): Promise<{
  ok: true;
  conversations: Array<{ id: string; participantName?: string; participantId?: string }>;
} | { ok: false; error: string; needsBusinessMessaging: true }> {
  const businessId = String(
    (await SettingsModel.get(TIKTOK_SETTINGS.businessId, args.companyId, args.slotId)) || ''
  ).trim();
  if (!businessId) {
    return {
      ok: false,
      needsBusinessMessaging: true,
      error:
        'TikTok Login Kit solo autentica la cuenta (publicar videos). ' +
        'Los mensajes del Business Suite NO llegan al CRM hasta activar Business Messaging API, ' +
        'guardar el Business ID en Integraciones → TikTok y configurar el webhook ' +
        '(POST /api/webhook/tiktok) en developers.tiktok.com.',
    };
  }

  const ready = await ensureTikTokAccessToken(args.companyId, args.slotId);
  if (ready.ok === false) {
    return { ok: false, needsBusinessMessaging: true, error: ready.error };
  }

  const res = await axios.get(`${TT_API}/business/message/conversation/list/`, {
    params: {
      business_id: businessId,
      conversation_type: 'DIRECT_MESSAGE',
      limit: Math.min(Math.max(args.limit || 20, 1), 50),
    },
    headers: { Authorization: `Bearer ${ready.accessToken}` },
    validateStatus: () => true,
  });

  if (res.status >= 400 || res.data?.code || res.data?.error) {
    const msg = String(
      res.data?.message ||
        res.data?.error?.message ||
        res.data?.error ||
        `TikTok conversation/list HTTP ${res.status}`
    );
    return { ok: false, needsBusinessMessaging: true, error: msg };
  }

  const raw = res.data?.data?.conversations || res.data?.conversations || [];
  const conversations = (Array.isArray(raw) ? raw : []).map((c: any) => ({
    id: String(c.conversation_id || c.id || '').trim(),
    participantName: String(
      c.participant?.display_name || c.participant_name || c.nickname || ''
    ).trim() || undefined,
    participantId: String(c.participant?.user_id || c.participant_id || '').trim() || undefined,
  })).filter((c: { id: string }) => c.id);

  return { ok: true, conversations };
}

