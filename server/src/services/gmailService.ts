/**
 * Envío de respuestas vía Gmail API (OAuth2 refresh token).
 * Credenciales: variables de entorno o tabla settings (gmail_client_id, gmail_client_secret, gmail_refresh_token).
 */
import axios from 'axios';
import { SettingsModel } from '../models/Settings.js';
import { UserModel } from '../models/User.js';
import { MessageModel } from '../models/Message.js';
import { logger } from '../utils/logger.js';

const GMAIL_API = 'https://gmail.googleapis.com/gmail/v1';

async function getCredentials(companyId?: string, slotId: string = 'slot-1'): Promise<{
  clientId: string;
  clientSecret: string;
  refreshToken: string;
} | null> {
  const clientId =
    process.env.GMAIL_CLIENT_ID?.trim() || (await SettingsModel.get('gmail_client_id', companyId, slotId))?.trim();
  const clientSecret =
    process.env.GMAIL_CLIENT_SECRET?.trim() || (await SettingsModel.get('gmail_client_secret', companyId, slotId))?.trim();
  const refreshToken =
    process.env.GMAIL_REFRESH_TOKEN?.trim() || (await SettingsModel.get('gmail_refresh_token', companyId, slotId))?.trim();

  if (!clientId || !clientSecret || !refreshToken) {
    return null;
  }
  return { clientId, clientSecret, refreshToken };
}

let cachedAccessTokens = new Map<string, { token: string; exp: number }>();

async function getAccessToken(companyId?: string, slotId: string = 'slot-1'): Promise<string> {
  const creds = await getCredentials(companyId, slotId);
  if (!creds) {
    throw new Error(
      'Gmail no configurado: define GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET y GMAIL_REFRESH_TOKEN (o guarda gmail_* en settings).'
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const cacheKey = `${companyId || 'global'}:${slotId}`;
  const cached = cachedAccessTokens.get(cacheKey);
  if (cached && cached.exp > now + 60) {
    return cached.token;
  }

  const body = new URLSearchParams({
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
    refresh_token: creds.refreshToken,
    grant_type: 'refresh_token',
  });

  const { data } = await axios.post<{
    access_token: string;
    expires_in: number;
  }>('https://oauth2.googleapis.com/token', body.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });

  const exp = now + (data.expires_in || 3600);
  cachedAccessTokens.set(cacheKey, { token: data.access_token, exp });
  return data.access_token;
}

function getHeader(
  headers: { name?: string; value?: string }[] | undefined,
  name: string
): string {
  if (!headers) return '';
  const h = headers.find((x) => (x.name || '').toLowerCase() === name.toLowerCase());
  return (h?.value || '').trim();
}

/** Parte MIME de Gmail (payload o hijo); el Subject a veces no está en la raíz en multipart. */
type GmailPayloadPart = {
  headers?: { name?: string; value?: string }[];
  parts?: GmailPayloadPart[];
};

function subjectFromGmailPayload(payload: GmailPayloadPart | undefined): string {
  if (!payload) return '';
  const fromRoot = getHeader(payload.headers, 'Subject');
  if (fromRoot) return fromRoot;
  if (Array.isArray(payload.parts)) {
    for (const p of payload.parts) {
      const s = subjectFromGmailPayload(p);
      if (s) return s;
    }
  }
  return '';
}

function parseEmailFromFromHeader(from: string): string {
  const m = from.match(/<([^>]+)>/);
  if (m) return m[1].trim();
  return from.trim();
}

function replySubject(orig: string): string {
  const s = (orig || '').trim();
  if (!s) return 'Re: (sin asunto)';
  if (/^re:\s/i.test(s)) return s;
  return `Re: ${s}`;
}

function encodeMimeSubject(s: string): string {
  if (/^[\x00-\x7F]*$/.test(s)) return s;
  return `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`;
}

function toBase64UrlRaw(email: string): string {
  return Buffer.from(email, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function normalizeGmailId(raw: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  return s.replace(/^gmail:/i, '').replace(/^message:/i, '').trim();
}

export interface SendReplyParams {
  gmailMessageId: string;
  bodyText: string;
  /** HTML del cuerpo (editor enriquecido). Si viene, se envía multipart/alternative con texto plano + HTML. */
  bodyHtml?: string;
  /** Asunto mostrado en el CRM (cabecera del hilo) */
  fallbackSubject: string;
  /** Destinatario si no se puede leer From del mensaje original */
  toEmailFallback: string | null;
}

export interface SendReplyResult {
  gmailMessageId: string;
  threadId: string;
}

/**
 * Responde en el mismo hilo de Gmail usando users.messages.send.
 */
export async function sendReplyInThread(params: SendReplyParams, companyId?: string, slotId: string = 'slot-1'): Promise<SendReplyResult> {
  const accessToken = await getAccessToken(companyId, slotId);
  const baseMessageId = normalizeGmailId(params.gmailMessageId);

  const md = ['From', 'To', 'Subject', 'Message-ID', 'References', 'Reply-To'];
  const qp = new URLSearchParams({ format: 'metadata' });
  md.forEach((h) => qp.append('metadataHeaders', h));

  const { data: msg } = await axios.get<{
    threadId?: string;
    payload?: { headers?: { name: string; value: string }[] };
  }>(`${GMAIL_API}/users/me/messages/${encodeURIComponent(baseMessageId)}?${qp.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const headers = msg.payload?.headers || [];
  const from = getHeader(headers, 'From');
  const replyTo = getHeader(headers, 'Reply-To');
  const messageId = getHeader(headers, 'Message-ID');
  const references = getHeader(headers, 'References');
  const subject =
    getHeader(headers, 'Subject') || subjectFromGmailPayload(msg.payload as GmailPayloadPart | undefined);

  const to =
    (replyTo && parseEmailFromFromHeader(replyTo)) ||
    (from && parseEmailFromFromHeader(from)) ||
    params.toEmailFallback;

  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    throw new Error('No se pudo determinar el correo del destinatario para la respuesta.');
  }

  const subj = replySubject(subject || params.fallbackSubject);
  const inReplyTo = messageId || `<${baseMessageId}@gmail.invalid>`;
  const refLine = references ? `${references} ${inReplyTo}`.trim() : inReplyTo;

  const toB64Lines = (s: string) => {
    const b64 = Buffer.from(s, 'utf8').toString('base64');
    const lines: string[] = [];
    for (let i = 0; i < b64.length; i += 76) {
      lines.push(b64.slice(i, i + 76));
    }
    return lines.join('\r\n');
  };

  const htmlTrim = params.bodyHtml?.trim();
  const useHtml = Boolean(htmlTrim && htmlTrim.length > 0);

  let mime: string;
  if (useHtml) {
    const boundary = `bnd_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
    const plainB64 = toB64Lines(params.bodyText);
    const htmlWrapped = `<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body>${htmlTrim}</body></html>`;
    const htmlB64 = toB64Lines(htmlWrapped);
    mime = [
      `To: ${to}`,
      `Subject: ${encodeMimeSubject(subj)}`,
      `In-Reply-To: ${inReplyTo}`,
      `References: ${refLine}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      plainB64,
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      htmlB64,
      '',
      `--${boundary}--`,
    ].join('\r\n');
  } else {
    const bodyB64 = toB64Lines(params.bodyText);
    mime = [
      `To: ${to}`,
      `Subject: ${encodeMimeSubject(subj)}`,
      `In-Reply-To: ${inReplyTo}`,
      `References: ${refLine}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      bodyB64,
    ].join('\r\n');
  }

  const raw = toBase64UrlRaw(mime);

  const sendBody: { threadId?: string; raw: string } = {
    raw,
  };
  if (msg.threadId) {
    sendBody.threadId = msg.threadId;
  }

  const { data: sent } = await axios.post<{ id: string; threadId?: string }>(
    `${GMAIL_API}/users/me/messages/send`,
    sendBody,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    }
  );

  logger.info('Gmail reply enviado', { id: sent.id, threadId: sent.threadId });

  return {
    gmailMessageId: sent.id,
    threadId: sent.threadId || msg.threadId || '',
  };
}

export interface SendOutboundParams {
  toEmail: string;
  subject: string;
  bodyText: string;
  bodyHtml?: string;
}

/**
 * Envía un correo nuevo (no reply) vía Gmail API — recordatorios / campañas.
 */
export async function sendGmailOutbound(
  params: SendOutboundParams,
  companyId?: string,
  slotId: string = 'slot-1'
): Promise<SendReplyResult> {
  const accessToken = await getAccessToken(companyId, slotId);
  const to = String(params.toEmail || '').trim().toLowerCase();
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    throw new Error('Destinatario de correo inválido');
  }
  const subj = String(params.subject || '').trim() || '(sin asunto)';
  const bodyText = String(params.bodyText || '').trim();
  if (!bodyText) throw new Error('El mensaje del correo está vacío');

  const toB64Lines = (s: string) => {
    const b64 = Buffer.from(s, 'utf8').toString('base64');
    const lines: string[] = [];
    for (let i = 0; i < b64.length; i += 76) lines.push(b64.slice(i, i + 76));
    return lines.join('\r\n');
  };

  const htmlTrim = params.bodyHtml?.trim();
  const useHtml = Boolean(htmlTrim && htmlTrim.length > 0);
  let mime: string;
  if (useHtml) {
    const boundary = `bnd_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
    mime = [
      `To: ${to}`,
      `Subject: ${encodeMimeSubject(subj)}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      toB64Lines(bodyText),
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      toB64Lines(`<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body>${htmlTrim}</body></html>`),
      '',
      `--${boundary}--`,
    ].join('\r\n');
  } else {
    mime = [
      `To: ${to}`,
      `Subject: ${encodeMimeSubject(subj)}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      toB64Lines(bodyText),
    ].join('\r\n');
  }

  const { data: sent } = await axios.post<{ id: string; threadId?: string }>(
    `${GMAIL_API}/users/me/messages/send`,
    { raw: toBase64UrlRaw(mime) },
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    }
  );

  logger.info('Gmail outbound enviado', { id: sent.id, to: to.slice(0, 40) });
  return {
    gmailMessageId: sent.id,
    threadId: sent.threadId || '',
  };
}

/**
 * Fecha/hora real del mensaje en Gmail (epoch ms), campo internalDate de la API.
 * @see https://developers.google.com/gmail/api/reference/rest/v1/users.messages
 */
export async function getGmailMessageInternalDateMs(gmailMessageId: string, companyId?: string, slotId: string = 'slot-1'): Promise<number | null> {
  const meta = await getGmailMessageMetadata(gmailMessageId, companyId, slotId);
  return meta.internalDateMs;
}

export async function getGmailMessageMetadata(gmailMessageId: string, companyId?: string, slotId: string = 'slot-1'): Promise<{
  internalDateMs: number | null;
  subject: string;
  threadId: string;
}> {
  const accessToken = await getAccessToken(companyId, slotId);
  const baseMessageId = normalizeGmailId(gmailMessageId);
  const qp = new URLSearchParams({ format: 'metadata' });
  qp.append('metadataHeaders', 'Subject');

  const parseMs = (raw: unknown): number | null => {
    if (raw === undefined || raw === null) return null;
    const n = parseInt(String(raw), 10);
    return Number.isFinite(n) ? n : null;
  };

  try {
    const { data } = await axios.get<{
      internalDate?: string;
      threadId?: string;
      payload?: { headers?: { name?: string; value?: string }[] };
    }>(
      `${GMAIL_API}/users/me/messages/${encodeURIComponent(baseMessageId)}?${qp.toString()}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    return {
      internalDateMs: parseMs(data.internalDate),
      subject: subjectFromGmailPayload(data.payload as GmailPayloadPart | undefined),
      threadId: String(data.threadId || ''),
    };
  } catch {
    // Fallback: algunos registros guardan threadId en lugar de messageId.
    const { data } = await axios.get<{
      id?: string;
      messages?: Array<{
        internalDate?: string;
        payload?: { headers?: { name?: string; value?: string }[] };
      }>;
    }>(`${GMAIL_API}/users/me/threads/${encodeURIComponent(baseMessageId)}?${qp.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const messages = Array.isArray(data.messages) ? data.messages : [];
    const subject =
      messages
        .map((m) => subjectFromGmailPayload(m.payload as GmailPayloadPart | undefined))
        .find((s) => Boolean(s && s.trim())) || '';
    const internalDateMs = messages
      .map((m) => parseMs(m.internalDate))
      .filter((n): n is number => n !== null)
      .reduce<number | null>((mx, n) => (mx === null || n > mx ? n : mx), null);

    return {
      internalDateMs,
      subject,
      threadId: String(data.id || baseMessageId || ''),
    };
  }
}

/**
 * Dirección de la cuenta autorizada (Gmail API users.getProfile).
 * @see https://developers.google.com/gmail/api/reference/rest/v1/users/getProfile
 */
export async function getGmailAccountEmailAddress(companyId?: string, slotId: string = 'slot-1'): Promise<string | null> {
  try {
    const accessToken = await getAccessToken(companyId, slotId);
    const { data } = await axios.get<{ emailAddress?: string }>(`${GMAIL_API}/users/me/profile`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const email = String(data.emailAddress || '').trim();
    return email || null;
  } catch (e: any) {
    const status = e?.response?.status;
    const apiErr = e?.response?.data?.error?.message || e?.response?.data?.error || e?.message;
    logger.warn('Gmail users.getProfile', { status, err: String(apiErr || e), companyId, slotId });
    return null;
  }
}

/** True si hay refresh_token guardado para la empresa/slot. */
export async function hasGmailRefreshToken(companyId?: string, slotId: string = 'slot-1'): Promise<boolean> {
  const creds = await getCredentials(companyId, slotId);
  return Boolean(creds?.refreshToken);
}

/** Alias usado por gmailMirrorController (token global / slot-1). */
export async function refreshAccessTokenIfNeeded(companyId?: string, slotId: string = 'slot-1'): Promise<string> {
  return getAccessToken(companyId, slotId);
}

export async function fetchGmailMessagePayload(
  gmailMessageId: string,
  companyId?: string,
  slotId: string = 'slot-1'
): Promise<GmailPayloadPart> {
  const accessToken = await getAccessToken(companyId, slotId);
  const baseMessageId = normalizeGmailId(gmailMessageId);
  const { data } = await axios.get<{ payload?: GmailPayloadPart }>(
    `${GMAIL_API}/users/me/messages/${encodeURIComponent(baseMessageId)}?format=full`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  return data.payload || {};
}

export async function fetchGmailAttachmentBytes(
  gmailMessageId: string,
  attachmentId: string,
  companyId?: string,
  slotId: string = 'slot-1'
): Promise<Buffer> {
  const accessToken = await getAccessToken(companyId, slotId);
  const baseMessageId = normalizeGmailId(gmailMessageId);
  const { data } = await axios.get<{ data?: string }>(
    `${GMAIL_API}/users/me/messages/${encodeURIComponent(baseMessageId)}/attachments/${encodeURIComponent(attachmentId)}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!data.data) throw new Error('Adjunto vacío');
  const normalized = data.data.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized, 'base64');
}

const gmailSyncThrottle = new Map<string, number>();
const GMAIL_SYNC_MIN_MS = 45_000;

function parseDisplayNameFromFrom(from: string): string {
  const raw = String(from || '').trim();
  if (!raw) return '';
  const m = raw.match(/^"?([^"<]+)"?\s*</);
  if (m && m[1].trim()) return m[1].trim();
  const email = parseEmailFromFromHeader(raw);
  return email.split('@')[0] || email;
}

/**
 * Importa mensajes recientes de INBOX de Gmail al CRM (users/messages channel=email).
 * Sin esto, OAuth "conectado" no muestra correos en Recibidos.
 */
export async function syncGmailInbox(
  companyId: string,
  slotId: string = 'slot-1',
  opts?: { force?: boolean; maxResults?: number }
): Promise<{ imported: number; scanned: number }> {
  const force = Boolean(opts?.force);
  const maxResults = Math.min(Math.max(Number(opts?.maxResults) || 40, 1), 50);
  const throttleKey = `${companyId}:${slotId}`;
  const last = gmailSyncThrottle.get(throttleKey) || 0;
  if (!force && Date.now() - last < GMAIL_SYNC_MIN_MS) {
    return { imported: 0, scanned: 0 };
  }
  gmailSyncThrottle.set(throttleKey, Date.now());

  if (!(await hasGmailRefreshToken(companyId, slotId))) {
    return { imported: 0, scanned: 0 };
  }

  const accessToken = await getAccessToken(companyId, slotId);
  const list = await axios.get<{ messages?: Array<{ id?: string }> }>(
    `${GMAIL_API}/users/me/messages`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      params: { labelIds: 'INBOX', maxResults },
      validateStatus: () => true,
    }
  );
  if (list.status >= 400) {
    logger.warn('syncGmailInbox: list failed', {
      status: list.status,
      err: list.data,
      companyId,
      slotId,
    });
    return { imported: 0, scanned: 0 };
  }

  const ids = (list.data.messages || []).map((m) => String(m.id || '').trim()).filter(Boolean);
  let imported = 0;

  for (const id of ids) {
    try {
      const existing = await MessageModel.findByWhatsAppMessageId(id, slotId);
      if (existing) continue;

      const qp = new URLSearchParams({ format: 'metadata' });
      qp.append('metadataHeaders', 'From');
      qp.append('metadataHeaders', 'Subject');
      const { data: msg } = await axios.get<{
        id?: string;
        threadId?: string;
        snippet?: string;
        internalDate?: string;
        labelIds?: string[];
        payload?: GmailPayloadPart;
      }>(`${GMAIL_API}/users/me/messages/${encodeURIComponent(id)}?${qp.toString()}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const fromHdr = getHeader(msg.payload?.headers, 'From');
      const subject = subjectFromGmailPayload(msg.payload) || '(sin asunto)';
      const email = parseEmailFromFromHeader(fromHdr).toLowerCase();
      if (!email || !email.includes('@')) continue;

      const displayName = parseDisplayNameFromFrom(fromHdr) || email;
      const snippet = String(msg.snippet || '').trim() || subject;
      const tsMs = parseInt(String(msg.internalDate || ''), 10);
      const timestamp = Number.isFinite(tsMs) ? new Date(tsMs) : new Date();
      const threadId = String(msg.threadId || '').trim();
      const user = await UserModel.findOrCreate({
        phone: email,
        name: displayName,
        email,
        channel: 'email',
        company_id: companyId,
        slot_id: slotId,
        is_bot_enabled: true,
      });

      await MessageModel.create(
        {
          user_id: user.id,
          whatsapp_message_id: id,
          sender: 'user',
          type: 'text',
          text: snippet,
          status: 'delivered',
          timestamp,
          company_id: companyId,
          slot_id: slotId,
          button: {
            type: 'gmail',
            value: id,
            emailSubject: subject,
            emailThreadId: threadId || undefined,
            threadId: threadId || undefined,
          },
        },
        { skipSideEffects: true }
      );
      imported += 1;
    } catch (e: any) {
      logger.warn('syncGmailInbox: message skip', {
        id,
        err: e?.message || String(e),
      });
    }
  }

  if (imported > 0) {
    logger.info('syncGmailInbox imported', { companyId, slotId, imported });
  }
  logger.info('syncGmailInbox done', { companyId, slotId, scanned: ids.length, imported });
  return { imported, scanned: ids.length };
}
