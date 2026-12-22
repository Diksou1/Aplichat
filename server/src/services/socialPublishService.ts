import axios from 'axios';
import sharp from 'sharp';
import { query } from '../config/database.js';
import { SettingsModel } from '../models/Settings.js';
import { logger } from '../utils/logger.js';
import { getMetaPageAccessToken, ensureInstagramTokenValid, ensureMessengerTokenValid, refreshMessengerPageAccessToken } from './instagramMessagingService.js';
import { ensureTikTokAccessToken, publishTikTokVideo } from './tiktokService.js';
import {
  getSignedUrl,
  uploadFileToStorage,
  downloadFileFromStorage,
  deleteFileFromStorage,
} from './storageService.js';

export const SOCIAL_PUBLISH_KEY = 'social_publish_posts';

export type SocialPublishPost = {
  id: string;
  channel: 'instagram' | 'messenger' | 'tiktok';
  postType: 'reel' | 'image' | 'video' | 'post';
  caption: string;
  mediaName: string;
  mediaUrl: string;
  scheduledAt: string;
  status: 'scheduled' | 'draft' | 'published' | 'failed' | 'publishing';
  createdAt: string;
  publishedAt?: string;
  publishedMediaId?: string;
  publishError?: string;
};

type SocialPublishStore = Record<string, SocialPublishPost[]>;

const GRAPH = 'https://graph.facebook.com/v21.0';
/** Evita publicar el mismo post dos veces en paralelo (scheduler + panel + reintentos). */
const publishInFlight = new Set<string>();

function publishLockKey(companyId: string, slotId: string, postId: string): string {
  return `${companyId}:${slotId}:${postId}`;
}
/** Instagram feed: entre 4:5 (0.8) y 1.91:1 */
const IG_MIN_RATIO = 4 / 5;
const IG_MAX_RATIO = 1.91;
const IG_MIN_WIDTH = 320;

function metaApiErrorMessage(data: unknown, fallback: string): string {
  const err = (data as { error?: { message?: string; error_user_msg?: string } })?.error;
  return String(err?.error_user_msg || err?.message || fallback).trim() || fallback;
}

function axiosErrorMessage(error: unknown, fallback: string): string {
  const e = error as {
    response?: { data?: { error?: { message?: string; error_user_msg?: string } } };
    message?: string;
  };
  return metaApiErrorMessage(e?.response?.data, e?.message || fallback);
}

/** Resuelve ruta GCS o URL HTTP para que Instagram/Meta pueda descargar el archivo. */
async function resolvePublishMediaUrl(mediaUrl: string): Promise<string> {
  const trimmed = String(mediaUrl || '').trim();
  if (!trimmed) return trimmed;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    if (/^https?:\/\/ibb\.co\//i.test(trimmed) && !/i\.ibb\.co/i.test(trimmed)) {
      throw new Error('Vuelve a subir la imagen: enlace antiguo de ImgBB no compatible.');
    }
    return trimmed;
  }
  const signed = await getSignedUrl(trimmed);
  if (!signed) {
    throw new Error('No se pudo generar URL de la imagen en almacenamiento');
  }
  return signed;
}

async function loadMediaBuffer(mediaUrl: string): Promise<Buffer> {
  const trimmed = String(mediaUrl || '').trim();
  if (!trimmed) throw new Error('Sin archivo de imagen');
  if (/^https?:\/\//i.test(trimmed)) {
    const res = await axios.get<ArrayBuffer>(trimmed, {
      responseType: 'arraybuffer',
      timeout: 60000,
      maxContentLength: 20 * 1024 * 1024,
      validateStatus: (status) => status < 400,
    });
    return Buffer.from(res.data);
  }
  return downloadFileFromStorage(trimmed);
}

/** Ajusta relación de aspecto y formato para Instagram Content Publishing API. */
async function normalizeImageForInstagram(input: Buffer): Promise<Buffer> {
  const rotated = sharp(input).rotate();
  const meta = await rotated.metadata();
  let width = meta.width || 0;
  let height = meta.height || 0;
  if (!width || !height) {
    throw new Error('La imagen no tiene dimensiones válidas. Sube un JPG o PNG estándar.');
  }

  let pipeline = rotated;
  const ratio = width / height;

  if (ratio < IG_MIN_RATIO) {
    const targetWidth = Math.ceil(height * IG_MIN_RATIO);
    const padLeft = Math.floor((targetWidth - width) / 2);
    const padRight = targetWidth - width - padLeft;
    pipeline = sharp(input).rotate().extend({
      left: padLeft,
      right: padRight,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    });
    width = targetWidth;
  } else if (ratio > IG_MAX_RATIO) {
    const targetHeight = Math.ceil(width / IG_MAX_RATIO);
    const padTop = Math.floor((targetHeight - height) / 2);
    const padBottom = targetHeight - height - padTop;
    pipeline = sharp(input).rotate().extend({
      top: padTop,
      bottom: padBottom,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    });
    height = targetHeight;
  }

  if (width < IG_MIN_WIDTH) {
    pipeline = pipeline.resize({ width: IG_MIN_WIDTH });
  }

  return pipeline.jpeg({ quality: 92, mozjpeg: true }).toBuffer();
}

/** Convierte la imagen a JPEG con relación de aspecto válida y devuelve URL pública firmada. */
async function resolveInstagramImageUrl(
  mediaUrl: string,
  slotId: string
): Promise<string> {
  const buffer = await loadMediaBuffer(mediaUrl);
  const normalized = await normalizeImageForInstagram(buffer);
  const { destination } = await uploadFileToStorage(
    {
      buffer: normalized,
      originalname: `ig-publish-${Date.now()}.jpg`,
      mimetype: 'image/jpeg',
    },
    'image',
    slotId
  );
  const signed = await getSignedUrl(destination);
  if (!signed) {
    throw new Error('No se pudo preparar la imagen para Instagram');
  }
  return signed;
}

function emptyStore(): SocialPublishStore {
  return { instagram: [], messenger: [], tiktok: [] };
}

export async function readSocialPublishStore(
  companyId: string,
  slotId: string
): Promise<SocialPublishStore> {
  const raw = await SettingsModel.get(SOCIAL_PUBLISH_KEY, companyId, slotId);
  if (!raw) return emptyStore();
  try {
    const parsed = JSON.parse(raw) as SocialPublishStore;
    return {
      instagram: Array.isArray(parsed.instagram) ? parsed.instagram : [],
      messenger: Array.isArray(parsed.messenger) ? parsed.messenger : [],
      tiktok: Array.isArray(parsed.tiktok) ? parsed.tiktok : [],
    };
  } catch {
    return emptyStore();
  }
}

export async function writeSocialPublishStore(
  companyId: string,
  slotId: string,
  store: SocialPublishStore
): Promise<void> {
  await SettingsModel.set(
    SOCIAL_PUBLISH_KEY,
    JSON.stringify(store),
    'Publicaciones programadas en redes sociales',
    companyId,
    slotId
  );
}

async function getInstagramPublishCredentials(companyId: string, slotId: string) {
  const igUserId = String(
    (await SettingsModel.get('instagram_business_account_id', companyId, slotId)) || ''
  ).trim();
  if (!igUserId) throw new Error('Instagram Business no vinculado. Reconecta en Ajustes.');

  const creds = await getMetaPageAccessToken('instagram', companyId, slotId);
  const pageToken = String(creds?.pageToken || '').trim();
  if (!pageToken) {
    throw new Error('No se obtuvo token de página para publicar. Reconecta Instagram en Ajustes → Integraciones.');
  }

  return { igUserId, accessToken: pageToken };
}

async function waitForInstagramContainer(
  creationId: string,
  accessToken: string,
  maxWaitMs = 180000
): Promise<'FINISHED' | 'PUBLISHED'> {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    const res = await axios.get<{ status_code?: string; status?: string; error?: { message?: string } }>(
      `${GRAPH}/${creationId}`,
      { params: { fields: 'status_code,status', access_token: accessToken }, validateStatus: () => true }
    );
    if (res.status >= 400) {
      throw new Error(metaApiErrorMessage(res.data, 'Instagram rechazó el archivo al procesarlo'));
    }
    const code = String(res.data?.status_code || res.data?.status || '').toUpperCase();
    if (code === 'FINISHED') return 'FINISHED';
    if (code === 'PUBLISHED') return 'PUBLISHED';
    if (code === 'ERROR' || code === 'EXPIRED') {
      throw new Error('Instagram no pudo procesar el archivo (estado: ' + code + ')');
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error('Instagram tardó demasiado en procesar el archivo');
}

export async function publishInstagramContentPost(args: {
  companyId: string;
  slotId: string;
  postType: string;
  caption: string;
  mediaUrl: string;
}): Promise<{ mediaId: string }> {
  const { igUserId, accessToken } = await getInstagramPublishCredentials(args.companyId, args.slotId);
  const type = String(args.postType || 'image').toLowerCase();
  const mediaUrl =
    type === 'reel' || type === 'video'
      ? await resolvePublishMediaUrl(String(args.mediaUrl || '').trim())
      : await resolveInstagramImageUrl(String(args.mediaUrl || '').trim(), args.slotId);
  if (!/^https?:\/\//i.test(mediaUrl)) {
    throw new Error('La imagen o video debe tener una URL pública accesible para Instagram');
  }

  const params: Record<string, string> = {
    access_token: accessToken,
    caption: String(args.caption || '').slice(0, 2200),
  };

  if (type === 'reel' || type === 'video') {
    params.media_type = type === 'reel' ? 'REELS' : 'VIDEO';
    params.video_url = mediaUrl;
  } else {
    params.image_url = mediaUrl;
  }

  const createRes = await axios.post<{ id?: string; error?: { message?: string } }>(
    `${GRAPH}/${igUserId}/media`,
    null,
    { params, validateStatus: () => true }
  );
  const creationId = createRes.data?.id;
  if (!createRes.data || createRes.status >= 400 || !creationId) {
    throw new Error(metaApiErrorMessage(createRes.data, 'No se pudo crear el borrador en Instagram'));
  }

  const containerStatus = await waitForInstagramContainer(creationId, accessToken);
  if (containerStatus === 'PUBLISHED') {
    logger.info('Instagram container already published', { companyId: args.companyId, creationId, type });
    return { mediaId: creationId };
  }

  const pubRes = await axios.post<{ id?: string; error?: { message?: string } }>(
    `${GRAPH}/${igUserId}/media_publish`,
    null,
    { params: { creation_id: creationId, access_token: accessToken }, validateStatus: () => true }
  );
  const mediaId = pubRes.data?.id;
  if (!pubRes.data || pubRes.status >= 400 || !mediaId) {
    throw new Error(metaApiErrorMessage(pubRes.data, 'No se pudo publicar en Instagram'));
  }

  logger.info('Instagram content published', { companyId: args.companyId, mediaId, type });
  return { mediaId };
}

/** Publica en la página de Facebook vinculada a Messenger (feed o foto). */
export async function publishFacebookPagePost(args: {
  companyId: string;
  slotId: string;
  postType: string;
  caption: string;
  mediaUrl: string;
}): Promise<{ postId: string }> {
  const creds = await getMetaPageAccessToken('messenger', args.companyId, args.slotId);
  if (!creds?.pageToken || !creds.pageId) {
    throw new Error('Facebook no conectado. Reconecta en Ajustes → Integraciones → Messenger.');
  }

  const caption = String(args.caption || '').trim();
  const mediaUrl = String(args.mediaUrl || '').trim();
  const type = String(args.postType || 'post').toLowerCase();
  const { pageId, pageToken } = creds;

  if (mediaUrl) {
    const resolved = await resolvePublishMediaUrl(mediaUrl);
    if (!/^https?:\/\//i.test(resolved)) {
      throw new Error('La imagen debe tener una URL pública accesible para Facebook');
    }

    if (type === 'video' || type === 'reel') {
      const res = await axios.post<{ id?: string; error?: { message?: string } }>(
        `${GRAPH}/${pageId}/videos`,
        null,
        {
          params: {
            file_url: resolved,
            description: caption.slice(0, 63206),
            access_token: pageToken,
          },
          validateStatus: () => true,
        }
      );
      const postId = res.data?.id;
      if (!postId || res.status >= 400) {
        throw new Error(metaApiErrorMessage(res.data, 'No se pudo publicar el video en Facebook'));
      }
      logger.info('Facebook video published', { companyId: args.companyId, postId });
      return { postId };
    }

    const res = await axios.post<{ id?: string; post_id?: string; error?: { message?: string } }>(
      `${GRAPH}/${pageId}/photos`,
      null,
      {
        params: {
          url: resolved,
          caption: caption.slice(0, 63206),
          access_token: pageToken,
        },
        validateStatus: () => true,
      }
    );
    const postId = res.data?.post_id || res.data?.id;
    if (!postId || res.status >= 400) {
      throw new Error(metaApiErrorMessage(res.data, 'No se pudo publicar la foto en Facebook'));
    }
    logger.info('Facebook photo published', { companyId: args.companyId, postId });
    return { postId };
  }

  if (!caption) {
    throw new Error('Escribe un texto o sube una imagen para publicar en Facebook');
  }

  const res = await axios.post<{ id?: string; error?: { message?: string } }>(
    `${GRAPH}/${pageId}/feed`,
    null,
    {
      params: {
        message: caption.slice(0, 63206),
        access_token: pageToken,
      },
      validateStatus: () => true,
    }
  );
  const postId = res.data?.id;
  if (!postId || res.status >= 400) {
    throw new Error(metaApiErrorMessage(res.data, 'No se pudo publicar en Facebook'));
  }
  logger.info('Facebook feed post published', { companyId: args.companyId, postId });
  return { postId };
}

async function ensureMessengerPageReady(
  companyId: string,
  slotId: string
): Promise<{ ok: boolean; error?: string; needsReconnect?: boolean }> {
  const tokenCheck = await ensureMessengerTokenValid(companyId, slotId);
  if (!tokenCheck.ok) {
    return {
      ok: false,
      needsReconnect: true,
      error: 'Token de Facebook expirado. Ve a Ajustes → Integraciones → Messenger y reconecta.',
    };
  }

  let creds = await getMetaPageAccessToken('messenger', companyId, slotId);
  if (!creds?.pageToken || !creds.pageId) {
    creds = await refreshMessengerPageAccessToken(companyId, slotId);
  }
  if (!creds?.pageToken || !creds.pageId) {
    return {
      ok: false,
      needsReconnect: true,
      error: 'Facebook no conectado. Ve a Ajustes → Integraciones → Messenger.',
    };
  }

  try {
    const res = await axios.get(`${GRAPH}/me`, {
      params: { fields: 'id', access_token: creds.pageToken },
      validateStatus: () => true,
    });
    if (res.status < 400 && res.data?.id) return { ok: true };

    const metaErr = String(res.data?.error?.message || '');
    const refreshed = await refreshMessengerPageAccessToken(companyId, slotId);
    if (refreshed?.pageToken) {
      const retry = await axios.get(`${GRAPH}/me`, {
        params: { fields: 'id', access_token: refreshed.pageToken },
        validateStatus: () => true,
      });
      if (retry.status < 400 && retry.data?.id) return { ok: true };
    }

    const isExpired =
      metaErr.toLowerCase().includes('session has expired') ||
      metaErr.toLowerCase().includes('access token');
    return {
      ok: false,
      needsReconnect: isExpired,
      error: isExpired
        ? 'Token de Facebook expirado. Ve a Ajustes → Integraciones → Messenger y reconecta.'
        : metaErr || 'Token de Facebook inválido',
    };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'validate_failed' };
  }
}

export async function tryPublishSocialPost(
  companyId: string,
  slotId: string,
  post: SocialPublishPost,
  force = false
): Promise<SocialPublishPost> {
  if (post.channel !== 'instagram' && post.channel !== 'messenger' && post.channel !== 'tiktok') {
    return {
      ...post,
      status: 'failed',
      publishError: 'Canal de publicación no soportado',
    };
  }

  if (post.status === 'published' || post.status === 'publishing') return post;

  const lockKey = publishLockKey(companyId, slotId, post.id);
  if (publishInFlight.has(lockKey)) {
    logger.info('tryPublishSocialPost: publicación ya en curso', { postId: post.id });
    return post;
  }

  const dueAt = new Date(post.scheduledAt).getTime();
  if (Number.isNaN(dueAt)) {
    return { ...post, status: 'failed', publishError: 'Fecha de publicación inválida' };
  }

  if (!force && dueAt > Date.now() + 30_000) {
    return { ...post, status: 'scheduled' };
  }

  // Releer estado en DB: otro proceso pudo publicar o reclamar este post.
  const store = await readSocialPublishStore(companyId, slotId);
  const channel = post.channel;
  const latest = (store[channel] || []).find((p) => p.id === post.id);
  if (!latest) return post;
  if (latest.status === 'published') return latest;
  if (latest.status === 'publishing') return latest;

  publishInFlight.add(lockKey);
  latest.status = 'publishing';
  latest.publishError = undefined;
  store[channel] = (store[channel] || []).map((p) => (p.id === post.id ? latest : p));
  await writeSocialPublishStore(companyId, slotId, store);
  post = { ...latest };

  const tokenCheck =
    post.channel === 'instagram'
      ? await ensureInstagramTokenValid(companyId, slotId)
      : post.channel === 'tiktok'
        ? await ensureTikTokAccessToken(companyId, slotId)
        : await ensureMessengerPageReady(companyId, slotId);
  if (!tokenCheck.ok) {
    publishInFlight.delete(lockKey);
    const errMsg =
      ('error' in tokenCheck ? tokenCheck.error : undefined) ||
      (post.channel === 'instagram'
        ? 'Token de Instagram vencido. Reconecta en Ajustes → Integraciones → Instagram.'
        : post.channel === 'tiktok'
          ? 'TikTok no conectado. Reconecta en Ajustes → Integraciones → TikTok.'
          : 'Facebook no conectado. Reconecta en Ajustes → Integraciones → Messenger.');
    const failed = {
      ...post,
      status: 'failed' as const,
      publishError: errMsg,
    };
    await updatePostInStore(companyId, slotId, channel, failed);
    return failed;
  }

  try {
    const publishedMediaId =
      post.channel === 'instagram'
        ? (
            await publishInstagramContentPost({
              companyId,
              slotId,
              postType: post.postType,
              caption: post.caption,
              mediaUrl: post.mediaUrl,
            })
          ).mediaId
        : post.channel === 'tiktok'
          ? (
              await publishTikTokVideo({
                companyId,
                slotId,
                caption: post.caption,
                mediaUrl: post.mediaUrl,
              })
            ).publishId
          : (
              await publishFacebookPagePost({
                companyId,
                slotId,
                postType: post.postType,
                caption: post.caption,
                mediaUrl: post.mediaUrl,
              })
            ).postId;
    const published = {
      ...post,
      status: 'published' as const,
      publishedAt: new Date().toISOString(),
      publishedMediaId,
      publishError: undefined,
    };
    await updatePostInStore(companyId, slotId, channel, published);
    return published;
  } catch (e: any) {
    logger.error('tryPublishSocialPost failed', {
      postId: post.id,
      channel: post.channel,
      error: e?.message || e,
    });

    if (post.channel === 'instagram') {
      const recovered = await recoverInstagramPublishIfLive(companyId, slotId, post);
      if (recovered) {
        await updatePostInStore(companyId, slotId, channel, recovered);
        return recovered;
      }
    }

    const failed = {
      ...post,
      status: 'failed' as const,
      publishError: axiosErrorMessage(
        e,
        post.channel === 'instagram'
          ? 'Error al publicar en Instagram'
          : post.channel === 'tiktok'
            ? 'Error al publicar en TikTok'
            : 'Error al publicar en Facebook'
      ),
    };
    await updatePostInStore(companyId, slotId, channel, failed);
    return failed;
  } finally {
    publishInFlight.delete(lockKey);
  }
}

async function updatePostInStore(
  companyId: string,
  slotId: string,
  channel: SocialPublishPost['channel'],
  post: SocialPublishPost
): Promise<void> {
  const store = await readSocialPublishStore(companyId, slotId);
  store[channel] = (store[channel] || []).map((p) => (p.id === post.id ? post : p));
  await writeSocialPublishStore(companyId, slotId, store);
}

export async function processDueSocialPublishPosts(): Promise<void> {
  const result = await query(
    `SELECT company_id, slot_id, value FROM settings WHERE key = $1 AND company_id IS NOT NULL`,
    [SOCIAL_PUBLISH_KEY]
  );

  for (const row of result.rows) {
    const companyId = String(row.company_id || '').trim();
    const slotId = String(row.slot_id || 'slot-1').trim() || 'slot-1';
    if (!companyId) continue;

    let store: SocialPublishStore;
    try {
      store = JSON.parse(String(row.value || '{}'));
    } catch {
      continue;
    }

    let changed = false;
    for (const channel of ['instagram', 'messenger', 'tiktok'] as const) {
      const list = Array.isArray(store[channel]) ? store[channel] : [];
      const next: SocialPublishPost[] = [];
      for (const raw of list) {
        const post = raw as SocialPublishPost;
        // Solo programados: los fallidos se reintentan manualmente con el botón.
        if (post.status !== 'scheduled') {
          next.push(post);
          continue;
        }
        const updated = await tryPublishSocialPost(companyId, slotId, post);
        if (JSON.stringify(updated) !== JSON.stringify(post)) changed = true;
        next.push(updated);
      }
      store[channel] = next;
    }

    if (changed) {
      await writeSocialPublishStore(companyId, slotId, {
        instagram: store.instagram || [],
        messenger: store.messenger || [],
        tiktok: store.tiktok || [],
      });
    }
  }
}

export type SocialPublishPostClient = SocialPublishPost & { mediaPreviewUrl?: string };

async function enrichPostForClient(post: SocialPublishPost): Promise<SocialPublishPostClient> {
  let mediaPreviewUrl = String(post.mediaUrl || '').trim();
  if (mediaPreviewUrl && !mediaPreviewUrl.startsWith('http')) {
    mediaPreviewUrl = (await getSignedUrl(mediaPreviewUrl)) || mediaPreviewUrl;
  }
  return { ...post, mediaPreviewUrl };
}

/** Devuelve lista con miniaturas firmadas (no publica: eso lo hace el scheduler). */
export async function listSocialPublishPostsForClient(
  companyId: string,
  slotId: string,
  channel: SocialPublishPost['channel']
): Promise<SocialPublishPostClient[]> {
  if (channel === 'instagram') {
    try {
      await syncInstagramPostStatusesFromApi(companyId, slotId);
    } catch (e: any) {
      logger.warn('listSocialPublishPostsForClient: sync IG', { companyId, error: e?.message || e });
    }
  }

  const store = await readSocialPublishStore(companyId, slotId);
  const list = Array.isArray(store[channel]) ? [...store[channel]] : [];

  return Promise.all(
    list
      .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
      .map(enrichPostForClient)
  );
}

export async function retrySocialPublishPostById(
  companyId: string,
  slotId: string,
  channel: SocialPublishPost['channel'],
  id: string
): Promise<SocialPublishPostClient | null> {
  const store = await readSocialPublishStore(companyId, slotId);
  const list = store[channel] || [];
  const idx = list.findIndex((p) => p.id === id);
  if (idx < 0) return null;

  const updated = await tryPublishSocialPost(
    companyId,
    slotId,
    { ...list[idx], status: 'scheduled', publishError: undefined },
    true
  );
  list[idx] = updated;
  store[channel] = list;
  await writeSocialPublishStore(companyId, slotId, store);
  return enrichPostForClient(updated);
}

function extractStoragePath(mediaUrl: string): string | null {
  const trimmed = String(mediaUrl || '').trim();
  if (!trimmed) return null;
  if (!/^https?:\/\//i.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname === 'storage.googleapis.com') {
      const segments = url.pathname.split('/').filter(Boolean);
      if (segments.length >= 2) return segments.slice(1).join('/');
    }
  } catch {
    // ignore
  }
  return null;
}

function isMediaUrlReferenced(
  store: SocialPublishStore,
  mediaUrl: string,
  excludePostId: string
): boolean {
  const target = String(mediaUrl || '').trim();
  if (!target) return false;
  for (const ch of ['instagram', 'messenger', 'tiktok'] as const) {
    for (const p of store[ch] || []) {
      if (p.id === excludePostId) continue;
      if (String(p.mediaUrl || '').trim() === target) return true;
    }
  }
  return false;
}

/** Elimina el post de la base de datos y la imagen/archivo en GCS si no la usa otro post. */
export async function deleteSocialPublishPostById(
  companyId: string,
  slotId: string,
  channel: SocialPublishPost['channel'],
  id: string
): Promise<boolean> {
  const store = await readSocialPublishStore(companyId, slotId);
  const list = store[channel] || [];
  const removed = list.find((p) => p.id === id);
  if (!removed) return false;

  store[channel] = list.filter((p) => p.id !== id);
  await writeSocialPublishStore(companyId, slotId, store);

  const mediaUrl = String(removed.mediaUrl || '').trim();
  if (mediaUrl && !isMediaUrlReferenced(store, mediaUrl, id)) {
    const storagePath = extractStoragePath(mediaUrl);
    if (storagePath) {
      try {
        await deleteFileFromStorage(storagePath);
        logger.info('Publicación social: archivo eliminado de GCS', {
          companyId,
          postId: id,
          path: storagePath,
        });
      } catch (e: any) {
        logger.warn('Publicación social: no se pudo borrar archivo GCS', {
          companyId,
          postId: id,
          path: storagePath,
          error: e?.message || e,
        });
      }
    }
  }

  return true;
}

export type InstagramPostComment = {
  id: string;
  text: string;
  username?: string;
  userId?: string;
  timestamp?: string;
};

export type InstagramPostStats = {
  commentsCount: number;
  likesCount: number;
  recentComments: InstagramPostComment[];
};

function normalizeCaptionForMatch(value: string): string {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .slice(0, 120);
}

function looksLikeLocalFilename(value: string): boolean {
  const s = String(value || '').trim();
  if (!s) return true;
  return (
    /\.(jpe?g|png|gif|jfif|webp|heic|mp4|mov|avi)$/i.test(s) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(s)
  );
}

type IgMediaRow = { id?: string; caption?: string; timestamp?: string };

async function fetchRecentInstagramMedia(
  companyId: string,
  slotId: string
): Promise<{ igUserId: string; accessToken: string; media: IgMediaRow[] } | null> {
  const tokenCheck = await ensureInstagramTokenValid(companyId, slotId);
  if (!tokenCheck.ok) return null;

  let igUserId: string;
  let accessToken: string;
  try {
    ({ igUserId, accessToken } = await getInstagramPublishCredentials(companyId, slotId));
  } catch {
    return null;
  }

  const res = await axios.get<{
    data?: IgMediaRow[];
    error?: { message?: string };
  }>(`${GRAPH}/${encodeURIComponent(igUserId)}/media`, {
    params: {
      fields: 'id,caption,timestamp',
      limit: 40,
      access_token: accessToken,
    },
    validateStatus: () => true,
  });

  if (res.status >= 400 || !Array.isArray(res.data?.data)) return null;
  return { igUserId, accessToken, media: res.data!.data! };
}

function matchApliPostToIgMedia(
  post: SocialPublishPost,
  media: IgMediaRow[],
  claimedIds: Set<string>
): IgMediaRow | undefined {
  const captionNeedle = normalizeCaptionForMatch(post.caption || '');
  const hasRealCaption = Boolean(captionNeedle) && !looksLikeLocalFilename(post.caption || '');
  const scheduledMs = new Date(post.scheduledAt || post.createdAt || 0).getTime();
  const timeWindowMs = hasRealCaption ? 72 * 60 * 60 * 1000 : 6 * 60 * 60 * 1000;

  const candidates = media.filter((m) => {
    if (!m?.id || claimedIds.has(String(m.id))) return false;
    const ts = m.timestamp ? Date.parse(m.timestamp) : NaN;
    const timeOk =
      !Number.isFinite(scheduledMs) ||
      !Number.isFinite(ts) ||
      Math.abs(ts - scheduledMs) < timeWindowMs;
    if (!timeOk) return false;

    if (hasRealCaption) {
      const cap = normalizeCaptionForMatch(m.caption || '');
      return (
        cap === captionNeedle ||
        (captionNeedle.length >= 6 && cap.includes(captionNeedle)) ||
        (cap.length >= 6 && captionNeedle.includes(cap))
      );
    }

    // Sin caption real (solo nombre de archivo): emparejar por hora con media reciente.
    const cap = normalizeCaptionForMatch(m.caption || '');
    return !cap || looksLikeLocalFilename(m.caption || '');
  });

  if (candidates.length === 0) return undefined;
  if (!Number.isFinite(scheduledMs)) return candidates[0];

  return candidates.sort((a, b) => {
    const da = Math.abs(Date.parse(a.timestamp || '') - scheduledMs);
    const db = Math.abs(Date.parse(b.timestamp || '') - scheduledMs);
    return (Number.isFinite(da) ? da : Infinity) - (Number.isFinite(db) ? db : Infinity);
  })[0];
}

/** Si Instagram publicó pero Apli quedó en "failed", enlaza el media ID real para estadísticas. */
export async function syncInstagramPostStatusesFromApi(
  companyId: string,
  slotId: string
): Promise<number> {
  const store = await readSocialPublishStore(companyId, slotId);
  const list = store.instagram || [];
  const candidates = list.filter(
    (p) =>
      !String(p.publishedMediaId || '').trim() &&
      (p.status === 'failed' ||
        p.status === 'publishing' ||
        (p.status === 'published' && !p.publishedMediaId))
  );
  if (candidates.length === 0) return 0;

  const fetched = await fetchRecentInstagramMedia(companyId, slotId);
  if (!fetched) return 0;

  const claimedIds = new Set(
    list.map((p) => String(p.publishedMediaId || '').trim()).filter(Boolean)
  );

  let synced = 0;
  for (const post of candidates) {
    const match = matchApliPostToIgMedia(post, fetched.media, claimedIds);
    if (match?.id) {
      claimedIds.add(String(match.id));
      post.status = 'published';
      post.publishedMediaId = String(match.id);
      post.publishedAt = match.timestamp || post.publishedAt || new Date().toISOString();
      post.publishError = undefined;
      synced++;
    }
  }

  if (synced > 0) {
    store.instagram = list;
    await writeSocialPublishStore(companyId, slotId, store);
    logger.info('syncInstagramPostStatusesFromApi', { companyId, slotId, synced });
  }
  return synced;
}

/** Tras un error de Meta, comprueba si la foto igual quedó publicada (para no marcar FALLÓ falso). */
async function recoverInstagramPublishIfLive(
  companyId: string,
  slotId: string,
  post: SocialPublishPost
): Promise<SocialPublishPost | null> {
  try {
    const fetched = await fetchRecentInstagramMedia(companyId, slotId);
    if (!fetched) return null;
    const claimed = new Set<string>();
    const match = matchApliPostToIgMedia(post, fetched.media, claimed);
    if (!match?.id) return null;
    logger.info('recoverInstagramPublishIfLive', {
      companyId,
      slotId,
      postId: post.id,
      mediaId: match.id,
    });
    return {
      ...post,
      status: 'published',
      publishedMediaId: String(match.id),
      publishedAt: match.timestamp || new Date().toISOString(),
      publishError: undefined,
    };
  } catch (e: any) {
    logger.warn('recoverInstagramPublishIfLive failed', { error: e?.message || e });
    return null;
  }
}

export async function getInstagramPostStats(
  companyId: string,
  slotId: string,
  postId: string
): Promise<InstagramPostStats | null> {
  const store = await readSocialPublishStore(companyId, slotId);
  const post = (store.instagram || []).find((p) => p.id === postId);
  const mediaId = String(post?.publishedMediaId || '').trim();
  if (!post || !mediaId) {
    if (!post || post.status !== 'published') return null;
    throw new Error('Esta publicación no tiene ID de Instagram guardado. Pulsa Sincronizar en Programadas.');
  }

  const tokenCheck = await ensureInstagramTokenValid(companyId, slotId);
  if (!tokenCheck.ok) {
    throw new Error(
      'Token de Instagram vencido. Reconecta en Ajustes → Integraciones → Instagram.'
    );
  }

  const { accessToken } = await getInstagramPublishCredentials(companyId, slotId);

  const mediaRes = await axios.get<{
    comments_count?: number;
    like_count?: number;
    error?: { message?: string };
  }>(`${GRAPH}/${encodeURIComponent(mediaId)}`, {
    params: { fields: 'comments_count,like_count', access_token: accessToken },
    validateStatus: () => true,
  });

  if (mediaRes.status >= 400 || mediaRes.data?.error) {
    const msg = metaApiErrorMessage(mediaRes.data, 'No se pudieron leer las estadísticas de Instagram');
    if (/restringimos|restrict certain activities/i.test(msg)) {
      throw new Error(
        'Instagram bloqueó leer estadísticas de TABAS por API (la publicación sí está en IG). Revisa Estado de la cuenta en la app de Instagram o reconecta con permisos de estadísticas.'
      );
    }
    throw new Error(msg);
  }

  const commentsRes = await axios.get<{
    data?: Array<{
      id?: string;
      text?: string;
      timestamp?: string;
      username?: string;
      user?: { id?: string; username?: string };
      from?: { id?: string; username?: string; name?: string };
    }>;
    error?: { message?: string };
  }>(`${GRAPH}/${encodeURIComponent(mediaId)}/comments`, {
    params: {
      // Instagram Graph usa username/user; from{} es de Facebook y rompe la lectura.
      fields: 'id,text,timestamp,username,user',
      limit: 50,
      access_token: accessToken,
    },
    validateStatus: () => true,
  });

  if (commentsRes.status >= 400 || commentsRes.data?.error) {
    logger.warn('getInstagramPostStats: no se pudieron listar comentarios', {
      companyId,
      mediaId: mediaId.slice(0, 12),
      status: commentsRes.status,
      error: metaApiErrorMessage(commentsRes.data, 'comments_failed'),
    });
  }

  const recentComments: InstagramPostComment[] = [];
  if (commentsRes.status < 400 && Array.isArray(commentsRes.data?.data)) {
    for (const c of commentsRes.data.data) {
      if (!c?.id) continue;
      recentComments.push({
        id: c.id,
        text: String(c.text || '').trim(),
        username:
          String(c.username || c.user?.username || c.from?.username || c.from?.name || '').trim() ||
          undefined,
        userId: String(c.user?.id || c.from?.id || '').trim() || undefined,
        timestamp: c.timestamp,
      });
    }
  }

  return {
    commentsCount: Number(mediaRes.data?.comments_count) || recentComments.length || 0,
    likesCount: Number(mediaRes.data?.like_count) || 0,
    recentComments,
  };
}

export async function getFacebookPostStats(
  companyId: string,
  slotId: string,
  postId: string
): Promise<InstagramPostStats | null> {
  const store = await readSocialPublishStore(companyId, slotId);
  const post = (store.messenger || []).find((p) => p.id === postId);
  if (!post || post.status !== 'published') return null;

  const fbPostId = String(post.publishedMediaId || '').trim();
  if (!fbPostId) {
    throw new Error('Esta publicación no tiene ID de Facebook guardado.');
  }

  const ready = await ensureMessengerPageReady(companyId, slotId);
  if (!ready.ok) {
    throw new Error(ready.error || 'Facebook no conectado. Reconecta en Ajustes → Integraciones → Messenger.');
  }

  const creds = await getMetaPageAccessToken('messenger', companyId, slotId);
  const accessToken = String(creds?.pageToken || '').trim();
  if (!accessToken) {
    throw new Error('No se obtuvo token de la página de Facebook.');
  }

  const mediaRes = await axios.get<{
    comments?: { summary?: { total_count?: number } };
    reactions?: { summary?: { total_count?: number } };
    shares?: { count?: number };
    error?: { message?: string };
  }>(`${GRAPH}/${encodeURIComponent(fbPostId)}`, {
    params: {
      fields: 'comments.summary(true),reactions.summary(true),shares',
      access_token: accessToken,
    },
    validateStatus: () => true,
  });

  if (mediaRes.status >= 400 || mediaRes.data?.error) {
    throw new Error(
      metaApiErrorMessage(mediaRes.data, 'No se pudieron leer las estadísticas de Facebook')
    );
  }

  const commentsRes = await axios.get<{
    data?: Array<{
      id?: string;
      message?: string;
      created_time?: string;
      from?: { id?: string; name?: string };
    }>;
    error?: { message?: string };
  }>(`${GRAPH}/${encodeURIComponent(fbPostId)}/comments`, {
    params: {
      fields: 'id,message,created_time,from{id,name}',
      limit: 50,
      access_token: accessToken,
    },
    validateStatus: () => true,
  });

  const recentComments: InstagramPostComment[] = [];
  if (commentsRes.status < 400 && Array.isArray(commentsRes.data?.data)) {
    for (const c of commentsRes.data.data) {
      if (!c?.id) continue;
      recentComments.push({
        id: c.id,
        text: String(c.message || '').trim(),
        username: String(c.from?.name || '').trim() || undefined,
        userId: String(c.from?.id || '').trim() || undefined,
        timestamp: c.created_time,
      });
    }
  }

  return {
    commentsCount:
      Number(mediaRes.data?.comments?.summary?.total_count) || recentComments.length || 0,
    likesCount: Number(mediaRes.data?.reactions?.summary?.total_count) || 0,
    recentComments,
  };
}

export async function getSocialPublishPostStats(
  companyId: string,
  slotId: string,
  channel: 'instagram' | 'messenger',
  postId: string
): Promise<InstagramPostStats | null> {
  if (channel === 'instagram') return getInstagramPostStats(companyId, slotId, postId);
  if (channel === 'messenger') return getFacebookPostStats(companyId, slotId, postId);
  return null;
}
