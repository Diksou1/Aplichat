// Component to create scheduled events with multiple content types
import React, { useState, useEffect, useRef } from 'react';
import { X, Calendar, Clock, FileText, Image, Video, Headphones, Mic, CreditCard, Send, Trash2, Plus, Smile, Search, Users, Leaf, Coffee, MapPin, Activity, Lightbulb, Hash, Flag, RefreshCw } from 'lucide-react';
import { ScheduledEvent, PaymentFormat } from '../types';
import { EmojiInput } from './EmojiInput';
import { emojiCategories, emojisByCategory } from './emojiData';
import { AudioRecorder } from './AudioRecorder';
import { API_BASE_URL } from '../constants/api';

interface MediaItem {
  id: string;
  file?: File;
  url?: string;
  message: string;
  preview?: string;
}

interface EventCreatorProps {
  onClose: () => void;
  onSend: (event: ScheduledEvent) => void;
  userId?: string; // Usuario al que se enviará el evento
  initialData?: { date: string, time: string } | null;
  editEvent?: ScheduledEvent | null;
  editChapters?: ScheduledEvent[] | null;
}

export const EventCreator: React.FC<EventCreatorProps> = ({ onClose, onSend, userId, initialData, editEvent, editChapters }) => {
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [repeat, setRepeat] = useState<'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'>('none');
  const [eventName, setEventName] = useState('');
  const [repeatCount, setRepeatCount] = useState(1);
  const [repeatInfinite, setRepeatInfinite] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Contenidos
  const [texts, setTexts] = useState<{ id: string, text: string }[]>([{ id: `txt_${Date.now()}`, text: '' }]);
  const [images, setImages] = useState<MediaItem[]>([]);
  const [videos, setVideos] = useState<MediaItem[]>([]);
  const [audios, setAudios] = useState<MediaItem[]>([]);
  const [documents, setDocuments] = useState<MediaItem[]>([]);

  // Formato de pago
  const [paymentEnabled, setPaymentEnabled] = useState(false);
  const [paymentData, setPaymentData] = useState({
    name: '',
    bank: '',
    cci: '',
    accountNumber: '',
    url: '',
    mode: 'text' as 'text' | 'url',
    linkType: 'custom' as 'yape' | 'plin' | 'custom',
    phoneNumber: ''
  });
  const [paymentImage, setPaymentImage] = useState<File | null>(null);
  const [existingPaymentImageUrl, setExistingPaymentImageUrl] = useState<string | null>(null);

  // Estados para emoji pickers
  const [showEmojiPicker, setShowEmojiPicker] = useState<{ type: 'text' | 'image' | 'video' | 'audio' | 'document'; index: number } | null>(null);
  const [activeEmojiCategory, setActiveEmojiCategory] = useState('category-0');
  const [emojiSearchQuery, setEmojiSearchQuery] = useState('');
  const [showAudioRecorder, setShowAudioRecorder] = useState(false);

  const [mode, setMode] = useState<'single'|'vary'>('single');
  const [chapters, setChapters] = useState<any[]>([]);
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);

  const syncCurrentToChapter = (chaptersList: any[], currentIndex: number) => {
     if (chaptersList.length === 0) return chaptersList;
     const current = { eventDate, eventTime, repeat, eventName, repeatCount, repeatInfinite, texts, images, videos, audios, documents, paymentEnabled, paymentData, paymentImage, existingPaymentImageUrl };
     const copy = [...chaptersList];
     copy[currentIndex] = { ...copy[currentIndex], ...current };
     return copy;
  };

  const loadChapter = (chapter: any) => {
      setEventDate(chapter.eventDate);
      setEventTime(chapter.eventTime);
      setRepeat(chapter.repeat);
      setEventName(chapter.eventName);
      setRepeatCount(chapter.repeatCount);
      setRepeatInfinite(chapter.repeatInfinite);
      setTexts(chapter.texts);
      setImages(chapter.images);
      setVideos(chapter.videos);
      setAudios(chapter.audios);
      setDocuments(chapter.documents);
      setPaymentEnabled(chapter.paymentEnabled);
      setPaymentData(chapter.paymentData);
      setPaymentImage(chapter.paymentImage);
      setExistingPaymentImageUrl(chapter.existingPaymentImageUrl);
  };

  const switchChapter = (newIndex: number) => {
      const syncedChapters = syncCurrentToChapter(chapters, activeChapterIndex);
      setChapters(syncedChapters);
      setActiveChapterIndex(newIndex);
      loadChapter(syncedChapters[newIndex]);
  };

  const addChapter = () => {
      let syncedChapters = chapters;
      if (chapters.length > 0) {
          syncedChapters = syncCurrentToChapter(chapters, activeChapterIndex);
      }
      
      const lastDate = eventDate;
      const lastTime = eventTime;
      const now = new Date(`${lastDate}T${lastTime}`);
      if (isNaN(now.getTime())) {
         now.setTime(Date.now());
      }
      now.setMinutes(now.getMinutes() + 1);

      const newChapter = {
        id: `cap_${Date.now()}_${syncedChapters.length}`,
        name: `Capítulo ${syncedChapters.length + 1}`,
        eventDate: now.toISOString().split('T')[0],
        eventTime: now.toTimeString().split(' ')[0].slice(0, 5),
        repeat: 'none',
        eventName: '',
        repeatCount: 1,
        repeatInfinite: false,
        texts: [{ id: `txt_${Date.now()}`, text: '' }],
        images: [], videos: [], audios: [], documents: [],
        paymentEnabled: false,
        paymentData: { name: '', bank: '', cci: '', accountNumber: '', url: '', mode: 'text', linkType: 'custom', phoneNumber: '' },
        paymentImage: null,
        existingPaymentImageUrl: null
      };

      // Si es el primer capitulo que creamos, metemos el estado actual tmb como cap 1
      if (syncedChapters.length === 0) {
         const currentChapter = {
            id: `cap_first_${Date.now()}`,
            name: `Capítulo 1`,
            eventDate, eventTime, repeat, eventName, repeatCount, repeatInfinite, texts, images, videos, audios, documents, paymentEnabled, paymentData, paymentImage, existingPaymentImageUrl
         };
         newChapter.name = `Capítulo 2`;
         syncedChapters = [currentChapter];
      }

      const newChapters = [...syncedChapters, newChapter];
      setChapters(newChapters);
      setActiveChapterIndex(newChapters.length - 1);
      loadChapter(newChapter);
      setMode('vary');
  };


  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);
  const paymentImageInputRef = useRef<HTMLInputElement>(null);

  // Establecer datos iniciales (edición o creación)
  useEffect(() => {
    const normalizeTime = (t: string) => (t ? t.slice(0, 5) : t);
    const ensureTexts = (content: any) => {
      if (content?.texts && Array.isArray(content.texts) && content.texts.length > 0) {
        return content.texts.map((t: string, i: number) => ({ id: `txt_edit_${i}_${Date.now()}`, text: t || '' }));
      }
      if (content?.text) return [{ id: `txt_edit_0_${Date.now()}`, text: content.text || '' }];
      return [{ id: `txt_edit_0_${Date.now()}`, text: '' }];
    };

    const toMedia = (arr: any[] | undefined, prefix: string) => {
      if (!arr || !Array.isArray(arr) || arr.length === 0) return [];
      return arr.map((m: any, i: number) => ({
        id: `${prefix}_${i}_${Date.now()}`,
        url: m.url,
        // Para stickers/variar, el `message` suele ser el texto/emoji asociado al media.
        message: m.message || '',
        preview: m.url
      }));
    };

    const toDocuments = (arr: any[] | undefined) => {
      if (!arr || !Array.isArray(arr) || arr.length === 0) return [];
      return arr.map((doc: any, i: number) => ({
        id: `doc_edit_${i}_${Date.now()}`,
        url: doc.url,
        message: doc.message || doc.name || '',
        preview: doc.url
      }));
    };

    const toChapterFromEvent = (ev: ScheduledEvent, idx: number) => {
      const s = ev.schedule;
      const c = ev.content;

      return {
        id: `cap_edit_${idx}_${ev.id}`,
        name: `Capítulo ${idx + 1}`,
        eventDate: s.date,
        eventTime: normalizeTime(s.time),
        repeat: s.repeat || 'none',
        eventName: s.name || '',
        repeatCount: s.repeatConfig?.total ?? s.repeatConfig?.count ?? 1,
        repeatInfinite: s.repeatConfig?.type === 'infinite',
        texts: ensureTexts(c),
        images: toMedia(c?.images, 'img_edit'),
        videos: toMedia(c?.videos, 'vid_edit'),
        audios: (c?.audios && Array.isArray(c.audios))
          ? c.audios.map((aud: any, i: number) => ({
              id: `aud_edit_${i}_${Date.now()}`,
              url: aud.url,
              message: aud.message || '',
            }))
          : [],
        documents: toDocuments(c?.documents),
        paymentEnabled: !!c.paymentFormat?.enabled,
        paymentData: c.paymentFormat?.data || {
          name: '',
          bank: '',
          cci: '',
          accountNumber: '',
          url: '',
          mode: 'text' as 'text' | 'url',
          linkType: 'custom' as 'yape' | 'plin' | 'custom',
          phoneNumber: ''
        },
        paymentImage: null,
        existingPaymentImageUrl: c.paymentFormat?.media?.url || null
      };
    };

    if (editEvent) {
      const chaptersFromProps = Array.isArray(editChapters) ? editChapters : null;
      if (chaptersFromProps && chaptersFromProps.length > 1) {
        // Modo VARIAR: cargar todos los capítulos para que el usuario pueda editar y guardar reutilizando IDs.
        const sorted = [...chaptersFromProps].sort((a, b) => a.schedule.timestamp - b.schedule.timestamp);
        const convertedChapters = sorted.map((ev, idx) => toChapterFromEvent(ev, idx));

        setMode('vary');
        setChapters(convertedChapters);

        const activeIdx = Math.max(0, sorted.findIndex((ev) => ev.id === editEvent.id));
        setActiveChapterIndex(activeIdx);
        loadChapter(convertedChapters[activeIdx]);
        return;
      }

      // Modo SINGLE: edición simple de un solo ScheduledEvent.
      setMode('single');
      setChapters([]);
      setActiveChapterIndex(0);

      const s = editEvent.schedule;
      const c = editEvent.content;

      setEventName(s.name || '');
      setEventDate(s.date);
      setEventTime(normalizeTime(s.time));
      setRepeat(s.repeat || 'none');

      if (s.repeatConfig) {
        setRepeatCount(s.repeatConfig.total || s.repeatConfig.count || 1);
        setRepeatInfinite(s.repeatConfig.type === 'infinite');
      } else {
        setRepeatCount(1);
        setRepeatInfinite(false);
      }

      setTexts(ensureTexts(c));
      setImages(toMedia(c?.images, 'img_edit'));
      setVideos(toMedia(c?.videos, 'vid_edit'));

      setAudios((c?.audios && Array.isArray(c.audios))
        ? c.audios.map((aud: any, i: number) => ({
            id: `aud_edit_${i}_${Date.now()}`,
            url: aud.url,
            message: aud.message || ''
          }))
        : []);

      setDocuments(toDocuments(c?.documents));

      if (c.paymentFormat?.enabled) {
        setPaymentEnabled(true);
        setPaymentData(c.paymentFormat.data);
        setExistingPaymentImageUrl(c.paymentFormat.media?.url || null);
      } else {
        setPaymentEnabled(false);
        setExistingPaymentImageUrl(null);
      }
    } else if (initialData) {
      setMode('single');
      setChapters([]);
      setActiveChapterIndex(0);
      setEventDate(initialData.date);
      setEventTime(initialData.time);
    } else {
      setMode('single');
      setChapters([]);
      setActiveChapterIndex(0);
      const now = new Date();
      now.setMinutes(now.getMinutes() + 1);
      const dateStr = now.toISOString().split('T')[0];
      const timeStr = now.toTimeString().split(' ')[0].slice(0, 5);
      setEventDate(dateStr);
      setEventTime(timeStr);
    }
  }, [editEvent, initialData, editChapters]);

  // Limpiar previews al desmontar
  useEffect(() => {
    return () => {
      images.forEach(img => {
        if (img.preview) URL.revokeObjectURL(img.preview);
      });
      videos.forEach(vid => {
        if (vid.preview) URL.revokeObjectURL(vid.preview);
      });
    };
  }, []);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const handleAddImage = (files: FileList | null) => {
    if (!files) return;
    const newImages: MediaItem[] = Array.from(files).slice(0, 30 - images.length).map(file => ({
      id: `img_${Date.now()}_${Math.random()}`,
      file,
      message: '',
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined
    }));
    setImages(prev => [...prev, ...newImages]);
  };

  const handleAddVideo = (files: FileList | null) => {
    if (!files) return;
    const newVideos: MediaItem[] = Array.from(files).slice(0, 30 - videos.length).map(file => ({
      id: `vid_${Date.now()}_${Math.random()}`,
      file,
      message: '',
      preview: file.type.startsWith('video/') ? URL.createObjectURL(file) : undefined
    }));
    setVideos(prev => [...prev, ...newVideos]);

    // Generar thumbnails para los videos
    newVideos.forEach(video => {
      if (video.preview) {
        generateVideoThumbnail(video.preview, video.id);
      }
    });
  };

  const generateVideoThumbnail = (videoUrl: string, videoId: string) => {
    const video = document.createElement('video');
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;
    video.currentTime = 0.1; // Tomar frame al inicio

    const handleSeeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx && video.videoWidth > 0 && video.videoHeight > 0) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const thumbnailUrl = canvas.toDataURL('image/jpeg');

        // Actualizar el preview del video con el thumbnail
        setVideos(prev => prev.map(v =>
          v.id === videoId ? { ...v, preview: thumbnailUrl } : v
        ));

        // Limpiar
        video.removeEventListener('seeked', handleSeeked);
        URL.revokeObjectURL(videoUrl); // Liberar el objeto URL del video original
      }
    };

    video.addEventListener('seeked', handleSeeked);
    video.addEventListener('loadedmetadata', () => {
      video.currentTime = 0.1;
    });

    video.load();
  };

  const handleAddAudio = (files: FileList | null) => {
    if (!files) return;
    const newAudios: MediaItem[] = Array.from(files).slice(0, 30 - audios.length).map(file => ({
      id: `aud_${Date.now()}_${Math.random()}`,
      file,
      message: ''
    }));
    setAudios(prev => [...prev, ...newAudios]);
  };

  const handleAddDocument = (files: FileList | null) => {
    if (!files) return;
    const newDocuments: MediaItem[] = Array.from(files).slice(0, 30 - documents.length).map(file => ({
      id: `doc_${Date.now()}_${Math.random()}`,
      file,
      message: ''
    }));
    setDocuments(prev => [...prev, ...newDocuments]);
  };

  const removeImage = (id: string) => {
    setImages(prev => {
      const item = prev.find(img => img.id === id);
      if (item?.preview) URL.revokeObjectURL(item.preview);
      return prev.filter(img => img.id !== id);
    });
  };

  const removeVideo = (id: string) => {
    setVideos(prev => {
      const item = prev.find(vid => vid.id === id);
      if (item?.preview) URL.revokeObjectURL(item.preview);
      return prev.filter(vid => vid.id !== id);
    });
  };

  const removeAudio = (id: string) => {
    setAudios(prev => prev.filter(aud => aud.id !== id));
  };

  const removeDocument = (id: string) => {
    setDocuments(prev => prev.filter(doc => doc.id !== id));
  };

  const updateImageMessage = (id: string, message: string) => {
    setImages(prev => prev.map(img => img.id === id ? { ...img, message } : img));
  };

  const updateVideoMessage = (id: string, message: string) => {
    setVideos(prev => prev.map(vid => vid.id === id ? { ...vid, message } : vid));
  };

  const updateAudioMessage = (id: string, message: string) => {
    setAudios(prev => prev.map(aud => aud.id === id ? { ...aud, message } : aud));
  };

  const updateDocumentMessage = (id: string, message: string) => {
    setDocuments(prev => prev.map(doc => doc.id === id ? { ...doc, message } : doc));
  };

  const handleAddText = () => {
    setTexts(prev => [...prev, { id: `txt_${Date.now()}_${Math.random()}`, text: '' }]);
  };

  const removeText = (id: string) => {
    setTexts(prev => prev.filter(t => t.id !== id));
  };

  const updateTextValue = (id: string, newText: string) => {
    setTexts(prev => prev.map(t => t.id === id ? { ...t, text: newText } : t));
  };

  const validateEvent = (): string | null => {
    // Validar límite de 30 por tipo
    if (images.length > 30) return 'Máximo 30 imágenes permitidas';
    if (videos.length > 30) return 'Máximo 30 videos permitidos';
    if (audios.length > 30) return 'Máximo 30 audios permitidos';
    if (documents.length > 30) return 'Máximo 30 documentos permitidos';

    const validTexts = texts.filter(t => t.text.trim());
    if (validTexts.length > 30) return 'Máximo 30 textos permitidos';

    const hasContent = validTexts.length > 0 || images.length > 0 || videos.length > 0 || audios.length > 0 || documents.length > 0 || paymentEnabled;

    if (!hasContent) {
      return 'Debe existir al menos un contenido';
    }

    // Validar formato de pago
    if (paymentEnabled) {
      if (!paymentImage && !existingPaymentImageUrl) {
        return 'El formato de pago requiere una imagen o GIF';
      }
      if (!paymentData.name.trim() || !paymentData.bank.trim()) {
        return 'Nombre y banco son obligatorios para el formato de pago';
      }
      if (paymentData.mode === 'text') {
        if (!paymentData.cci.trim() && !paymentData.accountNumber.trim()) {
          return 'Debe existir CCI o número de cuenta';
        }
      } else {
        if (!paymentData.url.trim()) {
          return 'Debe ingresar una URL';
        }
      }
    }

    // Validar fecha y hora
    if (!eventDate || !eventTime) {
      return 'Debe seleccionar fecha y hora';
    }

    const scheduledTimestamp = new Date(`${eventDate}T${eventTime}`).getTime();
    if (scheduledTimestamp <= Date.now()) {
      return 'La fecha debe ser futura';
    }

    return null;
  };

  
  const handleSend = async () => {
    let chaptersToProcess = [];
    
    if (mode === 'single') {
       const error = validateEvent();
       if (error) { alert(error); return; }
       chaptersToProcess = [{
          eventDate, eventTime, repeat, eventName, repeatCount, repeatInfinite, texts, images, videos, audios, documents, paymentEnabled, paymentData, paymentImage, existingPaymentImageUrl
       }];
    } else {
       const synced = syncCurrentToChapter(chapters, activeChapterIndex);
       chaptersToProcess = synced;
       
       // Validación simple para "Variar"
       for (let i = 0; i < chaptersToProcess.length; i++) {
          const cap = chaptersToProcess[i];
          const hasContent = (cap.texts && cap.texts.some((t:any)=>t.text.trim())) || cap.images.length > 0 || cap.videos.length > 0 || cap.audios.length > 0 || cap.documents.length > 0 || cap.paymentEnabled;
          if (!hasContent) {
             alert(`El ${cap.name} está vacío. Agrega contenido.`);
             return;
          }
       }
       
       for (let i = 1; i < chaptersToProcess.length; i++) {
          const prevTime = new Date(`${chaptersToProcess[i-1].eventDate}T${chaptersToProcess[i-1].eventTime}`).getTime();
          const currTime = new Date(`${chaptersToProcess[i].eventDate}T${chaptersToProcess[i].eventTime}`).getTime();
          if (currTime <= prevTime) {
             alert(`El ${chaptersToProcess[i].name} debe tener una fecha/hora mayor al capítulo anterior.`);
             return;
          }
       }
    }

    setIsUploading(true);
    try {
      const uploadFile = async (file?: File, type?: string, existingUrl?: string): Promise<string> => {
        if (existingUrl) return existingUrl;
        if (!file) throw new Error('No hay archivo ni URL existente');

        const formData = new FormData();
        formData.append('file', file);
        
        const res = await fetch(`${API_BASE_URL}/upload`, {
          method: 'POST',
          body: formData
        });
        
        if (!res.ok) throw new Error('Error al subir archivo');
        const data = await res.json();
        const relativeUrl = data.url;
        if (!relativeUrl) return URL.createObjectURL(file);
        
        const serverBase = API_BASE_URL.replace('/api', '');
        return relativeUrl.startsWith('http') ? relativeUrl : `${serverBase}${relativeUrl}`;
      };

      const editChaptersSorted = (editChapters && Array.isArray(editChapters) && editChapters.length > 0)
        ? [...editChapters].sort((a, b) => a.schedule.timestamp - b.schedule.timestamp)
        : null;

      for (let capIndex = 0; capIndex < chaptersToProcess.length; capIndex++) {
          const cap = chaptersToProcess[capIndex];
          const existingCap = mode === 'vary' ? editChaptersSorted?.[capIndex] : null;
          const scheduledTimestamp = new Date(`${cap.eventDate}T${cap.eventTime}`).getTime();

          const uploadedImages = cap.images.length > 0 ? await Promise.all(cap.images.map(async (img:any) => ({
            url: await uploadFile(img.file, 'image', img.url),
            name: img.file?.name || (img.url?.split('/').pop()) || 'image',
            mime: img.file?.type || 'image/jpeg',
            message: img.message.trim() || undefined
          }))) : undefined;

          const uploadedVideos = cap.videos.length > 0 ? await Promise.all(cap.videos.map(async (vid:any) => ({
            url: await uploadFile(vid.file, 'video', vid.url),
            name: vid.file?.name || (vid.url?.split('/').pop()) || 'video',
            mime: vid.file?.type || 'video/mp4',
            message: vid.message.trim() || undefined
          }))) : undefined;

          const uploadedAudios = cap.audios.length > 0 ? await Promise.all(cap.audios.map(async (aud:any) => ({
            url: await uploadFile(aud.file, 'audio', aud.url),
            name: aud.file?.name || (aud.url?.split('/').pop()) || 'audio',
            mime: aud.file?.type || 'audio/mpeg',
            message: aud.message.trim() || undefined
          }))) : undefined;

          const uploadedDocuments = cap.documents.length > 0 ? await Promise.all(cap.documents.map(async (doc:any) => ({
            url: await uploadFile(doc.file, 'document', doc.url),
            name: doc.file?.name || (doc.url?.split('/').pop()) || 'document',
            mime: doc.file?.type || 'application/octet-stream',
            size: doc.file?.size || 0,
            message: doc.message.trim() || undefined
          }))) : undefined;

          let uploadedPaymentUrl = cap.existingPaymentImageUrl || undefined;
          let paymentMime = cap.paymentImage?.type || (cap.existingPaymentImageUrl?.endsWith('.gif') ? 'image/gif' : 'image/jpeg');

          if (cap.paymentEnabled && cap.paymentImage) {
            uploadedPaymentUrl = await uploadFile(cap.paymentImage, 'image');
            paymentMime = cap.paymentImage.type;
          }

          const filteredTexts = cap.texts.filter((t:any) => t.text.trim());

          const event: ScheduledEvent = {
            id: existingCap ? existingCap.id : (editEvent && mode === 'single') ? editEvent.id : `evt_${Date.now()}_${Math.random()}`,
            status: existingCap ? existingCap.status : editEvent ? editEvent.status : 'pending',
            userId,
            schedule: {
              name: cap.eventName.trim() || undefined,
              date: cap.eventDate,
              time: cap.eventTime,
              timestamp: scheduledTimestamp,
              repeat: cap.repeat,
              repeatConfig: cap.repeat !== 'none' ? {
                type: cap.repeatInfinite ? 'infinite' : 'count',
                count: cap.repeatInfinite ? undefined : cap.repeatCount,
                total: cap.repeatInfinite ? undefined : cap.repeatCount
              } : undefined,
              isPaused: existingCap?.schedule.isPaused ?? editEvent?.schedule.isPaused ?? false
            },
            content: {
              text: filteredTexts[0]?.text.trim() || undefined,
              texts: filteredTexts.map((t:any) => t.text.trim()),
              images: uploadedImages,
              videos: uploadedVideos,
              audios: uploadedAudios,
              documents: uploadedDocuments,
              paymentFormat: cap.paymentEnabled ? {
                enabled: true,
                media: uploadedPaymentUrl ? {
                  type: paymentMime.includes('gif') ? 'gif' : 'image',
                  url: uploadedPaymentUrl,
                  mime: paymentMime
                } : undefined,
                data: cap.paymentData
              } : undefined,
              interactive: (cap.paymentEnabled && cap.paymentData.mode === 'url') ? {
                type: 'cta_url',
                body: { text: "Haz clic para pagar" },
                action: {
                  name: 'cta_url',
                  parameters: {
                    display_text: (cap.paymentData.linkType === 'yape' ? 'Pagar con Yape' : cap.paymentData.linkType === 'plin' ? 'Pagar con Plin' : `Pagar en ${cap.paymentData.bank.trim()}`).substring(0, 20),
                    url: cap.paymentData.url.trim()
                  }
                }
              } : undefined
            },
            createdAt: Date.now()
          };

          onSend(event);
      }
      onClose();
    } catch (err: any) {
      console.error("Error al preparar evento programado:", err);
      alert("Error al subir archivos. Revisa tu conexión.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
        <div className="bg-[#171717] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col border border-[#1a1a1a]">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-[#1a1a1a] shrink-0">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-red-400" />
              <h2 className="text-white font-semibold text-lg">
                {editEvent ? 'Editar Detalles del Evento' : 'Crear Evento Programado'}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-[#0d0f0f] transition-colors"
            >
              <X className="w-5 h-5 text-white/70" />
            </button>
          </div>

          {/* Tabs */}
          {!editEvent && (
            <div className="flex items-center gap-2 px-4 py-3 border-b border-[#1a1a1a] bg-[#0d0f0f] overflow-x-auto shrink-0">
              <div className="flex bg-[#1a1a1a] rounded p-1 mr-2 shrink-0">
                <button 
                  onClick={() => {
                    setMode('single');
                    if(chapters.length > 0) {
                      loadChapter(chapters[0]);
                      setActiveChapterIndex(0);
                    }
                  }}
                  className={`px-3 py-1.5 rounded text-xs font-bold uppercase transition-colors ${mode === 'single' ? 'bg-[#00a884] text-white' : 'text-white/50 hover:text-white'}`}
                >
                  Repetir
                </button>
                <button 
                  onClick={() => {
                    if(mode !== 'vary') {
                      if(chapters.length === 0) addChapter();
                      else { setMode('vary'); loadChapter(chapters[activeChapterIndex]); }
                    }
                  }}
                  className={`px-3 py-1.5 rounded text-xs font-bold uppercase transition-colors ${mode === 'vary' ? 'bg-[#00a884] text-white' : 'text-white/50 hover:text-white'}`}
                >
                  Variar Capítulo
                </button>
              </div>

              {mode === 'vary' && (chapters.length > 0 ? chapters : [{id:1, name:'Capítulo 1'}]).map((cap: any, i: number) => (
                <button
                  key={cap.id}
                  onClick={() => switchChapter(i)}
                  className={`shrink-0 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    activeChapterIndex === i 
                      ? 'bg-[#2a3942] text-[#00a884] shadow-sm' 
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {cap.name}
                </button>
              ))}

              {mode === 'vary' && chapters.length < 10 && (
                <button 
                  onClick={addChapter}
                  className="shrink-0 p-1.5 rounded-full bg-white/5 hover:bg-white/10 transition-colors ml-1"
                >
                  <Plus className="w-4 h-4 text-[#00a884]" />
                </button>
              )}
            </div>
          )}

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Nombre del Evento */}
            <div className="space-y-2">
              <label className="text-white/90 text-sm font-medium flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#00a884]" />
                Nombre del Evento (Opcional)
              </label>
              <input
                type="text"
                placeholder="Ej: Recordatorio de Pago, Mensaje de Bienvenida..."
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                className="w-full px-3 py-2 bg-[#1d1d1d] border border-[#1a1a1a] rounded-lg text-white focus:outline-none focus:border-[#00a884] placeholder-white/20"
              />
            </div>

            {/* Fecha y Hora */}
            <div className="space-y-2">
              <label className="text-white/90 text-sm font-medium flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Fecha y Hora
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 bg-[#1d1d1d] border border-[#1a1a1a] rounded-lg text-white focus:outline-none focus:border-[#00a884]"
                  />
                </div>
                <div>
                  <input
                    type="time"
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                    className="w-full px-3 py-2 bg-[#1d1d1d] border border-[#1a1a1a] rounded-lg text-white focus:outline-none focus:border-[#00a884]"
                  />
                </div>
              </div>
            </div>

            {mode === 'single' && (
              <>
                {/* Repetición */}
                <div className="space-y-2">
                  <label className="text-white/90 text-sm font-medium flex items-center gap-2">
                    <RefreshCw className="w-4 h-4" />
                    Repetición
                  </label>
                  <select
                    value={repeat}
                    onChange={(e) => setRepeat(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#1d1d1d] border border-[#1a1a1a] rounded-lg text-white focus:outline-none focus:border-[#00a884] appearance-none"
                  >
                    <option value="none">No repetir</option>
                    <option value="daily">Diario</option>
                    <option value="weekly">Semanal</option>
                    <option value="monthly">Mensual</option>
                    <option value="yearly">Anual</option>
                  </select>
                </div>

                {/* Configuración avanzada de repetición */}
                {repeat !== 'none' && (
                  <div className="bg-[#1d1d1d] p-4 rounded-xl border border-white/5 space-y-3 animate-in fade-in slide-in-from-top-2">
                    <div className="flex items-center justify-between">
                      <span className="text-white/70 text-xs font-bold uppercase tracking-wider">Control de Repetición</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="repeatInfinite"
                          checked={repeatInfinite}
                          onChange={(e) => setRepeatInfinite(e.target.checked)}
                          className="w-4 h-4 accent-[#00a884] cursor-pointer"
                        />
                        <label htmlFor="repeatInfinite" className="text-white/90 text-xs cursor-pointer">Repetir siempre</label>
                      </div>
                    </div>
                    
                    {!repeatInfinite && (
                      <div className="space-y-2">
                        <label className="text-white/50 text-[11px]">Número de repeticiones:</label>
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min="1"
                            max="100"
                            value={repeatCount}
                            onChange={(e) => setRepeatCount(parseInt(e.target.value))}
                            className="flex-1 accent-[#00a884]"
                          />
                          <input
                            type="number"
                            min="1"
                            value={repeatCount}
                            onChange={(e) => setRepeatCount(Math.max(1, parseInt(e.target.value) || 1))}
                            className="w-16 px-2 py-1 bg-black/30 border border-white/10 rounded text-center text-white text-sm"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Contenidos */}
            <div className="space-y-4">
              <h3 className="text-white/90 text-sm font-semibold">Contenidos</h3>

              {/* Textos */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <label className="text-white/70 text-sm">Textos</label>
                  {texts.length < 30 && (
                    <button
                      onClick={handleAddText}
                      className="ml-auto w-6 h-6 rounded-full bg-[#00a884] flex items-center justify-center hover:bg-[#00d699] transition-colors"
                    >
                      <Plus className="w-4 h-4 text-white" />
                    </button>
                  )}
                </div>
                {texts.length > 0 && (
                  <div className="space-y-3">
                    {texts.map((txtItem, idx) => (
                      <div key={txtItem.id} className="relative group">
                        <div className="relative">
                          <EmojiInput
                            value={txtItem.text}
                            onChange={(value) => updateTextValue(txtItem.id, value)}
                            placeholder="Escribe un mensaje..."
                            className="w-full px-3 py-2 bg-[#1d1d1d] border border-[#1a1a1a] rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-[#00a884] resize-none pr-10"
                          />
                          <button
                            onClick={() => {
                              setShowEmojiPicker(showEmojiPicker?.type === 'text' && showEmojiPicker?.index === idx ? null : { type: 'text', index: idx });
                            }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[#0d0f0f]"
                          >
                            <Smile className="w-4 h-4 text-white/70" />
                          </button>
                          {/* Emoji Picker */}
                          {showEmojiPicker?.type === 'text' && showEmojiPicker?.index === idx && (
                            <>
                              <div
                                className="fixed inset-0 z-[100001]"
                                onClick={() => setShowEmojiPicker(null)}
                              />
                              <div className="absolute top-[80%] right-0 mb-2 bg-[#233138] border border-[#1a1a1a] rounded-lg shadow-2xl z-[100002] h-[320px] w-[340px] flex flex-col" onClick={(e) => e.stopPropagation()}>
                                <div className="p-2 border-b border-[#1a1a1a]">
                                  <div className="bg-[#1a1a1a] rounded-lg flex items-center px-3 py-1.5">
                                    <Search className="w-4 h-4 text-white/70 mr-2" />
                                    <input
                                      type="text"
                                      placeholder="Buscar emojis..."
                                      className="flex-1 bg-transparent text-white text-sm outline-none placeholder-white/50"
                                      value={emojiSearchQuery}
                                      onChange={(e) => setEmojiSearchQuery(e.target.value)}
                                    />
                                  </div>
                                </div>
                                <div className="flex items-center gap-0.5 px-1.5 py-1.5 border-b border-[#1a1a1a] overflow-x-auto">
                                  {emojiCategories.map(category => {
                                    const getIcon = () => {
                                      switch (category.iconType) {
                                        case 'smile': return <Smile className="w-4 h-4" />;
                                        case 'users': return <Users className="w-4 h-4" />;
                                        case 'leaf': return <Leaf className="w-4 h-4" />;
                                        case 'coffee': return <Coffee className="w-4 h-4" />;
                                        case 'map-pin': return <MapPin className="w-4 h-4" />;
                                        case 'activity': return <Activity className="w-4 h-4" />;
                                        case 'lightbulb': return <Lightbulb className="w-4 h-4" />;
                                        case 'hash': return <Hash className="w-4 h-4" />;
                                        case 'flag': return <Flag className="w-4 h-4" />;
                                        default: return <Smile className="w-4 h-4" />;
                                      }
                                    };
                                    return (
                                      <button
                                        key={category.id}
                                        onClick={() => setActiveEmojiCategory(category.id)}
                                        className={`shrink-0 p-1.5 rounded transition-colors flex items-center justify-center ${activeEmojiCategory === category.id ? 'bg-[#0d0f0f] text-[#00ff00] border-b-2 border-[#00ff00]' : 'hover:bg-[#0d0f0f] text-white/70'}`}
                                      >
                                        {getIcon()}
                                      </button>
                                    );
                                  })}
                                </div>
                                <div className="flex-1 overflow-y-auto p-1">
                                  <div className="grid grid-cols-8 gap-0">
                                    {(emojiSearchQuery
                                      ? emojisByCategory[activeEmojiCategory]?.filter(emoji =>
                                        emojiSearchQuery.length === 0 || emoji.includes(emojiSearchQuery)
                                      ) || []
                                      : emojisByCategory[activeEmojiCategory] || []
                                    ).map((emoji, emojiIdx) => (
                                      <button
                                        key={`${activeEmojiCategory}-${emojiIdx}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          updateTextValue(txtItem.id, txtItem.text + emoji);
                                        }}
                                        className="text-lg hover:bg-[#0d0f0f] rounded p-0.5 transition-colors flex items-center justify-center aspect-square min-h-[32px]"
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                        {idx > 0 && (
                          <button
                            onClick={() => removeText(txtItem.id)}
                            className="absolute -top-2 -right-2 p-1.5 rounded-full bg-red-500 hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-white" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Imágenes */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Image className="w-4 h-4 text-white/70" />
                  <label className="text-white/70 text-sm">Fotos</label>
                  {images.length < 30 && (
                    <button
                      onClick={() => imageInputRef.current?.click()}
                      className="ml-auto w-6 h-6 rounded-full bg-[#00a884] flex items-center justify-center hover:bg-[#00d699] transition-colors"
                    >
                      <Plus className="w-4 h-4 text-white" />
                    </button>
                  )}
                </div>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleAddImage(e.target.files);
                    e.target.value = '';
                  }}
                />
                {images.length > 0 && (
                  <div className="space-y-3">
                    {images.map((img, idx) => (
                      <div key={img.id} className="space-y-2">
                        {/* Thumbnail de imagen */}
                        {img.preview && (
                          <div className="relative group">
                            <img
                              src={img.preview}
                              alt={img.file?.name || (img.url ? img.url.split('/').pop() : 'Imagen')}
                              className="w-20 h-20 object-cover rounded"
                            />
                            <button
                              onClick={() => removeImage(img.id)}
                              className="absolute -top-1 -right-1 p-1 rounded-full bg-red-500/90 hover:bg-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="w-3 h-3 text-white" />
                            </button>
                          </div>
                        )}
                        {/* Input de mensaje para esta imagen */}
                        <div className="relative">
                          <EmojiInput
                            value={img.message}
                            onChange={(value) => updateImageMessage(img.id, value)}
                            placeholder="Escribe un mensaje..."
                            className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#1a1a1a] rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-[#00a884] text-sm"
                          />
                          <button
                            onClick={() => {
                              setShowEmojiPicker(showEmojiPicker?.type === 'image' && showEmojiPicker?.index === idx ? null : { type: 'image', index: idx });
                            }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[#0d0f0f]"
                          >
                            <Smile className="w-4 h-4 text-white/70" />
                          </button>
                          {/* Emoji Picker */}
                          {showEmojiPicker?.type === 'image' && showEmojiPicker?.index === idx && (
                            <>
                              <div
                                className="fixed inset-0 z-[100001]"
                                onClick={() => setShowEmojiPicker(null)}
                              />
                              <div className="absolute bottom-full right-0 mb-2 bg-[#233138] border border-[#1a1a1a] rounded-lg shadow-2xl z-[100002] h-[320px] w-[340px] flex flex-col" onClick={(e) => e.stopPropagation()}>
                                <div className="p-2 border-b border-[#1a1a1a]">
                                  <div className="bg-[#1a1a1a] rounded-lg flex items-center px-3 py-1.5">
                                    <Search className="w-4 h-4 text-white/70 mr-2" />
                                    <input
                                      type="text"
                                      placeholder="Buscar emojis..."
                                      className="flex-1 bg-transparent text-white text-sm outline-none placeholder-white/50"
                                      value={emojiSearchQuery}
                                      onChange={(e) => setEmojiSearchQuery(e.target.value)}
                                    />
                                  </div>
                                </div>
                                <div className="flex items-center gap-0.5 px-1.5 py-1.5 border-b border-[#1a1a1a] overflow-x-auto">
                                  {emojiCategories.map(category => {
                                    const getIcon = () => {
                                      switch (category.iconType) {
                                        case 'smile': return <Smile className="w-4 h-4" />;
                                        case 'users': return <Users className="w-4 h-4" />;
                                        case 'leaf': return <Leaf className="w-4 h-4" />;
                                        case 'coffee': return <Coffee className="w-4 h-4" />;
                                        case 'map-pin': return <MapPin className="w-4 h-4" />;
                                        case 'activity': return <Activity className="w-4 h-4" />;
                                        case 'lightbulb': return <Lightbulb className="w-4 h-4" />;
                                        case 'hash': return <Hash className="w-4 h-4" />;
                                        case 'flag': return <Flag className="w-4 h-4" />;
                                        default: return <Smile className="w-4 h-4" />;
                                      }
                                    };
                                    return (
                                      <button
                                        key={category.id}
                                        onClick={() => setActiveEmojiCategory(category.id)}
                                        className={`shrink-0 p-1.5 rounded transition-colors flex items-center justify-center ${activeEmojiCategory === category.id ? 'bg-[#0d0f0f] text-[#00ff00] border-b-2 border-[#00ff00]' : 'hover:bg-[#0d0f0f] text-white/70'}`}
                                      >
                                        {getIcon()}
                                      </button>
                                    );
                                  })}
                                </div>
                                <div className="flex-1 overflow-y-auto p-1">
                                  <div className="grid grid-cols-8 gap-0">
                                    {(emojiSearchQuery
                                      ? emojisByCategory[activeEmojiCategory]?.filter(emoji =>
                                        emojiSearchQuery.length === 0 || emoji.includes(emojiSearchQuery)
                                      ) || []
                                      : emojisByCategory[activeEmojiCategory] || []
                                    ).map((emoji, emojiIdx) => (
                                      <button
                                        key={`${activeEmojiCategory}-${emojiIdx}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          updateImageMessage(img.id, img.message + emoji);
                                        }}
                                        className="text-lg hover:bg-[#0d0f0f] rounded p-0.5 transition-colors flex items-center justify-center aspect-square min-h-[32px]"
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Videos */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Video className="w-4 h-4 text-white/70" />
                  <label className="text-white/70 text-sm">Videos</label>
                  {videos.length < 30 && (
                    <button
                      onClick={() => videoInputRef.current?.click()}
                      className="ml-auto w-6 h-6 rounded-full bg-[#00a884] flex items-center justify-center hover:bg-[#00d699] transition-colors"
                    >
                      <Plus className="w-4 h-4 text-white" />
                    </button>
                  )}
                </div>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleAddVideo(e.target.files);
                    e.target.value = '';
                  }}
                />
                {videos.length > 0 && (
                  <div className="space-y-3">
                    {videos.map((vid, idx) => (
                      <div key={vid.id} className="space-y-2">
                        {/* Thumbnail de video */}
                        {vid.preview && (
                          <div className="relative group">
                            <img
                              src={vid.preview}
                              alt={vid.file?.name || (vid.url ? vid.url.split('/').pop() : 'Video')}
                              className="w-20 h-20 object-cover rounded"
                            />
                            <button
                              onClick={() => removeVideo(vid.id)}
                              className="absolute -top-1 -right-1 p-1 rounded-full bg-red-500/90 hover:bg-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="w-3 h-3 text-white" />
                            </button>
                          </div>
                        )}
                        {/* Input de mensaje para este video */}
                        <div className="relative">
                          <EmojiInput
                            value={vid.message}
                            onChange={(value) => updateVideoMessage(vid.id, value)}
                            placeholder="Escribe un mensaje..."
                            className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#1a1a1a] rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-[#00a884] text-sm"
                          />
                          <button
                            onClick={() => {
                              setShowEmojiPicker(showEmojiPicker?.type === 'video' && showEmojiPicker?.index === idx ? null : { type: 'video', index: idx });
                            }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[#0d0f0f]"
                          >
                            <Smile className="w-4 h-4 text-white/70" />
                          </button>
                          {/* Emoji Picker */}
                          {showEmojiPicker?.type === 'video' && showEmojiPicker?.index === idx && (
                            <>
                              <div
                                className="fixed inset-0 z-[100001]"
                                onClick={() => setShowEmojiPicker(null)}
                              />
                              <div className="absolute bottom-full right-0 mb-2 bg-[#233138] border border-[#1a1a1a] rounded-lg shadow-2xl z-[100002] h-[320px] w-[340px] flex flex-col" onClick={(e) => e.stopPropagation()}>
                                <div className="p-2 border-b border-[#1a1a1a]">
                                  <div className="bg-[#1a1a1a] rounded-lg flex items-center px-3 py-1.5">
                                    <Search className="w-4 h-4 text-white/70 mr-2" />
                                    <input
                                      type="text"
                                      placeholder="Buscar emojis..."
                                      className="flex-1 bg-transparent text-white text-sm outline-none placeholder-white/50"
                                      value={emojiSearchQuery}
                                      onChange={(e) => setEmojiSearchQuery(e.target.value)}
                                    />
                                  </div>
                                </div>
                                <div className="flex items-center gap-0.5 px-1.5 py-1.5 border-b border-[#1a1a1a] overflow-x-auto">
                                  {emojiCategories.map(category => {
                                    const getIcon = () => {
                                      switch (category.iconType) {
                                        case 'smile': return <Smile className="w-4 h-4" />;
                                        case 'users': return <Users className="w-4 h-4" />;
                                        case 'leaf': return <Leaf className="w-4 h-4" />;
                                        case 'coffee': return <Coffee className="w-4 h-4" />;
                                        case 'map-pin': return <MapPin className="w-4 h-4" />;
                                        case 'activity': return <Activity className="w-4 h-4" />;
                                        case 'lightbulb': return <Lightbulb className="w-4 h-4" />;
                                        case 'hash': return <Hash className="w-4 h-4" />;
                                        case 'flag': return <Flag className="w-4 h-4" />;
                                        default: return <Smile className="w-4 h-4" />;
                                      }
                                    };
                                    return (
                                      <button
                                        key={category.id}
                                        onClick={() => setActiveEmojiCategory(category.id)}
                                        className={`shrink-0 p-1.5 rounded transition-colors flex items-center justify-center ${activeEmojiCategory === category.id ? 'bg-[#0d0f0f] text-[#00ff00] border-b-2 border-[#00ff00]' : 'hover:bg-[#0d0f0f] text-white/70'}`}
                                      >
                                        {getIcon()}
                                      </button>
                                    );
                                  })}
                                </div>
                                <div className="flex-1 overflow-y-auto p-1">
                                  <div className="grid grid-cols-8 gap-0">
                                    {(emojiSearchQuery
                                      ? emojisByCategory[activeEmojiCategory]?.filter(emoji =>
                                        emojiSearchQuery.length === 0 || emoji.includes(emojiSearchQuery)
                                      ) || []
                                      : emojisByCategory[activeEmojiCategory] || []
                                    ).map((emoji, idx) => (
                                      <button
                                        key={`${activeEmojiCategory}-${idx}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          updateVideoMessage(vid.id, vid.message + emoji);
                                        }}
                                        className="text-lg hover:bg-[#0d0f0f] rounded p-0.5 transition-colors flex items-center justify-center aspect-square min-h-[32px]"
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Audios */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Headphones className="w-4 h-4 text-white/70" />
                  <label className="text-white/70 text-sm">Audios</label>
                  {audios.length < 30 && (
                    <div className="ml-auto flex items-center gap-2">
                      <button
                        onClick={() => setShowAudioRecorder(true)}
                        className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center hover:bg-red-600 transition-colors shadow-sm"
                        title="Grabar Audio"
                      >
                        <Mic className="w-4 h-4 text-white" />
                      </button>
                      <button
                        onClick={() => audioInputRef.current?.click()}
                        className="w-8 h-8 rounded-full bg-[#00a884] flex items-center justify-center hover:bg-[#00d699] transition-colors shadow-sm"
                        title="Subir Audio"
                      >
                        <Plus className="w-5 h-5 text-white" />
                      </button>
                    </div>
                  )}
                </div>
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleAddAudio(e.target.files);
                    e.target.value = '';
                  }}
                />
                {audios.length > 0 && (
                  <div className="space-y-2">
                    {audios.map((aud) => (
                      <div key={aud.id} className="space-y-2 p-2 bg-[#202c33] rounded-lg">
                        <div className="flex items-center gap-2">
                          <span className="text-white/70 text-sm flex-1 truncate">
                            {aud.file?.name || (aud.url ? aud.url.split('/').pop() : 'Audio')}
                          </span>
                          <button
                            onClick={() => removeAudio(aud.id)}
                            className="p-1 rounded hover:bg-[#1a1a1a]"
                          >
                            <Trash2 className="w-4 h-4 text-red-400" />
                          </button>
                        </div>
                        <div className="relative">
                          <EmojiInput
                            value={aud.message}
                            onChange={(value) => updateAudioMessage(aud.id, value)}
                            placeholder="Escribe un mensaje..."
                            className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#1a1a1a] rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-[#00a884] text-sm"
                          />
                          <button
                            onClick={() => {
                              const currentIndex = audios.indexOf(aud);
                              setShowEmojiPicker(showEmojiPicker?.type === 'audio' && showEmojiPicker?.index === currentIndex ? null : { type: 'audio', index: currentIndex });
                            }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[#0d0f0f]"
                          >
                            <Smile className="w-4 h-4 text-white/70" />
                          </button>
                          {/* Emoji Picker */}
                          {showEmojiPicker?.type === 'audio' && showEmojiPicker?.index === audios.indexOf(aud) && (
                            <>
                              <div
                                className="fixed inset-0 z-[100001]"
                                onClick={() => setShowEmojiPicker(null)}
                              />
                              <div className="absolute bottom-full right-0 mb-2 bg-[#233138] border border-[#1a1a1a] rounded-lg shadow-2xl z-[100002] h-[320px] w-[340px] flex flex-col" onClick={(e) => e.stopPropagation()}>
                                <div className="p-2 border-b border-[#1a1a1a]">
                                  <div className="bg-[#1a1a1a] rounded-lg flex items-center px-3 py-1.5">
                                    <Search className="w-4 h-4 text-white/70 mr-2" />
                                    <input
                                      type="text"
                                      placeholder="Buscar emojis..."
                                      className="flex-1 bg-transparent text-white text-sm outline-none placeholder-white/50"
                                      value={emojiSearchQuery}
                                      onChange={(e) => setEmojiSearchQuery(e.target.value)}
                                    />
                                  </div>
                                </div>
                                <div className="flex items-center gap-0.5 px-1.5 py-1.5 border-b border-[#1a1a1a] overflow-x-auto">
                                  {emojiCategories.map(category => {
                                    const getIcon = () => {
                                      switch (category.iconType) {
                                        case 'smile': return <Smile className="w-4 h-4" />;
                                        case 'users': return <Users className="w-4 h-4" />;
                                        case 'leaf': return <Leaf className="w-4 h-4" />;
                                        case 'coffee': return <Coffee className="w-4 h-4" />;
                                        case 'map-pin': return <MapPin className="w-4 h-4" />;
                                        case 'activity': return <Activity className="w-4 h-4" />;
                                        case 'lightbulb': return <Lightbulb className="w-4 h-4" />;
                                        case 'hash': return <Hash className="w-4 h-4" />;
                                        case 'flag': return <Flag className="w-4 h-4" />;
                                        default: return <Smile className="w-4 h-4" />;
                                      }
                                    };
                                    return (
                                      <button
                                        key={category.id}
                                        onClick={() => setActiveEmojiCategory(category.id)}
                                        className={`shrink-0 p-1.5 rounded transition-colors flex items-center justify-center ${activeEmojiCategory === category.id ? 'bg-[#0d0f0f] text-[#00ff00] border-b-2 border-[#00ff00]' : 'hover:bg-[#0d0f0f] text-white/70'}`}
                                      >
                                        {getIcon()}
                                      </button>
                                    );
                                  })}
                                </div>
                                <div className="flex-1 overflow-y-auto p-1">
                                  <div className="grid grid-cols-8 gap-0">
                                    {(emojiSearchQuery
                                      ? emojisByCategory[activeEmojiCategory]?.filter(emoji =>
                                        emojiSearchQuery.length === 0 || emoji.includes(emojiSearchQuery)
                                      ) || []
                                      : emojisByCategory[activeEmojiCategory] || []
                                    ).map((emoji, idx) => (
                                      <button
                                        key={`${activeEmojiCategory}-${idx}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          updateAudioMessage(aud.id, aud.message + emoji);
                                        }}
                                        className="text-lg hover:bg-[#0d0f0f] rounded p-0.5 transition-colors flex items-center justify-center aspect-square min-h-[32px]"
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Documentos */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="w-4 h-4 text-white/70" />
                  <label className="text-white/70 text-sm">Documentos</label>
                  {documents.length < 30 && (
                    <button
                      onClick={() => documentInputRef.current?.click()}
                      className="ml-auto w-6 h-6 rounded-full bg-[#00a884] flex items-center justify-center hover:bg-[#00d699] transition-colors"
                    >
                      <Plus className="w-4 h-4 text-white" />
                    </button>
                  )}
                </div>
                <input
                  ref={documentInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.txt"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleAddDocument(e.target.files);
                    e.target.value = '';
                  }}
                />
                {documents.length > 0 && (
                  <div className="space-y-2">
                    {documents.map((doc) => (
                      <div key={doc.id} className="space-y-2 p-2 bg-[#202c33] rounded-lg">
                        <div className="flex items-center gap-2">
                          <span className="text-white/70 text-sm flex-1 truncate">
                            {doc.file?.name || (doc.url ? doc.url.split('/').pop() : 'Documento')}
                            {doc.file?.size ? ` (${formatFileSize(doc.file.size)})` : ' (—)'}
                          </span>
                          <button
                            onClick={() => removeDocument(doc.id)}
                            className="p-1 rounded hover:bg-[#1a1a1a]"
                          >
                            <Trash2 className="w-4 h-4 text-red-400" />
                          </button>
                        </div>
                        <div className="relative">
                          <EmojiInput
                            value={doc.message}
                            onChange={(value) => updateDocumentMessage(doc.id, value)}
                            placeholder="Escribe un mensaje..."
                            className="w-full px-3 py-2 bg-[#1a1a1a] border border-[#1a1a1a] rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-[#00a884] text-sm"
                          />
                          <button
                            onClick={() => {
                              const currentIndex = documents.indexOf(doc);
                              setShowEmojiPicker(showEmojiPicker?.type === 'document' && showEmojiPicker?.index === currentIndex ? null : { type: 'document', index: currentIndex });
                            }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[#0d0f0f]"
                          >
                            <Smile className="w-4 h-4 text-white/70" />
                          </button>
                          {/* Emoji Picker */}
                          {showEmojiPicker?.type === 'document' && showEmojiPicker?.index === documents.indexOf(doc) && (
                            <>
                              <div
                                className="fixed inset-0 z-[100001]"
                                onClick={() => setShowEmojiPicker(null)}
                              />
                              <div className="absolute bottom-full right-0 mb-2 bg-[#233138] border border-[#1a1a1a] rounded-lg shadow-2xl z-[100002] h-[320px] w-[340px] flex flex-col" onClick={(e) => e.stopPropagation()}>
                                <div className="p-2 border-b border-[#1a1a1a]">
                                  <div className="bg-[#1a1a1a] rounded-lg flex items-center px-3 py-1.5">
                                    <Search className="w-4 h-4 text-white/70 mr-2" />
                                    <input
                                      type="text"
                                      placeholder="Buscar emojis..."
                                      className="flex-1 bg-transparent text-white text-sm outline-none placeholder-white/50"
                                      value={emojiSearchQuery}
                                      onChange={(e) => setEmojiSearchQuery(e.target.value)}
                                    />
                                  </div>
                                </div>
                                <div className="flex items-center gap-0.5 px-1.5 py-1.5 border-b border-[#1a1a1a] overflow-x-auto">
                                  {emojiCategories.map(category => {
                                    const getIcon = () => {
                                      switch (category.iconType) {
                                        case 'smile': return <Smile className="w-4 h-4" />;
                                        case 'users': return <Users className="w-4 h-4" />;
                                        case 'leaf': return <Leaf className="w-4 h-4" />;
                                        case 'coffee': return <Coffee className="w-4 h-4" />;
                                        case 'map-pin': return <MapPin className="w-4 h-4" />;
                                        case 'activity': return <Activity className="w-4 h-4" />;
                                        case 'lightbulb': return <Lightbulb className="w-4 h-4" />;
                                        case 'hash': return <Hash className="w-4 h-4" />;
                                        case 'flag': return <Flag className="w-4 h-4" />;
                                        default: return <Smile className="w-4 h-4" />;
                                      }
                                    };
                                    return (
                                      <button
                                        key={category.id}
                                        onClick={() => setActiveEmojiCategory(category.id)}
                                        className={`shrink-0 p-1.5 rounded transition-colors flex items-center justify-center ${activeEmojiCategory === category.id ? 'bg-[#0d0f0f] text-[#00ff00] border-b-2 border-[#00ff00]' : 'hover:bg-[#0d0f0f] text-white/70'}`}
                                      >
                                        {getIcon()}
                                      </button>
                                    );
                                  })}
                                </div>
                                <div className="flex-1 overflow-y-auto p-1">
                                  <div className="grid grid-cols-8 gap-0">
                                    {(emojiSearchQuery
                                      ? emojisByCategory[activeEmojiCategory]?.filter(emoji =>
                                        emojiSearchQuery.length === 0 || emoji.includes(emojiSearchQuery)
                                      ) || []
                                      : emojisByCategory[activeEmojiCategory] || []
                                    ).map((emoji, idx) => (
                                      <button
                                        key={`${activeEmojiCategory}-${idx}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          updateDocumentMessage(doc.id, doc.message + emoji);
                                        }}
                                        className="text-lg hover:bg-[#0d0f0f] rounded p-0.5 transition-colors flex items-center justify-center aspect-square min-h-[32px]"
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Formato de Pago */}
              <div className="border-t border-[#1a1a1a] pt-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={paymentEnabled}
                    onChange={(e) => setPaymentEnabled(e.target.checked)}
                    className="w-4 h-4 rounded border-[#1a1a1a] bg-[#202c33] text-[#00a884] focus:ring-[#00a884]"
                  />
                  <CreditCard className="w-4 h-4 text-green-400" />
                  <span className="text-white/90 text-sm font-medium">Formato de Pago</span>
                </label>

                {paymentEnabled && (
                  <div className="mt-3 space-y-3 pl-6">
                    {/* Imagen del formato de pago */}
                    <div>
                      <label className="text-white/70 text-sm mb-2 block">Imagen o GIF</label>
                      {paymentImage ? (
                        <div className="flex items-center gap-2 p-2 bg-[#202c33] rounded-lg">
                          <span className="text-white/70 text-sm flex-1 truncate">{paymentImage.name}</span>
                          <button
                            onClick={() => setPaymentImage(null)}
                            className="p-1 rounded hover:bg-[#1a1a1a]"
                          >
                            <Trash2 className="w-4 h-4 text-red-400" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => paymentImageInputRef.current?.click()}
                          className="w-full px-3 py-2 bg-[#202c33] border border-[#1a1a1a] rounded-lg text-white/70 hover:border-[#00a884] transition-colors text-sm"
                        >
                          Seleccionar imagen/GIF
                        </button>
                      )}
                      <input
                        ref={paymentImageInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setPaymentImage(file);
                        }}
                      />
                    </div>

                    {/* Campos del formato de pago */}
                    <div className="space-y-2">
                      <div>
                        <label className="text-white/70 text-sm mb-1 block">Nombre del beneficiario *</label>
                        <input
                          type="text"
                          value={paymentData.name}
                          onChange={(e) => setPaymentData({ ...paymentData, name: e.target.value })}
                          placeholder="Juan Pérez"
                          className="w-full px-3 py-2 bg-[#202c33] border border-[#1a1a1a] rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-[#00a884]"
                        />
                      </div>
                      <div>
                        <label className="text-white/70 text-sm mb-1 block text-left">Banco *</label>
                        <input
                          type="text"
                          value={paymentData.bank}
                          onChange={(e) => setPaymentData({ ...paymentData, bank: e.target.value })}
                          placeholder="BCP"
                          className="w-full px-3 py-2 bg-[#202c33] border border-[#1a1a1a] rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-[#00a884]"
                        />
                      </div>

                      {/* Selector de modo Texto vs URL */}
                      <div className="pt-2">
                        <label className="text-white/70 text-[10px] uppercase font-bold tracking-widest mb-2 block text-left">Tipo de Crédito</label>
                        <div className="flex bg-[#1a1a1a] p-1 rounded-lg">
                          <button
                            type="button"
                            onClick={() => setPaymentData({ ...paymentData, mode: 'text' })}
                            className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-all ${paymentData.mode === 'text' ? 'bg-[#00a884] text-white shadow-lg' : 'text-white/50 hover:text-white'}`}
                          >
                            TEXTO
                          </button>
                          <button
                            type="button"
                            onClick={() => setPaymentData({ ...paymentData, mode: 'url' })}
                            className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-all ${paymentData.mode === 'url' ? 'bg-[#00a884] text-white shadow-lg' : 'text-white/50 hover:text-white'}`}
                          >
                            URL
                          </button>
                        </div>
                      </div>

                      {paymentData.mode === 'text' ? (
                        <div className="space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
                          <div>
                            <label className="text-white/70 text-sm mb-1 block text-left">CCI</label>
                            <input
                              type="text"
                              value={paymentData.cci}
                              onChange={(e) => setPaymentData({ ...paymentData, cci: e.target.value })}
                              placeholder="00219123456789012345"
                              className="w-full px-3 py-2 bg-[#202c33] border border-[#1a1a1a] rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-[#00a884]"
                            />
                          </div>
                          <div>
                            <label className="text-white/70 text-sm mb-1 block text-left">Número de cuenta</label>
                            <input
                              type="text"
                              value={paymentData.accountNumber}
                              onChange={(e) => setPaymentData({ ...paymentData, accountNumber: e.target.value })}
                              placeholder="191-2345678-0"
                              className="w-full px-3 py-2 bg-[#202c33] border border-[#1a1a1a] rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-[#00a884]"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="animate-in fade-in slide-in-from-top-1 duration-200 space-y-3">
                          {/* Selector de Aplicación */}
                          <div>
                            <label className="text-white/70 text-[10px] uppercase font-bold tracking-widest mb-2 block text-left">Plataforma de Pago</label>
                            <div className="grid grid-cols-3 gap-2">
                              {['yape', 'plin', 'custom'].map((type) => (
                                <button
                                  key={type}
                                  type="button"
                                  onClick={() => {
                                    const defaultBank = type === 'yape' ? 'Yape' : type === 'plin' ? 'Plin' : paymentData.bank;
                                    setPaymentData({ 
                                      ...paymentData, 
                                      linkType: type as any,
                                      bank: defaultBank,
                                      url: type === 'custom' ? '' : paymentData.url
                                    });
                                  }}
                                  className={`py-1.5 rounded-md text-[10px] font-bold transition-all border ${
                                    paymentData.linkType === type 
                                      ? 'bg-[#00a884]/20 border-[#00a884] text-[#00a884]' 
                                      : 'bg-[#1a1a1a] border-transparent text-white/40 hover:text-white'
                                  }`}
                                >
                                  {type.toUpperCase()}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="text-white/70 text-sm mb-1 block text-left">
                              {paymentData.linkType === 'custom' ? 'URL de Pago / Link' : `Número de ${paymentData.linkType === 'yape' ? 'Yape' : 'Plin'}`}
                            </label>
                            <div className="relative">
                              {paymentData.linkType === 'custom' ? (
                                <input
                                  type="text"
                                  value={paymentData.url}
                                  onChange={(e) => setPaymentData({ ...paymentData, url: e.target.value })}
                                  placeholder="https://checkout.su-sitio.com/pay"
                                  className="w-full px-3 py-2 bg-[#202c33] border border-[#1a1a1a] rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-[#00a884] pr-10"
                                />
                              ) : (
                                <div className="flex gap-2">
                                  <div className="flex-1 relative">
                                    <input
                                      type="tel"
                                      value={paymentData.phoneNumber}
                                      onChange={(e) => {
                                        const val = e.target.value.replace(/\D/g, '').slice(0, 9);
                                        const newUrl = val ? `${paymentData.linkType}://send/${val}` : '';
                                        setPaymentData({ ...paymentData, phoneNumber: val, url: newUrl });
                                      }}
                                      placeholder="999888777"
                                      className="w-full px-3 py-2 bg-[#202c33] border border-[#1a1a1a] rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-[#00a884]"
                                    />
                                    <Hash className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                  </div>
                                </div>
                              )}
                              {paymentData.linkType === 'custom' && <CreditCard className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />}
                            </div>
                            <p className="text-[10px] text-white/30 mt-1 text-left italic">
                              {paymentData.linkType === 'custom' 
                                ? 'El usuario será redirigido a este link para completar el pago.' 
                                : `Se generará un enlace inteligente: ${paymentData.url || '...'}`}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 p-4 border-t border-[#1a1a1a] shrink-0">
            <button
              onClick={onClose}
              className="px-4 py-2 text-white/70 hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSend}
              disabled={isUploading}
              className={`px-6 py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-all ${
                isUploading 
                  ? 'bg-gray-700 cursor-not-allowed text-white/50' 
                  : 'bg-[#00a884] text-white hover:bg-[#00d699]'
              }`}
            >
              {isUploading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Programar Evento
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Audio Recorder */}
      {
        showAudioRecorder && (
          <AudioRecorder
            onClose={() => setShowAudioRecorder(false)}
            onSend={(file) => {
              const newAudio = {
                id: `aud_${Date.now()}_${Math.random()}`,
                file,
                message: ''
              };
              setAudios(prev => [...prev, newAudio]);
              setShowAudioRecorder(false);
            }}
          />
        )
      }
    </>
  );
};
