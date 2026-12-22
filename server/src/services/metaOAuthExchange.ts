import axios from 'axios';
import { logger } from '../utils/logger.js';
import {
  getMetaAppId,
  getMetaAppSecret,
  loadMetaCredentialsFromDb,
} from '../config/metaCredentials.js';

const GRAPH = 'https://graph.facebook.com/v21.0';

export async function exchangeMetaOAuthCode(
  code: string,
  redirectUri?: string
): Promise<{ accessToken: string; expiresIn?: number }> {
  await loadMetaCredentialsFromDb();
  const clientId = getMetaAppId();
  const clientSecret = getMetaAppSecret();
  if (!clientId || !clientSecret) {
    throw new Error('Falta App ID / clave secreta de Meta');
  }

  const params: Record<string, string> = {
    client_id: clientId,
    client_secret: clientSecret,
    code,
  };
  if (redirectUri?.trim()) {
    params.redirect_uri = redirectUri.trim();
  }

  try {
    const { data } = await axios.get<{
      access_token?: string;
      expires_in?: number;
    }>(`${GRAPH}/oauth/access_token`, { params });

    const accessToken = String(data?.access_token || '').trim();
    if (!accessToken) {
      throw new Error('Meta no devolvió access_token');
    }

    return { accessToken, expiresIn: data?.expires_in };
  } catch (err: any) {
    const front = (process.env.FRONTEND_URL || 'https://apli-chats.web.app').replace(/\/$/, '');
    const fallbacks = [
      redirectUri,
      `${front}/`,
      front,
      'https://apli-chats.web.app/',
      'https://apli-chats.web.app',
    ].filter((u, i, a): u is string => Boolean(u) && a.indexOf(u) === i);

    for (const uri of fallbacks) {
      if (uri === redirectUri) continue;
      try {
        const { data } = await axios.get<{
          access_token?: string;
          expires_in?: number;
        }>(`${GRAPH}/oauth/access_token`, {
          params: { ...params, redirect_uri: uri },
        });
        const accessToken = String(data?.access_token || '').trim();
        if (accessToken) {
          return { accessToken, expiresIn: data?.expires_in };
        }
      } catch {
        // try next redirect_uri
      }
    }

    const metaMsg = err?.response?.data?.error?.message;
    throw new Error(metaMsg || err?.message || 'Error al intercambiar code de Meta');
  }
}

export async function exchangeLongLivedMetaToken(
  shortToken: string
): Promise<{ accessToken: string; expiresIn?: number }> {
  await loadMetaCredentialsFromDb();
  const clientId = getMetaAppId();
  const clientSecret = getMetaAppSecret();
  if (!clientId || !clientSecret) {
    return { accessToken: shortToken };
  }

  try {
    const { data } = await axios.get<{
      access_token?: string;
      expires_in?: number;
    }>(`${GRAPH}/oauth/access_token`, {
      params: {
        grant_type: 'fb_exchange_token',
        client_id: clientId,
        client_secret: clientSecret,
        fb_exchange_token: shortToken,
      },
    });

    const accessToken = String(data?.access_token || shortToken).trim();
    return { accessToken, expiresIn: data?.expires_in };
  } catch (err: any) {
    const metaMsg = err?.response?.data?.error?.message || err?.message;
    logger.warn('exchangeLongLivedMetaToken failed', { error: metaMsg });
    return { accessToken: shortToken };
  }
}
