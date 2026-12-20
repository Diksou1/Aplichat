import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Film,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { API_BASE_URL } from '../constants/api';

export type SocialPublishChannel = 'instagram' | 'messenger' | 'tiktok';

export type SocialPostType = 'reel' | 'image' | 'video' | 'post';

export type ScheduledSocialPost = {
  id: string;
  channel: SocialPublishChannel;
  postType: SocialPostType;
  caption: string;
  mediaName: string;
  mediaPreviewUrl?: string;
  mediaUrl?: string;
  scheduledAt: string;
  status: 'scheduled' | 'draft';
  createdAt: string;
};

type Props = {
  channel: SocialPublishChannel;
  onClose: () => void;
  companyId?: string;
};

const CHANNEL_META: Record<
  SocialPublishChannel,
  { label: string; brandColor: string; subtitle: string }
> = {
  instagram: {
    label: 'Instagram',
    brandColor: '#E4405F',
    subtitle: 'Programa Reels, imágenes y videos',
  },
  messenger: {
    label: 'Facebook',
    brandColor: '#0084FF',
    subtitle: 'Programa publicaciones en tu página',
  },
  tiktok: {
    label: 'TikTok',
    brandColor: '#FE2C55',
    subtitle: 'Programa videos para tu cuenta',
  },
};

function getApiHeaders(json = false): HeadersInit {
  const headers: Record<string, string> = {};
  try {
    const raw = localStorage.getItem('crm_auth');
    const token = raw ? JSON.parse(raw)?.token : null;
    if (token) headers.Authorization = `Bearer ${token}`;
    headers['x-slot-id'] = localStorage.getItem('activeSlotId') || 'slot-1';
  } catch { /* ignore */ }
  if (json) headers['Content-Type'] = 'application/json';
  return headers;
}

async function fetchPostsFromApi(channel: SocialPublishChannel): Promise<ScheduledSocialPost[]> {
  const res = await fetch(`${API_BASE_URL}/social-publish/posts?channel=${encodeURIComponent(channel)}`, {
    headers: getApiHeaders(),
  });
  if (!res.ok) throw new Error('No se pudieron cargar las publicaciones');
  const data = await res.json();
  return Array.isArray(data.posts) ? data.posts : [];
}

async function uploadMediaToApi(file: File): Promise<string> {
  const fd = new FormData();
  fd.append('file', file);
  const isImage = file.type.startsWith('image/');
  const endpoint = isImage ? '/catalog/upload-image' : '/upload';
  const res = await fetch(`${API_BASE_URL}${endpoint}`, { method: 'POST', headers: getApiHeaders(), body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.details || 'Error al subir archivo');
  return data.media_path || data.url || '';
}

async function createPostOnApi(payload: Record<string, unknown>): Promise<ScheduledSocialPost> {
  const res = await fetch(`${API_BASE_URL}/social-publish/posts`, {
    method: 'POST',
    headers: getApiHeaders(true),
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Error al guardar publicación');
  return data.post;
}

async function deletePostOnApi(id: string, channel: SocialPublishChannel): Promise<void> {
  const res = await fetch(
    `${API_BASE_URL}/social-publish/posts/${encodeURIComponent(id)}?channel=${encodeURIComponent(channel)}`,
    { method: 'DELETE', headers: getApiHeaders() }
  );
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Error al eliminar');
  }
}

function storageKey(channel: SocialPublishChannel, companyId?: string) {
  const id = String(companyId || 'default').trim() || 'default';
  return `apli_social_scheduled_posts_v1_${id}_${channel}`;
}

function loadPosts(channel: SocialPublishChannel, companyId?: string): ScheduledSocialPost[] {
  try {
    const raw = localStorage.getItem(storageKey(channel, companyId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePosts(channel: SocialPublishChannel, posts: ScheduledSocialPost[], companyId?: string) {
  try {
    localStorage.setItem(storageKey(channel, companyId), JSON.stringify(posts));
    window.dispatchEvent(new CustomEvent('social_posts_updated', { detail: { channel } }));
  } catch {
  }
}

function postTypeOptions(channel: SocialPublishChannel): { key: SocialPostType; label: string; icon: typeof Film }[] {
  if (channel === 'instagram') {
    return [
      { key: 'reel', label: 'Reel', icon: Film },
      { key: 'image', label: 'Imagen', icon: ImageIcon },
      { key: 'video', label: 'Video', icon: Video },
    ];
  }
  if (channel === 'tiktok') {
    return [{ key: 'video', label: 'Video', icon: Video }];
  }
  return [
    { key: 'post', label: 'Publicación', icon: ImageIcon },
    { key: 'video', label: 'Video', icon: Video },
  ];
}

function defaultPostType(channel: SocialPublishChannel): SocialPostType {
  if (channel === 'instagram') return 'reel';
  if (channel === 'tiktok') return 'video';
  return 'post';
}

function acceptForType(postType: SocialPostType): string {
  if (postType === 'image' || postType === 'post') return 'image/*';
  return 'video/*';
}

type PostTypeGuide = {
  title: string;
  where: string;
  bullets: string[];
  formats: string;
};

function postTypeGuide(channel: SocialPublishChannel, postType: SocialPostType): PostTypeGuide | null {
  if (channel === 'instagram') {
    if (postType === 'reel') {
      return {
        title: 'Reel',
        where: 'Aparece en la pestaña Reels del perfil (descubrimiento, como TikTok).',
        bullets: [
          'Duración: 3 seg a 90 seg (límite de la API de Instagram).',
          'Orientación: vertical 9:16 recomendado (también 1:1 o 4:5).',
          'Tamaño máximo: 1 GB.',
          'Instagram prioriza Reels para alcance orgánico en video corto.',
        ],
        formats: 'MP4 o MOV · códec H.264 · audio AAC',
      };
    }
    if (postType === 'video') {
      return {
        title: 'Video en el feed',
        where: 'Aparece en la cuadrícula del perfil como publicación normal (no en Reels).',
        bullets: [
          'Duración: hasta 60 minutos.',
          'Horizontal o vertical; ideal para promos, tutoriales o contenido fijo.',
          'No compite en la pestaña Reels; queda visible en tu feed.',
          'Tamaño máximo: 1 GB.',
        ],
        formats: 'MP4 o MOV · códec H.264 · audio AAC',
      };
    }
    if (postType === 'image') {
      return {
        title: 'Imagen',
        where: 'Aparece en el feed / cuadrícula del perfil.',
        bullets: [
          'Proporción entre 4:5 (vertical) y 1.91:1 (horizontal).',
          'Tamaño máximo: 8 MB.',
          'Resolución mínima: 320 px de ancho.',
        ],
        formats: 'JPG, PNG, JFIF, WEBP (se convierte a JPG)',
      };
    }
  }
  if (channel === 'tiktok' && postType === 'video') {
    return {
      title: 'Video TikTok',
      where: 'Se publicará en tu cuenta de TikTok.',
      bullets: ['Duración: hasta 10 min.', 'Formato vertical 9:16 recomendado.'],
      formats: 'MP4 o MOV',
    };
  }
  if (postType === 'video') {
    return {
      title: 'Video',
      where: 'Publicación de video en tu página.',
      bullets: ['Duración recomendada: hasta 4 min.', 'Horizontal o vertical.'],
      formats: 'MP4 o MOV',
    };
  }
  if (postType === 'post') {
    return {
      title: 'Publicación',
      where: 'Imagen en el feed de tu página.',
      bullets: ['JPG o PNG.', 'Texto en la descripción / caption.'],
      formats: 'JPG o PNG',
    };
  }
  return null;
}

function uploadHintForType(postType: SocialPostType): { action: string; formats: string } {
  if (postType === 'image' || postType === 'post') {
    return { action: 'imagen', formats: 'JPG, PNG, JFIF, WEBP' };
  }
  if (postType === 'reel') {
    return { action: 'video para Reel', formats: 'MP4, MOV · 3–90 seg · vertical 9:16' };
  }
  if (postType === 'video') {
    return { action: 'video para el feed', formats: 'MP4, MOV · hasta 60 min' };
  }
  return { action: 'video', formats: 'MP4, MOV' };
}

function formatSchedule(iso: string) {
  try {
    return new Date(iso).toLocaleString('es-PE', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export const SocialPublishScheduler: React.FC<Props> = ({ channel, onClose, companyId }) => {
  const meta = CHANNEL_META[channel];
  const types = useMemo(() => postTypeOptions(channel), [channel]);

  const [postType, setPostType] = useState<SocialPostType>(() => defaultPostType(channel));
  const [caption, setCaption] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [posts, setPosts] = useState<ScheduledSocialPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'compose' | 'scheduled'>('compose');
  const fileRef = useRef<HTMLInputElement>(null);

  const reloadPosts = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const list = await fetchPostsFromApi(channel);
      setPosts(list);
    } catch {
      setPosts(loadPosts(channel, companyId));
    } finally {
      setLoadingPosts(false);
    }
  }, [channel, companyId]);

  useEffect(() => {
    setPostType(defaultPostType(channel));
    setCaption('');
    setMediaFile(null);
    setMediaPreview(null);
    setScheduledDate('');
    setScheduledTime('');
    setTab('compose');
    void reloadPosts();
  }, [channel, companyId, reloadPosts]);

  useEffect(() => {
    return () => {
      if (mediaPreview?.startsWith('blob:')) URL.revokeObjectURL(mediaPreview);
    };
  }, [mediaPreview]);

  const onPickFile = useCallback((file: File | null) => {
    if (mediaPreview?.startsWith('blob:')) URL.revokeObjectURL(mediaPreview);
    if (!file) {
      setMediaFile(null);
      setMediaPreview(null);
      return;
    }
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
  }, [mediaPreview]);

  const submitPost = useCallback(async (publishNow: boolean) => {
    if (!mediaFile) {
      window.alert('Selecciona una imagen o video para publicar.');
      return;
    }

    let scheduledAt: string;
    if (publishNow) {
      scheduledAt = new Date().toISOString();
    } else {
      if (!scheduledDate || !scheduledTime) {
        window.alert('Indica fecha y hora de publicación, o usa "Publicar ahora".');
        return;
      }
      scheduledAt = new Date(`${scheduledDate}T${scheduledTime}`).toISOString();
      if (Number.isNaN(new Date(scheduledAt).getTime())) {
        window.alert('Fecha u hora inválida.');
        return;
      }
      if (new Date(scheduledAt).getTime() <= Date.now()) {
        window.alert('La fecha programada debe ser futura. Usa "Publicar ahora" para publicar de inmediato.');
        return;
      }
    }

    setSaving(true);
    try {
      const mediaUrl = await uploadMediaToApi(mediaFile);
      const saved = await createPostOnApi({
        channel,
        postType,
        caption: caption.trim(),
        mediaName: mediaFile.name,
        mediaUrl,
        scheduledAt,
      });
      await reloadPosts();
      setCaption('');
      onPickFile(null);
      setScheduledDate('');
      setScheduledTime('');
      setTab('scheduled');
      if (saved?.status === 'published') {
        window.alert('Publicado en Instagram.\n\nRevisa tu perfil en unos segundos.');
      } else if (saved?.status === 'failed') {
        window.alert(`No se pudo publicar en Instagram:\n\n${saved.publishError || 'Error desconocido'}`);
      } else if (publishNow) {
        window.alert('Enviado. Si no aparece al instante, revisa Programadas en unos minutos.');
      } else {
        window.alert(`Programado para ${formatSchedule(scheduledAt)}.\n\nSe publicará automáticamente en Instagram a esa hora.`);
      }
    } catch (e: any) {
      window.alert(e?.message || 'No se pudo guardar la publicación.');
    } finally {
      setSaving(false);
    }
  }, [mediaFile, scheduledDate, scheduledTime, caption, channel, postType, reloadPosts, onPickFile]);

  const removePost = useCallback(async (id: string) => {
    try {
      await deletePostOnApi(id, channel);
      await reloadPosts();
    } catch (e: any) {
      window.alert(e?.message || 'No se pudo eliminar.');
    }
  }, [channel, reloadPosts]);

  const minDate = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const typeGuide = useMemo(() => postTypeGuide(channel, postType), [channel, postType]);
  const uploadHint = useMemo(() => uploadHintForType(postType), [postType]);

  return (
    <div className="absolute inset-0 z-[110] bg-white flex flex-col animate-in slide-in-from-right duration-300">
      <div
        className="h-[64px] shrink-0 flex items-center px-4 md:px-5 border-b border-[#e9edef] bg-[#f0f2f5]"
        style={{ borderTop: `3px solid ${meta.brandColor}` }}
      >
        <div className="flex items-center gap-4 w-full min-w-0">
          <button
            type="button"
            className="p-1.5 hover:bg-black/5 rounded-full transition-colors shrink-0"
            onClick={onClose}
            aria-label="Cerrar"
          >
            <ArrowLeft className="w-6 h-6 text-[#54656f]" />
          </button>
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] md:text-[19px] font-bold text-[#111b21] truncate">
              Programar en {meta.label}
            </h2>
            <p className="text-[12px] text-[#8696a0] truncate">{meta.subtitle}</p>
          </div>
          <div className="flex rounded-lg overflow-hidden border border-[#e9edef] bg-white shrink-0">
            <button
              type="button"
              onClick={() => setTab('compose')}
              className={`px-3 py-1.5 text-[12px] font-semibold transition-colors ${tab === 'compose' ? 'text-white' : 'text-[#54656f] hover:text-[#111b21]'}`}
              style={tab === 'compose' ? { backgroundColor: meta.brandColor } : undefined}
            >
              Crear
            </button>
            <button
              type="button"
              onClick={() => setTab('scheduled')}
              className={`px-3 py-1.5 text-[12px] font-semibold transition-colors ${tab === 'scheduled' ? 'text-white' : 'text-[#54656f] hover:text-[#111b21]'}`}
              style={tab === 'scheduled' ? { backgroundColor: meta.brandColor } : undefined}
            >
              Programadas ({posts.length})
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar bg-white">
        {tab === 'compose' ? (
          <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-5">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[#8696a0] mb-2">Tipo de contenido</p>
              <div className="flex flex-wrap gap-2">
                {types.map((t) => {
                  const Icon = t.icon;
                  const active = postType === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => {
                        setPostType(t.key);
                        onPickFile(null);
                      }}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all ${active ? 'text-white border-transparent' : 'text-[#54656f] border-[#e9edef] bg-white hover:border-[#d1d7db]'}`}
                      style={active ? { backgroundColor: meta.brandColor } : undefined}
                    >
                      <Icon className="w-4 h-4" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
              {typeGuide && (
                <div
                  className="mt-3 rounded-xl border border-[#e9edef] bg-[#f8f9fa] p-4 text-[13px] leading-relaxed text-[#54656f]"
                  style={{ borderLeftWidth: 3, borderLeftColor: meta.brandColor }}
                >
                  <p className="font-bold text-[#111b21] mb-1">{typeGuide.title}</p>
                  <p className="mb-2">{typeGuide.where}</p>
                  <ul className="list-disc pl-4 space-y-1 mb-2">
                    {typeGuide.bullets.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <p className="text-[12px] text-[#8696a0]">
                    <span className="font-semibold text-[#54656f]">Formatos:</span> {typeGuide.formats}
                  </p>
                </div>
              )}
            </div>

            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[#8696a0] mb-2">Archivo</p>
              <input
                ref={fileRef}
                type="file"
                accept={acceptForType(postType)}
                className="hidden"
                onChange={(e) => onPickFile(e.target.files?.[0] || null)}
              />
              <div className="w-full rounded-2xl border-2 border-dashed border-[#d1d7db] bg-[#f8f9fa] p-8 flex flex-col items-center gap-3">
                {mediaPreview ? (
                  postType === 'image' || postType === 'post' ? (
                    <img src={mediaPreview} alt="Vista previa" className="max-h-48 rounded-lg object-contain" />
                  ) : (
                    <video src={mediaPreview} className="max-h-48 rounded-lg" controls />
                  )
                ) : (
                  <>
                    <Upload className="w-10 h-10 text-[#8696a0]" />
                    <span className="text-[#54656f] text-sm font-medium">Archivo para {uploadHint.action}</span>
                    <span className="text-[#8696a0] text-xs">{uploadHint.formats}</span>
                    <span className="text-[#8696a0] text-xs">Primero puedes escribir el texto, la fecha y la hora.</span>
                  </>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    fileRef.current?.click();
                  }}
                  className="mt-1 inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-bold text-white"
                  style={{ backgroundColor: meta.brandColor }}
                >
                  {mediaPreview ? 'Cambiar archivo' : 'Elegir archivo'}
                </button>
              </div>
              {mediaFile && (
                <p className="text-[12px] text-[#8696a0] mt-2 truncate">{mediaFile.name}</p>
              )}
            </div>

            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[#8696a0] mb-2">Descripción / caption</p>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                rows={4}
                placeholder="Escribe el texto de tu publicación..."
                className="w-full rounded-xl bg-white border border-[#e9edef] text-[#111b21] placeholder:text-[#8696a0] px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#d1d7db]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[#8696a0] mb-2 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Fecha
                </p>
                <input
                  type="date"
                  min={minDate}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full rounded-xl bg-white border border-[#e9edef] text-[#111b21] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#d1d7db]"
                />
              </div>
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[#8696a0] mb-2 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Hora
                </p>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full rounded-xl bg-white border border-[#e9edef] text-[#111b21] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#d1d7db]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                disabled={saving || !!(scheduledDate && scheduledTime)}
                onClick={() => submitPost(true)}
                className="w-full py-3.5 rounded-xl text-white font-bold text-[15px] flex items-center justify-center gap-2 disabled:opacity-60 transition-opacity"
                style={{ backgroundColor: meta.brandColor }}
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                Publicar ahora
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => submitPost(false)}
                className="w-full py-3.5 rounded-xl font-bold text-[15px] flex items-center justify-center gap-2 disabled:opacity-60 transition-opacity border-2 bg-white"
                style={{ borderColor: meta.brandColor, color: meta.brandColor }}
              >
                <Calendar className="w-5 h-5" />
                Programar publicación
              </button>
            </div>

            <p className="text-[11px] text-[#8696a0] text-center leading-relaxed">
              Sin fecha/hora: usa Publicar ahora. Con fecha y hora: solo Programar (Publicar ahora se bloquea).
            </p>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-3">
            {loadingPosts ? (
              <div className="text-center py-16 text-[#8696a0]">
                <Loader2 className="w-8 h-8 mx-auto mb-3 animate-spin" />
                <p>Cargando publicaciones...</p>
              </div>
            ) : posts.length === 0 ? (
              <div className="text-center py-16 text-[#8696a0]">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p className="font-medium text-[#54656f]">No hay publicaciones programadas</p>
                <button
                  type="button"
                  onClick={() => setTab('compose')}
                  className="mt-4 text-sm font-semibold"
                  style={{ color: meta.brandColor }}
                >
                  Crear la primera
                </button>
              </div>
            ) : (
              posts.map((p) => (
                <div
                  key={p.id}
                  className="flex gap-4 p-4 rounded-xl bg-[#f8f9fa] border border-[#e9edef]"
                >
                  <div className="w-16 h-16 rounded-lg bg-[#e9edef] overflow-hidden shrink-0 flex items-center justify-center">
                    {(() => {
                      const thumb = p.mediaUrl || p.mediaPreviewUrl || '';
                      if (thumb && (p.postType === 'image' || p.postType === 'post')) {
                        return <img src={thumb} alt="" className="w-full h-full object-cover" />;
                      }
                      if (thumb) {
                        return <video src={thumb} className="w-full h-full object-cover" muted />;
                      }
                      return <Film className="w-6 h-6 text-[#8696a0]" />;
                    })()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="text-[10px] font-black uppercase px-2 py-0.5 rounded text-white"
                        style={{ backgroundColor: meta.brandColor }}
                      >
                        {p.postType}
                      </span>
                      <span className="text-[12px] text-[#8696a0]">{formatSchedule(p.scheduledAt)}</span>
                    </div>
                    <p className="text-[#111b21] text-sm truncate">{p.caption || p.mediaName}</p>
                    <p className="text-[11px] text-[#8696a0] truncate mt-0.5">{p.mediaName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removePost(p.id)}
                    className="p-2 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-lg shrink-0 self-start"
                    aria-label="Eliminar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SocialPublishScheduler;
