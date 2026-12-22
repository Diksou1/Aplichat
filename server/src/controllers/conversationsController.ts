import { Request, Response } from 'express';
import { UserModel } from '../models/User.js';
import { MessageModel } from '../models/Message.js';
import { getSignedUrl } from '../services/storageService.js';
import { logger } from '../utils/logger.js';
import { getGmailMessageMetadata, syncGmailInbox } from '../services/gmailService.js';
import { query } from '../config/database.js';
import { parseSupportedChannel } from '../utils/channels.js';
import { LabelModel } from '../models/Label.js';
import { isChannelConnected } from '../utils/channelConnection.js';

// Cache para /conversations — evita N+1 queries por usuario en cada tick de polling
const convsCache = new Map<string, { data: any; expiresAt: number }>();
const CONVS_CACHE_TTL_MS = 15000; // 15s — alineado con polling CRM ~20s
const CONVS_CACHE_TTL_INSTAGRAM_MS = 0;

/** Invalida el caché de conversaciones para un tenant/slot/canal (llamar al recibir webhook). */
export function invalidateConversationsCache(companyId: string, slotId: string, channel?: string): void {
  if (channel) {
    convsCache.delete(`${companyId}:${slotId}:${channel}`);
  } else {
    for (const k of convsCache.keys()) {
      if (k.startsWith(`${companyId}:${slotId}:`)) convsCache.delete(k);
    }
  }
}

/** Invalida el caché de mensajes para un usuario específico. */
export function invalidateMessagesCache(userId: string, slotId: string, channel: string): void {
  messagesCache.delete(`${userId}:${slotId}:${channel}`);
}

// Cache para /messages — corta duración (5s) para evitar ráfagas de CPU
const messagesCache = new Map<string, { data: any; expiresAt: number; lastAt: string }>();
const MESSAGES_CACHE_TTL_MS = 10000;
const MESSAGES_CACHE_TTL_INSTAGRAM_MS = 0;

function looksLikeMissingEmailSubject(s: unknown): boolean {
  const t = String(s || '').trim();
  if (!t) return true;
  return /^(re:\s*)*\(sin asunto\)$/i.test(t);
}

async function enrichEmailMetadataIfNeeded(
  messages: any[],
  companyId?: string,
  slotId: string = 'slot-1'
): Promise<any[]> {
  if (!Array.isArray(messages) || messages.length === 0) return messages;

  const out = [...messages];
  for (let i = 0; i < out.length; i++) {
    const msg = out[i];
    const btn = (msg.button || {}) as Record<string, any>;
    const currentSubject = String(btn.emailSubject || '').trim();
    const currentThreadId = String(btn.emailThreadId || btn.threadId || '').trim();
    const gmailId = String(msg.whatsapp_message_id || btn.value || '').trim();

    if (!gmailId || gmailId.length < 8) continue;
    if (!looksLikeMissingEmailSubject(currentSubject) && currentThreadId) continue;

    try {
      const meta = await getGmailMessageMetadata(gmailId, companyId, slotId);
      const subj = String(meta.subject || '').trim();
      const tid = String(meta.threadId || '').trim();
      if (!subj && !tid) continue;

      const nextButton = {
        ...btn,
        ...(subj && looksLikeMissingEmailSubject(currentSubject) ? { emailSubject: subj } : {}),
        ...(tid && !currentThreadId ? { emailThreadId: tid, threadId: tid } : {}),
      };

      out[i] = { ...msg, button: nextButton };
      await query(`UPDATE messages SET button = $1 WHERE id = $2`, [nextButton, msg.id]);
    } catch (error) {
      logger.warn('No se pudo enriquecer metadata Gmail para mensaje', {
        messageId: msg.id,
        gmailId,
        err: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return out;
}

/**
 * Obtiene todas las conversaciones (usuarios con resumen)
 */
export const getConversations = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, kanban_status, search, channel, limit = '100', offset = '0' } = req.query;
    const slotId = (req as any).slotId || 'slot-1';
    const companyId = (req as any).user?.company_id || 'default';

    const resolvedChannel = parseSupportedChannel(channel);
    if (!resolvedChannel) {
      res.status(400).json({ error: 'Canal inválido o faltante en conversations' });
      return;
    }

    // Omitir caché si hay filtros de búsqueda (resultados dinámicos)
    const hasFilter = Boolean(status || kanban_status || search);
    const cacheKey = `${companyId}:${slotId}:${resolvedChannel}`;
    const now = Date.now();

    // Obligar a que no se devuelvan usuarios ni chats si la cuenta no está conectada en esta red.
    const connected = await isChannelConnected(resolvedChannel, companyId, slotId);
    if (!connected) {
      convsCache.delete(cacheKey);
      res.set('X-Cache', 'BYPASS-DISCONNECTED');
      res.json({ conversations: [], connected: false });
      return;
    }

    // Instagram: sync solo vía job en background o POST /instagram/sync-inbox (evita rate limit Meta).
    if (resolvedChannel === 'instagram' && companyId && companyId !== 'default') {
      convsCache.delete(cacheKey);
    }

    // Gmail: importar INBOX al CRM (OAuth solo no rellena conversaciones).
    if (resolvedChannel === 'email' && companyId && companyId !== 'default') {
      try {
        const sync = await syncGmailInbox(String(companyId), slotId, { force: false, maxResults: 40 });
        if (sync.imported > 0) {
          convsCache.delete(cacheKey);
        }
      } catch (e: any) {
        logger.warn('syncGmailInbox on conversations', { err: e?.message || String(e), companyId, slotId });
      }
    }

    if (!hasFilter) {
      const cached = convsCache.get(cacheKey);
      const ttl = resolvedChannel === 'instagram' ? CONVS_CACHE_TTL_INSTAGRAM_MS : CONVS_CACHE_TTL_MS;
      if (cached && ttl > 0 && cached.expiresAt > now) {
        res.set('X-Cache', 'HIT');
        res.json(cached.data);
        return;
      }
    }

    const filters: any = {
      limit: parseInt(limit as string, 10),
      offset: parseInt(offset as string, 10),
    };

    if (status) filters.status = status as string;
    if (kanban_status) filters.kanban_status = kanban_status as string;
    if (search) filters.search = search as string;
    filters.channel = resolvedChannel;
    filters.slotId = slotId;
    if (companyId && companyId !== 'default') {
      filters.companyId = companyId;
    }

    const users = await UserModel.findWithFilters(filters);

    const userIds = users.map(u => u.id);
    const labelsByUser = await LabelModel.findLabelsForUsers(userIds);

    // Gmail UI agrupa por asunto/hilo: necesita varios mensajes por contacto, no solo el último.
    // Sin esto, el polling (~20s) deja un solo correo visible y el resto “desaparece”.
    const emailPreviewByUser =
      resolvedChannel === 'email'
        ? await MessageModel.findRecentByUserIds(userIds, slotId, 50)
        : null;

    const mapMsg = async (lastMessage: any) => ({
      id: lastMessage.id,
      sender: lastMessage.sender,
      type: lastMessage.type,
      text: lastMessage.text,
      hasMedia: !!lastMessage.media_url,
      mimeType: lastMessage.mime_type,
      fileName: lastMessage.file_name,
      timestamp: lastMessage.timestamp,
      whatsappMessageId: lastMessage.whatsapp_message_id,
      interactive: lastMessage.interactive,
      button: lastMessage.button,
      paymentFormat: lastMessage.payment_format,
      mediaUrl: lastMessage.media_url ? await getSignedUrl(lastMessage.media_url) : undefined,
      status: lastMessage.status,
      isDeleted: lastMessage.is_deleted,
    });

    const conversations = await Promise.all(
      users.map(async (user) => {
        const messageCount = await MessageModel.countByUserId(user.id, slotId);
        let messagesPayload: any[] = [];
        if (emailPreviewByUser) {
          const preview = emailPreviewByUser.get(user.id) || [];
          messagesPayload = await Promise.all(preview.map(mapMsg));
        } else {
          const lastMessage = await MessageModel.getLastMessage(user.id, slotId);
          if (lastMessage) messagesPayload = [await mapMsg(lastMessage)];
        }

        return {
          id: user.id,
          name: user.name || user.phone,
          email: user.email,
          phone: user.phone,
          channel: user.channel,
          status: user.status,
          kanbanStatus: user.kanban_status,
          tags: user.tags || [],
          labels: labelsByUser[user.id] || [],
          lastSeen: user.last_seen,
          isBotEnabled: user.is_bot_enabled,
          avatar: user.channel === 'telegram'
            ? (() => {
                const base = String(process.env.API_PUBLIC_URL || '').replace(/\/$/, '');
                const qs = new URLSearchParams();
                if (user.company_id) qs.set('companyId', String(user.company_id));
                if (user.slot_id) qs.set('slotId', String(user.slot_id || slotId));
                const q = qs.toString();
                return `${base}/api/telegram/user/avatar/${encodeURIComponent(user.phone)}${q ? `?${q}` : ''}`;
              })()
            : user.avatar_url?.startsWith('http')
            ? user.avatar_url
            : user.channel === 'instagram'
              ? `${String(process.env.API_PUBLIC_URL || '').replace(/\/$/, '')}/api/instagram/user/avatar/${encodeURIComponent(user.phone)}`
            : user.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.phone)}&background=00a884&color=fff`,
          messages: messagesPayload,
          messageCount,
        };
      })
    );

    const responseData = { conversations, connected: true };

    // Guardar en caché solo si no hay filtros de búsqueda
    if (!hasFilter) {
      convsCache.set(cacheKey, { data: responseData, expiresAt: now + CONVS_CACHE_TTL_MS });
      res.set('X-Cache', 'MISS');
    }
    res.json(responseData);
  } catch (error) {
    logger.error('Error al obtener conversaciones', error);
    res.status(500).json({ error: 'Error al obtener conversaciones' });
  }
};

/**
 * Obtiene los mensajes de una conversación específica
 */
export const getConversationMessages = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const slotId = (req as any).slotId || 'slot-1';
    const limit = parseInt(String(req.query.limit || '100'), 10);
    const offset = parseInt(String(req.query.offset || '0'), 10);
    const channel = parseSupportedChannel(req.query.channel);
    if (!channel) {
      res.status(400).json({ error: 'Canal inválido o faltante en messages' });
      return;
    }

    const companyId = (req as any).user?.company_id || 'default';
    const connected = await isChannelConnected(channel, companyId, slotId);
    if (!connected) {
      res.json({ messages: [], connected: false });
      return;
    }

    const isUUID = (str: string) => {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      return uuidRegex.test(str);
    };

    let user = null;
    if (isUUID(userId)) {
      user = await UserModel.findById(userId);
    } else {
      user = await UserModel.findByPhone(userId, channel, slotId, companyId);
    }

    if (!user || String(user.company_id || '') !== String(companyId)) {
      res.status(404).json({ error: 'Usuario no encontrado' });
      return;
    }

    const cacheKey = `${user.id}:${slotId}:${channel}`;
    const now = Date.now();
    const cached = messagesCache.get(cacheKey);
    const messagesCacheTtl =
      channel === 'instagram' ? MESSAGES_CACHE_TTL_INSTAGRAM_MS : MESSAGES_CACHE_TTL_MS;

    // Servir desde caché si no ha expirado
    if (messagesCacheTtl > 0 && cached && cached.expiresAt > now) {
      res.set('X-Cache', 'HIT');
      res.set('X-Last-Message-At', cached.lastAt);
      res.json(cached.data);
      return;
    }

    let messages = await MessageModel.findByUserId(user.id, slotId, limit, offset);
    if (channel === 'email') {
      const enrichCompanyId =
        String(companyId || user.company_id || (req as any).user?.company_id || '').trim() || undefined;
      messages = await enrichEmailMetadataIfNeeded(messages, enrichCompanyId, slotId);
    }

    const formattedMessages = await Promise.all(messages.map(async (msg) => ({
      id: msg.id,
      sender: msg.sender,
      type: msg.type,
      text: msg.text,
      hasMedia: !!msg.media_url,
      mimeType: msg.mime_type,
      fileName: msg.file_name,
      timestamp: msg.timestamp,
      whatsappMessageId: msg.whatsapp_message_id,
      interactive: msg.interactive,
      button: msg.button,
      paymentFormat: msg.payment_format,
      mediaUrl: msg.media_url ? await getSignedUrl(msg.media_url) : undefined,
      status: msg.status,
      isDeleted: msg.is_deleted,
    })));

    const responseData = { messages: formattedMessages };
    const lastAt = messages.length > 0 ? String(messages[0].timestamp) : 'none';

    if (messagesCacheTtl > 0) {
      messagesCache.set(cacheKey, {
        data: responseData,
        expiresAt: now + messagesCacheTtl,
        lastAt,
      });
    }

    res.set('X-Cache', 'MISS');
    res.set('X-Last-Message-At', lastAt);
    res.json(responseData);
  } catch (error) {
    logger.error('Error al obtener mensajes de conversación', error);
    res.status(500).json({ error: 'Error al obtener mensajes' });
  }
};

/**
 * Elimina todos los mensajes de una conversación
 */
export const clearConversationMessages = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const slotId = (req as any).slotId || 'slot-1';
    const channel = parseSupportedChannel(req.query.channel);
    if (!channel) {
      res.status(400).json({ error: 'Canal inválido o faltante para vaciar chat' });
      return;
    }

    const isUUID = (str: string) => {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      return uuidRegex.test(str);
    };

    const companyId = (req as any).user?.company_id || 'default';
    let user = isUUID(userId)
      ? await UserModel.findById(userId)
      : await UserModel.findByPhone(userId, channel, slotId, companyId);
    if (!user || String(user.company_id || '') !== String(companyId)) {
      res.status(404).json({ error: 'Usuario no encontrado' });
      return;
    }

    await MessageModel.deleteByUserId(user.id, slotId);
    res.json({ success: true, message: 'Chat vaciado con éxito' });
  } catch (error) {
    logger.error('Error al vaciar chat', error);
    res.status(500).json({ error: 'Error al vaciar chat' });
  }
};
