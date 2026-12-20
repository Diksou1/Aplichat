import axios from 'axios';
import { query } from '../config/database.js';
import { SettingsModel } from '../models/Settings.js';
import { logger } from '../utils/logger.js';
import { getMetaPageAccessToken, ensureMessengerPageSubscribed, ensureInstagramPageSubscribed } from './instagramMessagingService.js';
import {
  SOCIAL_PUBLISH_KEY,
  readSocialPublishStore,
  getSocialPublishPostStats,
  type SocialPublishPost,
  type InstagramPostStats,
} from './socialPublishService.js';

const GRAPH = 'https://graph.facebook.com/v21.0';
export const SOCIAL_COMMENT_RULES_KEY = 'social_comment_auto_reply_rules';
export const SOCIAL_COMMENT_MASTER_KEY = 'social_comment_auto_reply_master';
export const GLOBAL_POST_ID = '*';
const REPLIED_COMMENTS_KEY = 'social_comment_replied_ids';
const COMMENT_SCAN_LIMIT = 50;
const PAGE_POSTS_SCAN_LIMIT = 20;
const REPLIED_IDS_MAX = 3000;

/** Mutex en memoria: evita doble envío si webhook + poller llegan al mismo proceso. */
const inFlightCommentClaims = new Set<string>();

function claimLockKey(companyId: string, slotId: string, commentId: string): string {
  return `${companyId}::${slotId}::${commentId}`;
}

export type CommentMatchType = 'keywords' | 'any';

export type CommentAutoReplyRule = {
  id: string;
  channel: 'instagram' | 'messenger';
  /** ID interno del post en Apli Chat (sp_...) o '*' para todas las publicaciones */
  postId: string;
  /** keywords = palabras/frases clave; any = cualquier comentario entrante */
  matchType?: CommentMatchType;
  /** Palabras o frases clave (coma o salto de línea). Ignorado si matchType = any */
  trigger: string;
  /** Mensaje fijo de respuesta (sin IA). Usa {{nombre}} para etiquetar al comentarista */
  replyMessage: string;
  /** Si true, antepone @nombre y etiqueta al usuario en Facebook/Instagram */
  mentionUser?: boolean;
  enabled: boolean;
  createdAt: string;
  updatedAt?: string;
};

export type EngagementPanelData = {
  post: SocialPublishPost;
  stats: InstagramPostStats;
  rules: CommentAutoReplyRule[];
};

export type AutoReplyPanelData = {
  channel: 'instagram' | 'messenger';
  rules: CommentAutoReplyRule[];
  publishedPostsCount: number;
  /** Interruptor general Play/Pausa para todas las respuestas del canal */
  masterEnabled: boolean;
  scanReplied?: number;
};

function emptyRules(): CommentAutoReplyRule[] {
  return [];
}

export async function readCommentReplyRules(
  companyId: string,
  slotId: string
): Promise<CommentAutoReplyRule[]> {
  const raw = await SettingsModel.get(SOCIAL_COMMENT_RULES_KEY, companyId, slotId);
  if (!raw) return emptyRules();
  try {
    const parsed = JSON.parse(raw) as CommentAutoReplyRule[];
    return Array.isArray(parsed) ? parsed : emptyRules();
  } catch {
    return emptyRules();
  }
}

async function writeCommentReplyRules(
  companyId: string,
  slotId: string,
  rules: CommentAutoReplyRule[]
): Promise<void> {
  await SettingsModel.set(
    SOCIAL_COMMENT_RULES_KEY,
    JSON.stringify(rules),
    'Reglas de respuesta automática a comentarios',
    companyId,
    slotId
  );
}

export async function listRulesForPost(
  companyId: string,
  slotId: string,
  channel: 'instagram' | 'messenger',
  postId: string
): Promise<CommentAutoReplyRule[]> {
  const rules = await readCommentReplyRules(companyId, slotId);
  return rules.filter((r) => r.channel === channel && r.postId === postId);
}

export async function listGlobalRulesForChannel(
  companyId: string,
  slotId: string,
  channel: 'instagram' | 'messenger'
): Promise<CommentAutoReplyRule[]> {
  const rules = await readCommentReplyRules(companyId, slotId);
  return rules.filter((r) => r.channel === channel && r.postId === GLOBAL_POST_ID);
}

export async function getMasterAutoReplyEnabled(
  companyId: string,
  slotId: string,
  channel: 'instagram' | 'messenger'
): Promise<boolean> {
  const raw = await SettingsModel.get(SOCIAL_COMMENT_MASTER_KEY, companyId, slotId);
  if (!raw) return true;
  try {
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    if (typeof parsed?.[channel] === 'boolean') return parsed[channel];
    return true;
  } catch {
    return true;
  }
}

export async function setMasterAutoReplyEnabled(
  companyId: string,
  slotId: string,
  channel: 'instagram' | 'messenger',
  enabled: boolean
): Promise<boolean> {
  const raw = await SettingsModel.get(SOCIAL_COMMENT_MASTER_KEY, companyId, slotId);
  let store: Record<string, boolean> = { instagram: true, messenger: true };
  try {
    const parsed = raw ? (JSON.parse(raw) as Record<string, boolean>) : null;
    if (parsed && typeof parsed === 'object') {
      store = {
        instagram: parsed.instagram !== false,
        messenger: parsed.messenger !== false,
      };
    }
  } catch {
    // keep defaults
  }
  store[channel] = Boolean(enabled);
  await SettingsModel.set(
    SOCIAL_COMMENT_MASTER_KEY,
    JSON.stringify(store),
    'Interruptor general de respuestas automáticas a comentarios',
    companyId,
    slotId
  );
  return store[channel];
}

export async function getAutoReplyPanel(
  companyId: string,
  slotId: string,
  channel: 'instagram' | 'messenger'
): Promise<AutoReplyPanelData> {
  const store = await readSocialPublishStore(companyId, slotId);
  const publishedPostsCount = (store[channel] || []).filter((p) => p.status === 'published').length;
  const rules = await listGlobalRulesForChannel(companyId, slotId, channel);
  const masterEnabled = await getMasterAutoReplyEnabled(companyId, slotId, channel);

  if (channel === 'messenger') {
    void ensureMessengerPageSubscribed(companyId, slotId);
  }

  return { channel, rules, publishedPostsCount, masterEnabled };
}

export async function createCommentReplyRule(
  companyId: string,
  slotId: string,
  input: {
    channel: 'instagram' | 'messenger';
    postId: string;
    trigger: string;
    replyMessage: string;
    matchType?: CommentMatchType;
    mentionUser?: boolean;
  }
): Promise<CommentAutoReplyRule> {
  const matchType: CommentMatchType = input.matchType === 'any' ? 'any' : 'keywords';
  let trigger = String(input.trigger || '').trim();
  const replyMessage = String(input.replyMessage || '').trim();
  if (!replyMessage) throw new Error('Escribe el mensaje de respuesta');

  if (matchType === 'keywords') {
    if (parseKeywordTriggers(trigger).length === 0) {
      throw new Error('Escribe al menos una palabra o frase clave');
    }
  } else {
    trigger = '*';
  }

  const isGlobal = input.postId === GLOBAL_POST_ID;
  if (!isGlobal) {
    const store = await readSocialPublishStore(companyId, slotId);
    const post = (store[input.channel] || []).find((p) => p.id === input.postId);
    if (!post || post.status !== 'published') {
      throw new Error('Solo puedes crear reglas en publicaciones ya publicadas');
    }
  }

  const rule: CommentAutoReplyRule = {
    id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    channel: input.channel,
    postId: input.postId,
    matchType,
    trigger,
    replyMessage,
    mentionUser: input.mentionUser !== false,
    enabled: true,
    createdAt: new Date().toISOString(),
  };

  const rules = await readCommentReplyRules(companyId, slotId);
  rules.unshift(rule);
  await writeCommentReplyRules(companyId, slotId, rules);

  if (rule.enabled && (isGlobal || input.channel === 'messenger' || input.channel === 'instagram')) {
    void scanUnrepliedComments(companyId, slotId, input.channel).catch((e) =>
      logger.warn('scanUnrepliedComments after create rule', e)
    );
    if (input.channel === 'messenger') {
      void ensureMessengerPageSubscribed(companyId, slotId);
    }
    if (input.channel === 'instagram') {
      void ensureInstagramPageSubscribed(companyId, slotId);
    }
  }

  return rule;
}

export async function reorderGlobalCommentReplyRules(
  companyId: string,
  slotId: string,
  channel: 'instagram' | 'messenger',
  orderedRuleIds: string[]
): Promise<CommentAutoReplyRule[]> {
  const rules = await readCommentReplyRules(companyId, slotId);
  const globals = rules.filter((r) => r.channel === channel && r.postId === GLOBAL_POST_ID);
  const ids = orderedRuleIds.map((id) => String(id || '').trim()).filter(Boolean);
  if (!ids.length || ids.length !== globals.length) {
    throw new Error('Lista de reglas inválida');
  }
  const globalById = new Map(globals.map((g) => [g.id, g]));
  if (!ids.every((id) => globalById.has(id))) {
    throw new Error('Lista de reglas inválida');
  }

  const reorderedGlobals = ids.map((id) => globalById.get(id)!);
  const result: CommentAutoReplyRule[] = [];
  let globalIdx = 0;
  for (const rule of rules) {
    if (rule.channel === channel && rule.postId === GLOBAL_POST_ID) {
      result.push(reorderedGlobals[globalIdx++]);
    } else {
      result.push(rule);
    }
  }
  await writeCommentReplyRules(companyId, slotId, result);
  return reorderedGlobals;
}

export async function updateCommentReplyRule(
  companyId: string,
  slotId: string,
  ruleId: string,
  patch: Partial<Pick<CommentAutoReplyRule, 'trigger' | 'replyMessage' | 'enabled' | 'matchType' | 'mentionUser'>>
): Promise<CommentAutoReplyRule | null> {
  const rules = await readCommentReplyRules(companyId, slotId);
  const idx = rules.findIndex((r) => r.id === ruleId);
  if (idx < 0) return null;

  const current = rules[idx];
  const nextMatchType =
    patch.matchType !== undefined
      ? patch.matchType === 'any'
        ? 'any'
        : 'keywords'
      : getMatchType(current);

  if (patch.matchType !== undefined) current.matchType = nextMatchType;

  if (patch.trigger !== undefined) {
    const t = String(patch.trigger).trim();
    if (nextMatchType === 'keywords' && parseKeywordTriggers(t).length === 0) {
      throw new Error('Escribe al menos una palabra o frase clave');
    }
    current.trigger = nextMatchType === 'any' ? '*' : t;
  } else if (nextMatchType === 'any') {
    current.trigger = '*';
  }

  if (patch.replyMessage !== undefined) {
    const m = String(patch.replyMessage).trim();
    if (!m) throw new Error('El mensaje de respuesta no puede estar vacío');
    current.replyMessage = m;
  }
  if (patch.enabled !== undefined) current.enabled = Boolean(patch.enabled);
  if (patch.mentionUser !== undefined) current.mentionUser = Boolean(patch.mentionUser);
  current.updatedAt = new Date().toISOString();
  rules[idx] = current;
  await writeCommentReplyRules(companyId, slotId, rules);
  return current;
}

export async function deleteCommentReplyRule(
  companyId: string,
  slotId: string,
  ruleId: string
): Promise<boolean> {
  const rules = await readCommentReplyRules(companyId, slotId);
  const next = rules.filter((r) => r.id !== ruleId);
  if (next.length === rules.length) return false;
  await writeCommentReplyRules(companyId, slotId, next);
  return true;
}

export async function getEngagementPanel(
  companyId: string,
  slotId: string,
  channel: 'instagram' | 'messenger',
  postId: string
): Promise<EngagementPanelData | null> {
  const store = await readSocialPublishStore(companyId, slotId);
  const post = (store[channel] || []).find((p) => p.id === postId);
  if (!post) return null;
  const mediaId = String(post.publishedMediaId || '').trim();
  if (!mediaId && post.status !== 'published') return null;

  if (channel === 'messenger') {
    void ensureMessengerPageSubscribed(companyId, slotId);
  }

  const stats = await getSocialPublishPostStats(companyId, slotId, channel, postId);
  if (!stats) return null;

  const rules = await listRulesForPost(companyId, slotId, channel, postId);
  return { post, stats, rules };
}

/** Revisa comentarios recientes y responde los que aún no tienen respuesta (respaldo si el webhook no llegó). */
export async function scanUnrepliedComments(
  companyId: string,
  slotId: string,
  channel: 'instagram' | 'messenger',
  postId?: string
): Promise<number> {
  if (!(await getMasterAutoReplyEnabled(companyId, slotId, channel))) {
    return 0;
  }

  const globalRules = (await listGlobalRulesForChannel(companyId, slotId, channel)).filter(
    (r) => r.enabled
  );

  const store = await readSocialPublishStore(companyId, slotId);
  let posts = (store[channel] || []).filter((p) => String(p.publishedMediaId || '').trim());
  if (postId) posts = posts.filter((p) => p.id === postId);

  const creds = await getMetaPageAccessToken(channel, companyId, slotId);
  const pageId = creds?.pageId || '';
  const pageToken = creds?.pageToken || '';

  const mediaIds = new Set<string>();
  for (const post of posts) {
    const mid = String(post.publishedMediaId || '').trim();
    if (mid) mediaIds.add(mid);
  }

  if (globalRules.length > 0 && channel === 'messenger' && pageId && pageToken) {
    const pagePostIds = await fetchRecentFacebookPostIds(pageId, pageToken, PAGE_POSTS_SCAN_LIMIT);
    for (const id of pagePostIds) mediaIds.add(id);
  }

  if (mediaIds.size === 0) return 0;

  let repliedCount = 0;

  for (const publishedMediaId of mediaIds) {
    const postRules = posts.some((p) => String(p.publishedMediaId || '').trim() === publishedMediaId)
      ? (
          await Promise.all(
            posts
              .filter((p) => String(p.publishedMediaId || '').trim() === publishedMediaId)
              .map((p) => listRulesForPost(companyId, slotId, channel, p.id))
          )
        ).flat().filter((r) => r.enabled)
      : [];

    if (postRules.length === 0 && globalRules.length === 0) continue;

    let comments: Array<{
      id: string;
      text: string;
      userId?: string;
      username?: string;
    }> = [];

    try {
      if (channel === 'messenger' && pageToken) {
        comments = await fetchFacebookPostCommentsForScan(publishedMediaId, pageToken);
      } else if (channel === 'instagram') {
        const apliPost = posts.find((p) => String(p.publishedMediaId || '').trim() === publishedMediaId);
        if (apliPost) {
          const stats = await getSocialPublishPostStats(companyId, slotId, channel, apliPost.id);
          comments = (stats?.recentComments || []).map((c) => ({
            id: String(c.id || ''),
            text: String(c.text || ''),
            userId: c.userId,
            username: c.username,
          }));
        }
      }
    } catch (e: any) {
      logger.warn('scanUnrepliedComments: no se pudieron leer comentarios', {
        companyId,
        publishedMediaId: publishedMediaId.slice(0, 12),
        error: e?.message || e,
      });
      continue;
    }

    for (const c of comments) {
      const commentId = String(c.id || '').trim();
      const commentText = String(c.text || '').trim();
      if (!commentId || !commentText) continue;
      // No auto-responder a comentarios de la propia página
      if (pageId && c.userId && String(c.userId) === String(pageId)) {
        await markCommentReplied(companyId, slotId, commentId);
        continue;
      }
      if (await wasCommentReplied(companyId, slotId, commentId)) continue;

      await processIncomingSocialComment({
        channel,
        companyId,
        slotId,
        publishedMediaId,
        commentId,
        commentText,
        commenterId: c.userId,
        commenterName: c.username,
        pageId,
      });

      if (await wasCommentReplied(companyId, slotId, commentId)) repliedCount++;
    }
  }

  if (repliedCount > 0) {
    logger.info('scanUnrepliedComments: respuestas enviadas', {
      companyId,
      channel,
      repliedCount,
    });
  } else if (channel === 'instagram' && mediaIds.size > 0 && globalRules.length > 0) {
    logger.info('scanUnrepliedComments: sin respuestas nuevas', {
      companyId,
      mediaCount: mediaIds.size,
      globalRules: globalRules.length,
    });
  }
  return repliedCount;
}

function normalizeText(value: string): string {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

function getMatchType(rule: CommentAutoReplyRule): CommentMatchType {
  if (rule.matchType === 'any' || String(rule.trigger || '').trim() === '*') return 'any';
  return 'keywords';
}

function parseKeywordTriggers(trigger: string): string[] {
  return String(trigger || '')
    .split(/[\n,;|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function ruleMatchesComment(commentText: string, rule: CommentAutoReplyRule): boolean {
  if (getMatchType(rule) === 'any') {
    return Boolean(String(commentText || '').trim());
  }
  const c = normalizeText(commentText);
  if (!c) return false;
  const triggers = parseKeywordTriggers(rule.trigger);
  if (triggers.length === 0) return false;
  return triggers.some((t) => {
    const n = normalizeText(t);
    return Boolean(n && c.includes(n));
  });
}

function findAllMatchingRules(
  rules: CommentAutoReplyRule[],
  commentText: string
): CommentAutoReplyRule[] {
  return rules.filter((r) => r.enabled && ruleMatchesComment(commentText, r));
}

async function wasCommentReplied(companyId: string, slotId: string, commentId: string): Promise<boolean> {
  const claimKey = `${REPLIED_COMMENTS_KEY}:${commentId}`;
  const claimed = await SettingsModel.get(claimKey, companyId, slotId);
  if (claimed) return true;

  const raw = await SettingsModel.get(REPLIED_COMMENTS_KEY, companyId, slotId);
  if (!raw) return false;
  try {
    const ids = JSON.parse(raw) as string[];
    return Array.isArray(ids) && ids.includes(commentId);
  } catch {
    return false;
  }
}

async function markCommentReplied(companyId: string, slotId: string, commentId: string): Promise<void> {
  const claimKey = `${REPLIED_COMMENTS_KEY}:${commentId}`;
  try {
    await SettingsModel.set(
      claimKey,
      '1',
      'Claim auto-reply comentario',
      companyId,
      slotId
    );
  } catch {
    // ignore
  }

  const raw = await SettingsModel.get(REPLIED_COMMENTS_KEY, companyId, slotId);
  let ids: string[] = [];
  try {
    ids = raw ? (JSON.parse(raw) as string[]) : [];
    if (!Array.isArray(ids)) ids = [];
  } catch {
    ids = [];
  }
  if (!ids.includes(commentId)) ids.unshift(commentId);
  await SettingsModel.set(
    REPLIED_COMMENTS_KEY,
    JSON.stringify(ids.slice(0, REPLIED_IDS_MAX)),
    'Comentarios ya respondidos automáticamente',
    companyId,
    slotId
  );
}

/**
 * Claim atómico: solo el primer proceso gana y puede enviar la respuesta.
 * Evita el doble envío webhook + poller (antes get/set del JSON no era atómico).
 */
async function tryClaimCommentReply(
  companyId: string,
  slotId: string,
  commentId: string
): Promise<boolean> {
  const lockKey = claimLockKey(companyId, slotId, commentId);
  if (inFlightCommentClaims.has(lockKey)) return false;
  inFlightCommentClaims.add(lockKey);

  try {
    if (await wasCommentReplied(companyId, slotId, commentId)) {
      inFlightCommentClaims.delete(lockKey);
      return false;
    }

    const claimKey = `${REPLIED_COMMENTS_KEY}:${commentId}`;
    const result = await query(
      `INSERT INTO settings (key, value, description, company_id, slot_id)
       VALUES ($1, '1', $2, $3, $4)
       ON CONFLICT (company_id, slot_id, key) DO NOTHING
       RETURNING key`,
      [claimKey, 'Claim auto-reply comentario', companyId, slotId]
    );
    if ((result.rowCount ?? 0) === 0) {
      inFlightCommentClaims.delete(lockKey);
      return false;
    }

    // Mantener lista legible/legado
    try {
      const raw = await SettingsModel.get(REPLIED_COMMENTS_KEY, companyId, slotId);
      let ids: string[] = [];
      try {
        ids = raw ? (JSON.parse(raw) as string[]) : [];
        if (!Array.isArray(ids)) ids = [];
      } catch {
        ids = [];
      }
      if (!ids.includes(commentId)) ids.unshift(commentId);
      await SettingsModel.set(
        REPLIED_COMMENTS_KEY,
        JSON.stringify(ids.slice(0, REPLIED_IDS_MAX)),
        'Comentarios ya respondidos automáticamente',
        companyId,
        slotId
      );
    } catch {
      // el claim atómico ya basta
    }
    return true;
  } catch (e) {
    inFlightCommentClaims.delete(lockKey);
    throw e;
  }
}

function releaseCommentClaimLock(companyId: string, slotId: string, commentId: string): void {
  inFlightCommentClaims.delete(claimLockKey(companyId, slotId, commentId));
}

function facebookMentionToken(userId: string): string {
  return `@[${String(userId || '').trim()}]`;
}

async function fetchFacebookCommentAuthor(
  commentId: string,
  pageToken: string
): Promise<{ id: string; name: string } | null> {
  const res = await axios.get<{
    from?: { id?: string; name?: string };
    error?: { message?: string };
  }>(`${GRAPH}/${encodeURIComponent(commentId)}`, {
    params: { fields: 'from{id,name}', access_token: pageToken },
    validateStatus: () => true,
  });
  if (res.status >= 400 || res.data?.error) return null;
  const id = String(res.data?.from?.id || '').trim();
  if (!id) return null;
  return { id, name: String(res.data?.from?.name || '').trim() };
}

async function fetchRecentFacebookPostIds(
  pageId: string,
  pageToken: string,
  limit = PAGE_POSTS_SCAN_LIMIT
): Promise<string[]> {
  const res = await axios.get<{
    data?: Array<{ id?: string }>;
    error?: { message?: string };
  }>(`${GRAPH}/${encodeURIComponent(pageId)}/posts`, {
    params: { fields: 'id', limit, access_token: pageToken },
    validateStatus: () => true,
  });
  if (res.status >= 400 || res.data?.error) return [];
  return (res.data?.data || [])
    .map((p) => String(p?.id || '').trim())
    .filter(Boolean);
}

async function fetchFacebookPostCommentsForScan(
  fbPostId: string,
  pageToken: string,
  limit = COMMENT_SCAN_LIMIT
): Promise<Array<{ id: string; text: string; userId?: string; username?: string }>> {
  const commentsRes = await axios.get<{
    data?: Array<{
      id?: string;
      message?: string;
      from?: { id?: string; name?: string };
    }>;
    error?: { message?: string };
  }>(`${GRAPH}/${encodeURIComponent(fbPostId)}/comments`, {
    params: {
      fields: 'id,message,from{id,name}',
      limit,
      access_token: pageToken,
    },
    validateStatus: () => true,
  });
  if (commentsRes.status >= 400 || commentsRes.data?.error) return [];
  const out: Array<{ id: string; text: string; userId?: string; username?: string }> = [];
  for (const c of commentsRes.data?.data || []) {
    if (!c?.id) continue;
    out.push({
      id: String(c.id),
      text: String(c.message || '').trim(),
      userId: String(c.from?.id || '').trim() || undefined,
      username: String(c.from?.name || '').trim() || undefined,
    });
  }
  return out;
}

function replacePlainFacebookMention(text: string, name: string, userId: string): string {
  const plain = `@${String(name || '').trim().replace(/^@/, '')}`;
  const id = String(userId || '').trim();
  if (!plain || plain === '@' || !id || !text.includes(plain)) return text;
  return text.split(plain).join(facebookMentionToken(id));
}

async function replyToFacebookComment(
  commentId: string,
  message: string,
  pageToken: string
): Promise<string | null> {
  const res = await axios.post<{ id?: string; error?: { message?: string } }>(
    `${GRAPH}/${encodeURIComponent(commentId)}/comments`,
    null,
    {
      params: {
        message: message.slice(0, 8000),
        access_token: pageToken,
      },
      validateStatus: () => true,
    }
  );
  if (res.status >= 400 || res.data?.error) {
    throw new Error(res.data?.error?.message || 'No se pudo responder el comentario en Facebook');
  }
  return String(res.data?.id || '').trim() || null;
}

async function replyToInstagramComment(
  commentId: string,
  message: string,
  pageToken: string
): Promise<string | null> {
  const res = await axios.post<{ id?: string; error?: { message?: string } }>(
    `${GRAPH}/${encodeURIComponent(commentId)}/replies`,
    null,
    {
      params: { message: message.slice(0, 2200), access_token: pageToken },
      validateStatus: () => true,
    }
  );
  if (res.status >= 400 || res.data?.error) {
    throw new Error(res.data?.error?.message || 'No se pudo responder el comentario en Instagram');
  }
  return String(res.data?.id || '').trim() || null;
}

function buildReplyMessage(
  rule: CommentAutoReplyRule,
  channel: 'instagram' | 'messenger',
  commenterName?: string,
  commenterId?: string
): { text: string } {
  const name = String(commenterName || '').trim().replace(/^@/, '');
  const userId = String(commenterId || '').trim();
  let text = String(rule.replyMessage || '').trim();
  const shouldMention = rule.mentionUser !== false;

  const fbMention =
    channel === 'messenger' && shouldMention && userId ? facebookMentionToken(userId) : '';
  const igMention = channel === 'instagram' && shouldMention && name ? `@${name}` : '';
  const mentionToken = fbMention || igMention;

  if (mentionToken) {
    text = text.replace(/\{\{nombre\}\}/gi, mentionToken);
    text = text.replace(/\{\{usuario\}\}/gi, mentionToken);
    text = text.replace(/@usuario\b/gi, mentionToken);
  } else if (name) {
    text = text.replace(/\{\{nombre\}\}/gi, name);
    text = text.replace(/\{\{usuario\}\}/gi, name);
    text = text.replace(/@usuario\b/gi, `@${name}`);
  }

  const hasNamePlaceholder =
    /\{\{nombre\}\}/i.test(rule.replyMessage) ||
    /\{\{usuario\}\}/i.test(rule.replyMessage) ||
    /@usuario\b/i.test(rule.replyMessage);

  if (
    mentionToken &&
    !hasNamePlaceholder &&
    !text.includes(mentionToken) &&
    !(name && text.includes(`@${name}`))
  ) {
    text = `${mentionToken} ${text}`;
  }

  if (channel === 'messenger' && userId && name) {
    text = replacePlainFacebookMention(text, name, userId);
  }

  return { text: text.trim() };
}

export async function findPublishedPostByMediaId(
  publishedMediaId: string,
  channel: 'instagram' | 'messenger'
): Promise<{ companyId: string; slotId: string; postId: string; post: SocialPublishPost } | null> {
  const needle = String(publishedMediaId || '').trim();
  if (!needle) return null;

  const result = await query(
    `SELECT company_id, slot_id, value FROM settings WHERE key = $1 AND company_id IS NOT NULL`,
    [SOCIAL_PUBLISH_KEY]
  );

  for (const row of result.rows) {
    const companyId = String(row.company_id || '').trim();
    const slotId = String(row.slot_id || 'slot-1').trim() || 'slot-1';
    if (!companyId) continue;
    try {
      const store = JSON.parse(String(row.value || '{}')) as Record<string, SocialPublishPost[]>;
      const list = Array.isArray(store[channel]) ? store[channel] : [];
      for (const post of list) {
        const pid = String(post.publishedMediaId || '').trim();
        if (!pid || post.status !== 'published') continue;
        if (pid === needle || needle.includes(pid) || pid.includes(needle)) {
          return { companyId, slotId, postId: post.id, post };
        }
      }
    } catch {
      // ignore
    }
  }
  return null;
}

export async function processIncomingSocialComment(args: {
  channel: 'instagram' | 'messenger';
  companyId: string;
  slotId: string;
  publishedMediaId: string;
  commentId: string;
  commentText: string;
  commenterId?: string;
  commenterName?: string;
  pageId?: string;
}): Promise<void> {
  const commentId = String(args.commentId || '').trim();
  const commentText = String(args.commentText || '').trim();
  if (!commentId || !commentText) return;

  const pageIdEarly = String(args.pageId || '').trim();
  const commenterIdEarly = String(args.commenterId || '').trim();
  if (commenterIdEarly && pageIdEarly && commenterIdEarly === pageIdEarly) return;

  if (await wasCommentReplied(args.companyId, args.slotId, commentId)) return;

  // Interruptor general Play/Pausa: si está en pausa, no responde nada.
  if (!(await getMasterAutoReplyEnabled(args.companyId, args.slotId, args.channel))) {
    return;
  }

  const ctx = await findPublishedPostByMediaId(args.publishedMediaId, args.channel);

  const postRules =
    ctx && ctx.companyId === args.companyId
      ? (await listRulesForPost(args.companyId, args.slotId, args.channel, ctx.postId)).filter((r) => r.enabled)
      : [];

  const globalRules = (
    await listGlobalRulesForChannel(args.companyId, args.slotId, args.channel)
  ).filter((r) => r.enabled);

  const rules = [...postRules, ...globalRules];
  if (rules.length === 0) return;

  // Todas las reglas que coinciden, en orden de lista (1º arriba → 2º → 3º…).
  // Un solo comentario del usuario dispara la secuencia UNA vez (claim atómico abajo).
  const matched = findAllMatchingRules(rules, commentText);
  if (matched.length === 0) return;

  const creds = await getMetaPageAccessToken(args.channel, args.companyId, args.slotId);
  if (!creds?.pageToken) {
    logger.warn('processIncomingSocialComment: sin token de página', args);
    return;
  }

  const pageId = pageIdEarly || String(creds.pageId || '').trim();
  let commenterId = commenterIdEarly;
  let commenterName = String(args.commenterName || '').trim();
  if (args.channel === 'messenger' && (!commenterId || !commenterName)) {
    const author = await fetchFacebookCommentAuthor(commentId, creds.pageToken);
    if (author) {
      if (!commenterId) commenterId = author.id;
      if (!commenterName) commenterName = author.name;
    }
  }

  // Re-chequear autor de la página después de enriquecer (webhooks a veces omiten `from`).
  if (commenterId && pageId && commenterId === pageId) {
    await markCommentReplied(args.companyId, args.slotId, commentId);
    return;
  }
  // Sin autor fiable en Messenger: no responder a ciegas (podría ser eco del bot).
  if (args.channel === 'messenger' && !commenterId) {
    logger.warn('processIncomingSocialComment: sin autor, se omite para evitar loop', {
      commentId: commentId.slice(0, 16),
      companyId: args.companyId,
    });
    return;
  }

  // Claim atómico ANTES de enviar: solo un ganador entre webhook + poller.
  const claimed = await tryClaimCommentReply(args.companyId, args.slotId, commentId);
  if (!claimed) {
    logger.info('processIncomingSocialComment: comentario ya reclamado, se omite', {
      commentId: commentId.slice(0, 16),
      companyId: args.companyId,
    });
    return;
  }

  try {
    let sent = 0;
    for (let i = 0; i < matched.length; i++) {
      const rule = matched[i];
      const { text } = buildReplyMessage(rule, args.channel, commenterName, commenterId);
      if (!text) continue;

      // Pequeña pausa entre respuestas para respetar orden en el hilo de Facebook.
      if (sent > 0) {
        await new Promise((r) => setTimeout(r, 700));
      }

      const replyId =
        args.channel === 'messenger'
          ? await replyToFacebookComment(commentId, text, creds.pageToken)
          : await replyToInstagramComment(commentId, text, creds.pageToken);

      if (replyId) {
        await markCommentReplied(args.companyId, args.slotId, replyId);
      }
      sent++;

      logger.info('Respuesta automática a comentario enviada', {
        channel: args.channel,
        companyId: args.companyId,
        postId: ctx?.postId || GLOBAL_POST_ID,
        ruleId: rule.id,
        commentId,
        replyId: replyId || undefined,
        global: rule.postId === GLOBAL_POST_ID,
        matchType: getMatchType(rule),
        sequenceIndex: i + 1,
        sequenceTotal: matched.length,
      });
    }
  } catch (e: any) {
    logger.error('processIncomingSocialComment failed', {
      channel: args.channel,
      companyId: args.companyId,
      error: e?.message || e,
    });
  } finally {
    releaseCommentClaimLock(args.companyId, args.slotId, commentId);
  }
}

/** Revisa comentarios pendientes en todas las empresas con reglas activas (cada ~45s en background). */
export async function processAllSocialCommentAutoReplies(): Promise<void> {
  const result = await query(
    `SELECT DISTINCT company_id, slot_id FROM settings WHERE key = $1 AND company_id IS NOT NULL`,
    [SOCIAL_COMMENT_RULES_KEY]
  );

  for (const row of result.rows) {
    const companyId = String(row.company_id || '').trim();
    const slotId = String(row.slot_id || 'slot-1').trim() || 'slot-1';
    if (!companyId) continue;

    const rules = await readCommentReplyRules(companyId, slotId);
    const enabled = rules.filter((r) => r.enabled);
    if (enabled.length === 0) continue;

    const channels = new Set<'instagram' | 'messenger'>();
    for (const r of enabled) channels.add(r.channel);

    for (const channel of channels) {
      try {
        await scanUnrepliedComments(companyId, slotId, channel);
        if (channel === 'messenger') {
          void ensureMessengerPageSubscribed(companyId, slotId);
        }
        if (channel === 'instagram') {
          void ensureInstagramPageSubscribed(companyId, slotId);
        }
      } catch (e: any) {
        logger.warn('processAllSocialCommentAutoReplies', {
          companyId,
          channel,
          error: e?.message || e,
        });
      }
    }
  }
}
