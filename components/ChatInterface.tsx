
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  MoreVertical,
  Plus,
  Send,
  CheckCheck,
  Bot,
  User as UserIcon,
  Pause,
  Play,
  Archive,
  Paperclip,
  Smile,
  Mic,
  MessageSquare,
  Tag,
  Info,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ChevronRight,
  Mail,
  X,
  Copy,
  Edit,
  Trash2,
  Building,
  Grid3x3,
  List,
  Zap,
  Star,
  LogOut,
  Check,
  AlertCircle,
  Bell,
  BellOff,
  Megaphone,
  Clock,
  Heart,
  AlertTriangle,
  Shield,
  CheckSquare,
  Calendar,
  FileText,
  Image,
  Camera,
  Video,
  Headphones,
  BarChart3,
  Menu,
  ShoppingBag,
  Receipt,
  Users,
  Leaf,
  Coffee,
  MapPin,
  Activity,
  Lightbulb,
  Hash,
  Flag,
  Phone,
  ExternalLink,
  Reply,
  ChevronsRight,
  Globe,
  Link2,
  Folder,
  RefreshCcw,
  Pin,
  AppWindow,
  BellRing
} from 'lucide-react';
import { BotUser, ChatMessage, Poll, MessageType, ScheduledEvent, PaymentFormat } from '../types';
import { getBotResponse } from '../services/geminiService';
import { useIsLightTheme } from './AccountSwitcher';
import { CampaignCreator } from './CampaignCreator';
import { emojiCategories, emojisByCategory } from './emojiData';
import { EmojiText } from './EmojiText';
import { EmojiInput } from './EmojiInput';
import { PollCreator } from './PollCreator';
import { EventCreator } from './EventCreator';
import { MediaPicker } from './MediaPicker';
import { DocumentPicker } from './DocumentPicker';
import { CameraCapture } from './CameraCapture';
import { ImageEditor } from './ImageEditor';
import { AudioRecorder } from './AudioRecorder';
import { ContactPicker } from './ContactPicker';
import { VideoPreview } from './VideoPreview';
import { SchedulerCalendar } from './SchedulerCalendar';
import { PopupCreator } from './PopupCreator';
import { SocialPublishScheduler } from './SocialPublishScheduler';
import { GmailTemplatesPanel } from './GmailTemplatesPanel';
import { GmailComposePanel } from './GmailComposePanel';
import { getPublicCatalogUrl, resolveLocalCompanyId } from '../constants/catalogPublic';
import { API_BASE_URL, PUBLIC_API_BASE } from '../constants/api';
import twemoji from 'twemoji';

const SERVER_URL = PUBLIC_API_BASE;

/** Selector de redes (mismo orden/colores que producción). */
const NETWORK_CHANNELS = [
  { key: 'instagram', name: 'Instagram', brandColor: '#E4405F' },
  { key: 'messenger', name: 'Messenger', brandColor: '#0084FF' },
  { key: 'whatsapp', name: 'WhatsApp', brandColor: '#25D366' },
  { key: 'telegram', name: 'Telegram', brandColor: '#26A5E4' },
  { key: 'tiktok', name: 'TikTok', brandColor: '#FE2C55' },
  { key: 'sms', name: 'SMS', brandColor: '#F22F46' },
  { key: 'email', name: 'Gmail', brandColor: '#EA4335' },
  { key: 'leeme', name: 'Chatlive', brandColor: '#8B5CF6' },
] as const;

function socialAppMenuLabel(channelKey: string): string | null {
  if (channelKey === 'instagram') return 'INSTAGRAM';
  if (channelKey === 'messenger') return 'FACEBOOK';
  if (channelKey === 'tiktok') return 'TIKTOK';
  return null;
}

function socialAppMenuBrandColor(channelKey: string): string | null {
  if (channelKey === 'instagram') return '#E4405F';
  if (channelKey === 'messenger') return '#0084FF';
  if (channelKey === 'tiktok') return '#FE2C55';
  return null;
}

interface ChatInterfaceProps {
  users: BotUser[];
  onUpdateUser: (user: BotUser) => void;
  /** Passed by App (SaaS shell); optional for standalone use. */
  activeIntegrationKey?: string;
  onIntegrationChange?: (key: string) => void;
  activeSlotId?: string;
  /** true = cuenta conectada, false = sin cuenta conectada, null = verificando. */
  isChannelConnected?: boolean | null;
}

function getCrmAuthHeaders(slotId?: string): HeadersInit {
  try {
    const raw = window.localStorage.getItem('crm_auth');
    const auth = raw ? JSON.parse(raw) : null;
    const token = auth?.token;
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    headers['x-slot-id'] = slotId || window.localStorage.getItem('activeSlotId') || 'slot-1';
    const companyId = auth?.company?.id || auth?.user?.company_id;
    if (companyId) headers['x-company-id'] = String(companyId);
    return headers;
  } catch {
    return { 'x-slot-id': slotId || 'slot-1' };
  }
}

const getFullMediaUrl = (url: string | undefined): string => {
  if (!url) return '';
  if (url.startsWith('blob:') || url.startsWith('http')) return url;
  if (url.startsWith('/uploads')) {
    return `${SERVER_URL}${url}`;
  }
  return url;
};

/** Temporizador de ventana 24h Meta (mismo comportamiento que apli-chats.web.app). */
function ConversationWindowTimer({
  messages,
  channel,
  compact = false,
}: {
  messages: ChatMessage[];
  channel?: string;
  compact?: boolean;
}) {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [showTime, setShowTime] = useState(false);
  const [popupPos, setPopupPos] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const ch = String(channel || '').toLowerCase();
  const applies = ch === 'whatsapp' || ch === 'messenger' || ch === 'instagram';

  useEffect(() => {
    if (!applies || !messages || messages.length === 0) {
      setRemainingMs(null);
      return;
    }
    const lastInbound = [...messages].reverse().find((m) => m.sender === 'user' && !m.isDeleted);
    if (!lastInbound) {
      setRemainingMs(null);
      return;
    }
    const endsAt = new Date(lastInbound.timestamp).getTime() + 1440 * 60 * 1000;
    const tick = () => {
      const left = endsAt - Date.now();
      setRemainingMs(left > 0 ? left : 0);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [messages, applies]);

  useEffect(() => {
    if (!showTime) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('[data-wa-window-timer]') || target.closest('[data-wa-window-timer-pop]')) {
        return;
      }
      setShowTime(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [showTime]);

  const updatePopupPosition = useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPopupPos({ top: rect.bottom + 8, left: rect.right });
  }, []);

  useEffect(() => {
    if (!showTime) {
      setPopupPos(null);
      return;
    }
    updatePopupPosition();
    window.addEventListener('resize', updatePopupPosition);
    window.addEventListener('scroll', updatePopupPosition, true);
    return () => {
      window.removeEventListener('resize', updatePopupPosition);
      window.removeEventListener('scroll', updatePopupPosition, true);
    };
  }, [showTime, updatePopupPosition]);

  if (!applies || remainingMs === null) return null;

  const hh = Math.floor(remainingMs / (1000 * 60 * 60));
  const mm = Math.floor((remainingMs / (1000 * 60)) % 60);
  const ss = Math.floor((remainingMs / 1000) % 60);
  const urgent = remainingMs < 7200 * 1000;
  const expired = remainingMs === 0;
  const label = expired
    ? 'SESIÓN VENCIDA'
    : `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  const title = expired
    ? 'Ventana de 24h vencida: Solo puedes enviar plantillas'
    : 'Tiempo restante para enviar mensajes libres (Ventana 24h Meta)';
  const toneClass = expired
    ? 'bg-red-500/20 border-red-500/40 text-red-400'
    : urgent
      ? 'bg-amber-500/20 border-amber-500/40 text-amber-400 animate-pulse'
      : 'bg-[#00ff00]/10 border-[#00ff00]/30 text-[#00ff00]';

  if (compact) {
    return (
      <div
        className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-black border transition-all shrink-0 ${
          expired
            ? 'bg-red-500/10 border-red-500/20 text-red-500/70'
            : urgent
              ? 'bg-amber-500/10 border-amber-500/20 text-amber-500 animate-pulse'
              : 'bg-[#00ff00]/10 border-[#00ff00]/30 text-[#00ff00]/70'
        }`}
        title={expired ? 'Expirado' : 'Tiempo restante'}
      >
        <span className="tabular-nums">{expired ? '!' : `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`}</span>
      </div>
    );
  }

  return (
    <div className="relative shrink-0" data-wa-window-timer>
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          setShowTime((open) => {
            const next = !open;
            if (next) {
              requestAnimationFrame(updatePopupPosition);
            }
            return next;
          });
        }}
        className={`flex items-center justify-center p-2 rounded-full border transition-all shadow-md shrink-0 backdrop-blur-sm ${toneClass}`}
        title={title}
      >
        <Clock className={`w-4 h-4 ${expired ? 'text-red-400' : 'text-[#00ff00]'}`} />
      </button>
      {showTime && popupPos && typeof document !== 'undefined' && document.body
        ? createPortal(
            <div
              data-wa-window-timer-pop
              className={`fixed z-[99999] px-2.5 py-1.5 rounded-lg text-[11px] font-black tabular-nums tracking-tighter whitespace-nowrap shadow-lg border -translate-x-full ${toneClass}`}
              style={{ top: popupPos.top, left: popupPos.left }}
            >
              {label}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

interface QuickReply {
  id: string;
  label: string;
  message: string;
}

// ✅ Control global de audio (WhatsApp-style: solo UN audio reproduce a la vez)
class AudioController {
  private currentAudio: { audio: HTMLAudioElement; setPlaying: (playing: boolean) => void } | null = null;

  playAudio(audio: HTMLAudioElement, setPlaying: (playing: boolean) => void) {
    if (this.currentAudio && this.currentAudio.audio !== audio) {
      this.currentAudio.audio.pause();
      this.currentAudio.setPlaying(false);
    }
    this.currentAudio = { audio, setPlaying };
    audio.play();
    setPlaying(true);
  }

  pauseAudio(audio: HTMLAudioElement, setPlaying: (playing: boolean) => void) {
    if (this.currentAudio && this.currentAudio.audio === audio) {
      audio.pause();
      setPlaying(false);
    }
  }

  clearCurrent(audio: HTMLAudioElement) {
    if (this.currentAudio && this.currentAudio.audio === audio) {
      this.currentAudio = null;
    }
  }
}

const audioController = new AudioController();

// ✅ Cache de duraciones de audio (estilo WhatsApp - duración se calcula una sola vez)
const audioDurationCache = new Map<string, number>();

let audioContext: AudioContext | null = null;
const getAudioContext = () => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioContext;
};

const getAudioDurationFromUrl = async (url: string): Promise<number> => {
  if (!url) return 0;
  if (audioDurationCache.has(url)) {
    const cached = audioDurationCache.get(url);
    if (cached !== undefined && cached > 0) return cached;
  }
  try {
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const audioContext = getAudioContext();
    if (audioContext.state === 'suspended') {
      audioContext.resume().catch(() => { });
    }
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    const duration = audioBuffer.duration;
    if (duration > 0) {
      audioDurationCache.set(url, duration);
    }
    return duration;
  } catch (error) {
    console.warn(`No se pudo decodificar la duración para ${url}:`, error);
    return 0;
  }
};

const AudioDurationInList: React.FC<{ src: string }> = ({ src }) => {
  const [duration, setDuration] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!src) return;
    const fullSrc = getFullMediaUrl(src);
    if (audioDurationCache.has(fullSrc)) {
      const cachedDuration = audioDurationCache.get(fullSrc);
      if (cachedDuration && cachedDuration > 0) {
        setDuration(cachedDuration);
        return;
      }
    }
    const loadDuration = async () => {
      setIsLoading(true);
      try {
        const audio = new Audio(fullSrc);
        audio.preload = 'metadata';
        const nativeDuration = await new Promise<number>((resolve) => {
          const timeout = setTimeout(() => resolve(0), 1000);
          audio.onloadedmetadata = () => {
            clearTimeout(timeout);
            resolve(audio.duration);
          };
          audio.onerror = () => {
            clearTimeout(timeout);
            resolve(0);
          };
        });
        if (nativeDuration > 0 && isFinite(nativeDuration)) {
          audioDurationCache.set(fullSrc, nativeDuration);
          setDuration(nativeDuration);
        } else {
          const decodedDuration = await getAudioDurationFromUrl(fullSrc);
          if (decodedDuration > 0) {
            setDuration(decodedDuration);
          }
        }
      } catch (error) {
        console.error('Error obteniendo duración del audio:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadDuration();
  }, [src]);

  const formatTime = (seconds: number) => {
    if (!isFinite(seconds) || isNaN(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!src) return <span className="audio-duration text-[13px] text-[#54656f]">0:00</span>;
  const cachedDuration = audioDurationCache.get(src);
  const displayDuration = cachedDuration || duration;

  return (
    <span className="audio-duration text-[13px] text-[#54656f]" dir="auto" style={{ minHeight: 0 }}>
      {displayDuration > 0 ? formatTime(displayDuration) : (isLoading ? '...' : '0:00')}
    </span>
  );
};

// Componente para archivos de audio subidos (no grabados) - Estilo WhatsApp
const AudioFilePlayer: React.FC<{ src: string, fileName?: string }> = ({ src, fileName }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fullSrc = getFullMediaUrl(src);

  useEffect(() => {
    if (audioRef.current) {
      const audio = audioRef.current;
      const updateProgress = () => {
        setCurrentTime(audio.currentTime);
        if (audio.duration > 0) {
          setProgress((audio.currentTime / audio.duration) * 100);
          if (!audioDurationCache.has(fullSrc)) {
             audioDurationCache.set(fullSrc, audio.duration);
          }
        }
      };
      
      const onEnded = () => {
        setIsPlaying(false);
        setProgress(0);
        setCurrentTime(0);
        audioController.clearCurrent(audio);
      };

      const onLoadedMetadata = () => {
        if (audio.duration > 0) {
          setDuration(audio.duration);
          audioDurationCache.set(fullSrc, audio.duration);
        }
      };

      audio.addEventListener('timeupdate', updateProgress);
      audio.addEventListener('ended', onEnded);
      audio.addEventListener('loadedmetadata', onLoadedMetadata);
      
      // Intentar cargar duración desde cache si existe
      if (audioDurationCache.has(fullSrc)) {
        setDuration(audioDurationCache.get(fullSrc) || 0);
      } else {
        getAudioDurationFromUrl(fullSrc).then(d => {
          if (d > 0) {
            setDuration(d);
            audioDurationCache.set(fullSrc, d);
          }
        });
      }

      return () => {
        audio.removeEventListener('timeupdate', updateProgress);
        audio.removeEventListener('ended', onEnded);
        audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      };
    }
  }, [fullSrc]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioController.pauseAudio(audioRef.current, setIsPlaying);
    } else {
      audioController.playAudio(audioRef.current, setIsPlaying);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!audioRef.current) return;
    const seekTime = (parseFloat(e.target.value) / 100) * duration;
    audioRef.current.currentTime = seekTime;
    setProgress(parseFloat(e.target.value));
  };

  const formatTime = (seconds: number) => {
    if (!isFinite(seconds) || isNaN(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-[#f0f2f5] rounded-xl p-3 flex items-center gap-3 min-w-[280px] border border-white/5 shadow-md">
      <audio ref={audioRef} src={fullSrc} preload="metadata" />
      
      <button 
        onClick={togglePlay}
        className="w-12 h-12 rounded-full bg-[#00a884] flex items-center justify-center text-[#111b21] hover:bg-[#06cf9c] transition-colors shadow-lg active:scale-95"
      >
        {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
      </button>

      <div className="flex-1 flex flex-col gap-1.5 min-w-0">
        <div className="flex justify-between items-center px-1">
          <span className="text-[13px] font-semibold text-[#111b21] truncate max-w-[150px]">
            {fileName || 'Archivo de audio'}
          </span>
          <span className="text-[11px] text-[#54656f] font-medium">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>
        
        <div className="relative h-1.5 w-full bg-[#1c272d] rounded-full overflow-hidden group">
          <input
            type="range"
            min="0"
            max="100"
            step="0.1"
            value={progress}
            onChange={handleSeek}
            className="absolute inset-0 w-full opacity-0 cursor-pointer z-20"
          />
          <div 
            className="absolute left-0 top-0 h-full bg-[#00a884] transition-all duration-100 ease-out z-10"
            style={{ width: `${progress}%` }}
          />
          <div className="absolute left-0 top-0 h-full w-full bg-white/10" />
        </div>
      </div>
    </div>
  );
};

// Componente AudioPlayer profesional con Onda (Waveform) - Estilo WhatsApp
const AudioPlayer: React.FC<{ src: string, sender: string }> = ({ src, sender }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [waveformData, setWaveformData] = useState<number[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const requestRef = useRef<number | null>(null);
  const fullSrc = getFullMediaUrl(src);

  // Generar waveform estático basado en el URL (determinístico)
  useEffect(() => {
    const bars = 45;
    const data = [];
    const seed = src.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const random = (s: number) => {
      const x = Math.sin(s) * 10000;
      return x - Math.floor(x);
    };

    for (let i = 0; i < bars; i++) {
      data.push(Math.floor(random(seed + i) * 60) + 10);
    }
    setWaveformData(data);
    
    // Cargar duración
    if (audioDurationCache.has(fullSrc)) {
      setDuration(audioDurationCache.get(fullSrc) || 0);
    } else {
      getAudioDurationFromUrl(fullSrc).then(d => {
        if (d > 0) {
          setDuration(d);
          audioDurationCache.set(fullSrc, d);
        }
      });
    }
  }, [src, fullSrc]);

  const animate = () => {
    if (audioRef.current && canvasRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      draw();
      requestRef.current = requestAnimationFrame(animate);
    }
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const barWidth = 2;
    const gap = 2;
    const progress = duration > 0 ? (currentTime / duration) : 0;

    ctx.clearRect(0, 0, width, height);

    waveformData.forEach((h, i) => {
      const x = i * (barWidth + gap);
      const isPast = (i / waveformData.length) <= progress;
      
      // Colores estilo WhatsApp
      if (isPast) {
        ctx.fillStyle = sender === 'user' ? '#53bdeb' : '#53bdeb'; // Azul cuando ya pasó
      } else {
        ctx.fillStyle = sender === 'user' ? '#94a2a9' : '#94a2a9'; // Gris cuando falta
      }

      // Dibujar barra centrada verticalmente
      const barHeight = (h / 100) * height;
      const y = (height - barHeight) / 2;
      
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barHeight, 2);
      ctx.fill();
    });
  };

  useEffect(() => {
    draw();
  }, [waveformData, duration, sender]);

  useEffect(() => {
    if (isPlaying) {
      requestRef.current = requestAnimationFrame(animate);
    } else if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isPlaying]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioController.pauseAudio(audioRef.current, setIsPlaying);
    } else {
      audioController.playAudio(audioRef.current, setIsPlaying);
    }
  };

  const formatTime = (seconds: number) => {
    if (!isFinite(seconds) || isNaN(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!audioRef.current || !canvasRef.current || duration <= 0) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const clickProgress = x / rect.width;
    audioRef.current.currentTime = clickProgress * duration;
    setCurrentTime(audioRef.current.currentTime);
    draw();
  };

  return (
    <div className="flex items-center gap-3 py-1 min-w-[240px]">
      <audio 
        ref={audioRef} 
        src={fullSrc} 
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
          audioController.clearCurrent(audioRef.current!);
        }}
        onLoadedMetadata={(e) => {
          const d = (e.target as HTMLAudioElement).duration;
          if (d > 0) {
            setDuration(d);
            audioDurationCache.set(fullSrc, d);
          }
        }}
      />
      
      <div className="relative">
        <button 
          onClick={togglePlay}
          className="text-[#54656f] hover:text-[#111b21] transition-colors"
        >
          {isPlaying ? <Pause className="w-7 h-7 fill-current" /> : <Play className="w-7 h-7 fill-current" />}
        </button>
      </div>

      <div className="flex-1 flex flex-col gap-1">
        <canvas 
          ref={canvasRef}
          width={180}
          height={32}
          className="cursor-pointer w-full h-8"
          onClick={handleCanvasClick}
        />
        <div className="flex justify-between items-center">
          <span className="text-[11px] text-[#54656f] font-medium">
            {formatTime(currentTime || 0)}
          </span>
        </div>
      </div>
      
      <div className="relative flex items-end ml-1">
        <div className="relative">
          <UserIcon className="w-8 h-8 text-[#54656f]" />
          <Mic className="w-3.5 h-3.5 text-[#53bdeb] absolute -bottom-1 -right-1 bg-[#f0f2f5] rounded-full" />
        </div>
      </div>
    </div>
  );
};

// ✅ Burbuja tipo "bomba de tiempo" para eventos programados pendientes
const ScheduledEventBubble: React.FC<{ event: ScheduledEvent }> = ({ event }) => {
  const [timeLeft, setTimeLeft] = useState(() => Math.max(0, event.schedule.timestamp - Date.now()));

  useEffect(() => {
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft(Math.max(0, event.schedule.timestamp - Date.now()));
    }, 1000);
    return () => clearInterval(timer);
  }, [event.schedule.timestamp, timeLeft]);

  if (timeLeft <= 0) {
    return (
      <div className="flex justify-end mb-1.5 opacity-50 relative z-10">
        <div className="bg-[#144d37] text-[#111b21] px-3.5 py-1.5 rounded-xl rounded-tr-none text-[13px] flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 animate-pulse" />
          <span>Enviando evento programado...</span>
        </div>
      </div>
    );
  }

  const seconds = Math.floor((timeLeft / 1000) % 60);
  const minutes = Math.floor((timeLeft / 1000 / 60) % 60);
  const hours = Math.floor((timeLeft / (1000 * 60 * 60)) % 24);
  const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));

  let timeString = '';
  if (days > 0) timeString += `${days}d `;
  if (hours > 0 || days > 0) timeString += `${hours}h `;
  timeString += `${minutes}m ${seconds}s`;

  return (
    <div className="flex justify-end mb-1.5 opacity-80 relative z-10">
      <div className="bg-[#144d37] text-[#111b21] px-3.5 py-2 rounded-xl rounded-tr-none max-w-[65%] shadow-lg border border-yellow-500/30 relative overflow-hidden group">
        <div className="absolute inset-0 bg-black/10"></div>

        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2 text-yellow-500 font-medium mb-1 border-b border-white/10 pb-1">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              <span className="text-[13px]">Programado en: {timeString}</span>
            </div>
            {event.retries && event.retries > 0 && (
              <span className="text-[10px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded border border-red-500/30">
                Intento {event.retries}/3
              </span>
            )}
          </div>
          {event.error && (
            <div className="text-[11px] text-red-400 bg-red-500/10 p-1.5 rounded mb-2 border border-red-500/20 italic line-clamp-2">
              Error: {event.error}
            </div>
          )}

          <div className="text-[14px] text-[#111b21] truncate mt-1">
            {event.content.texts?.length || event.content.text ? (
              <span>{event.content.texts?.[0] || event.content.text} {event.content.texts && event.content.texts.length > 1 ? `(+${event.content.texts.length - 1})` : ''}</span>
            ) : event.content.images?.length || event.content.image ? (
              <span className="flex items-center gap-1"><Camera className="w-3.5 h-3.5" /> Foto</span>
            ) : event.content.audios?.length || event.content.audio ? (
              <span className="flex items-center gap-1"><Mic className="w-3.5 h-3.5" /> Audio</span>
            ) : event.content.videos?.length || event.content.video ? (
              <span className="flex items-center gap-1"><Video className="w-3.5 h-3.5" /> Video</span>
            ) : event.content.documents?.length || event.content.document ? (
              <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> Documento</span>
            ) : 'Evento programado'}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  users,
  onUpdateUser,
  activeIntegrationKey,
  onIntegrationChange,
  activeSlotId,
  isChannelConnected,
}) => {
  const isLightTheme = useIsLightTheme();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [paymentMethodReady, setPaymentMethodReady] = useState<boolean | null>(null);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [chatSearchArmed, setChatSearchArmed] = useState(false);
  const [chatSearchPointerLock, setChatSearchPointerLock] = useState(true);
  const chatSearchInputRef = useRef<HTMLInputElement | null>(null);
  const [filter, setFilter] = useState<'Todos' | 'No leídos' | 'Favoritos' | 'Grupos'>('Todos');
  const [isTyping, setIsTyping] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showNetworkMenu, setShowNetworkMenu] = useState(false);
  const [channelFlowPaused, setChannelFlowPaused] = useState(false);
  const [channelFlowBusy, setChannelFlowBusy] = useState(false);
  const [channelKey, setChannelKey] = useState(() => {
    if (activeIntegrationKey && NETWORK_CHANNELS.some((c) => c.key === activeIntegrationKey)) {
      return activeIntegrationKey;
    }
    try {
      const saved = window.localStorage.getItem('activeIntegrationKey');
      if (saved && NETWORK_CHANNELS.some((c) => c.key === saved)) return saved;
    } catch { /* ignore */ }
    return 'whatsapp';
  });

  // Móvil: no abrir teclado al entrar / cambiar red; anti ghost-click.
  useEffect(() => {
    setChatSearchArmed(false);
    setSearchQuery('');
    setChatSearchPointerLock(true);
    const t = window.setTimeout(() => setChatSearchPointerLock(false), 1200);
    try {
      chatSearchInputRef.current?.blur();
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    } catch { /* ignore */ }
    return () => window.clearTimeout(t);
  }, [channelKey, selectedUserId]);

  useEffect(() => {
    const t = window.setTimeout(() => setChatSearchPointerLock(false), 1200);
    return () => window.clearTimeout(t);
  }, []);

  const [showNewChat, setShowNewChat] = useState(false);
  const [showCreateContactPanel, setShowCreateContactPanel] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactSurname, setNewContactSurname] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [selectedCountryCode, setSelectedCountryCode] = useState('+51');
  const [syncWithPhone, setSyncWithPhone] = useState(true);
  const [newChatSearchQuery, setNewChatSearchQuery] = useState('');
  const initialSelectionMade = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevSelectedUserRef = useRef<string | null>(null);
  const quickRepliesScrollRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef({ startX: 0, scrollLeft: 0 });

  useEffect(() => {
    const close = () => {
      setSelectedUserId(null);
      initialSelectionMade.current = true;
    };
    window.addEventListener('apli_force_close_chat', close);
    return () => window.removeEventListener('apli_force_close_chat', close);
  }, []);

  const [showBusinessPanel, setShowBusinessPanel] = useState(false);
  const [showSocialPublishPanel, setShowSocialPublishPanel] = useState(false);
  const [showProfileSettings, setShowProfileSettings] = useState(false);
  const [showOrdersPanel, setShowOrdersPanel] = useState(false);
  const [confirmUrl, setConfirmUrl] = useState<string | null>(null);
  const [showEventsPanel, setShowEventsPanel] = useState(false);
  const [forcingOrder, setForcingOrder] = useState<any>(null);
  const [botProfile, setBotProfile] = useState<{
    name: string, 
    avatar: string, 
    status: string,
    address?: string,
    email?: string,
    websites?: string[],
    vertical?: string,
    description?: string
  } | null>(null);
  const [localChannelConnected, setLocalChannelConnected] = useState<boolean | null>(null);

  const effectiveChannelConnected: boolean | null =
    isChannelConnected !== undefined ? isChannelConnected : localChannelConnected;
  const isConnected = effectiveChannelConnected === true;

  // Estados para menús y controles de UI que faltaban o estaban corruptos
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showQuickRepliesPanel, setShowQuickRepliesPanel] = useState(false);
  const [showGmailTemplatesPanel, setShowGmailTemplatesPanel] = useState(false);
  const [showGmailComposePanel, setShowGmailComposePanel] = useState(false);
  const [gmailComposePrefill, setGmailComposePrefill] = useState<
    { toEmail?: string; name?: string; userId?: string; subject?: string } | undefined
  >(undefined);
  // Oculta por defecto; solo se muestra si el usuario la abre a mano (se recuerda en localStorage).
  const [showQuickRepliesBar, setShowQuickRepliesBar] = useState(() => {
    try {
      return localStorage.getItem('apli_bot_bar_visible') === '1';
    } catch {
      return false;
    }
  });
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([
    { id: '1', label: 'Ayuda', message: '¿En qué podemos ayudarte?' },
    { id: '2', label: 'Gracias', message: 'Gracias por contactarnos.' }
  ]);
  const [searchQuickReplies, setSearchQuickReplies] = useState('');
  const [editingQuickReply, setEditingQuickReply] = useState<QuickReply | null>(null);
  const [showQuickReplyMenu, setShowQuickReplyMenu] = useState<string | null>(null);
  const [selectedQuickReply, setSelectedQuickReply] = useState<string | null>(null);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [showPopupCreator, setShowPopupCreator] = useState(false);
  const catalogCompanyId = resolveLocalCompanyId();
  const catalogPublicUrl = catalogCompanyId ? getPublicCatalogUrl(catalogCompanyId) : '';

  useEffect(() => {
    if (activeIntegrationKey && activeIntegrationKey !== channelKey) {
      if (NETWORK_CHANNELS.some((c) => c.key === activeIntegrationKey)) {
        setChannelKey(activeIntegrationKey);
      }
    }
  }, [activeIntegrationKey]);

  const activeNetwork = NETWORK_CHANNELS.find((c) => c.key === channelKey) || NETWORK_CHANNELS.find((c) => c.key === 'whatsapp')!;
  const networkLabel = channelKey === 'email' ? 'Gmail' : activeNetwork.name;
  const isEmailMode = channelKey === 'email';
  /** WhatsApp: negro en modo claro, verde en oscuro para que se lea; otras redes usan su color de marca. */
  const networkTitleColor = channelKey === 'whatsapp'
    ? (isLightTheme ? '#111b21' : '#25d366')
    : activeNetwork.brandColor;

  const openSocialPublishForChannel = (channel: string) => {
    const ch = String(channel || '').toLowerCase();
    if (ch !== 'instagram' && ch !== 'messenger' && ch !== 'tiktok') return;
    setShowHeaderMenu(false);
    // Preferir overlay: evita panel React duplicado que abre el explorador al cambiar tipo.
    const hasOverlay = typeof (window as any).ApliSocialPublish?.open === 'function';
    if (hasOverlay) {
      setShowSocialPublishPanel(false);
      try {
        (window as any).ApliSocialPublish.open(ch);
      } catch { /* ignore */ }
      return;
    }
    setShowSocialPublishPanel(true);
    try {
      window.dispatchEvent(new CustomEvent('open_social_publish', { detail: { channel: ch } }));
    } catch { /* ignore */ }
  };

  const selectNetwork = (key: string) => {
    setChannelKey(key);
    setShowNetworkMenu(false);
    setShowSocialPublishPanel(false);
    setChatSearchArmed(false);
    setSearchQuery('');
    try {
      chatSearchInputRef.current?.blur();
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    } catch { /* ignore */ }
    try {
      window.dispatchEvent(new CustomEvent('apli_channel_changed', { detail: { channel: key } }));
    } catch { /* ignore */ }
    onIntegrationChange?.(key);
    try {
      window.localStorage.setItem('activeIntegrationKey', key);
      window.localStorage.setItem('integrationSelectedKey', key);
    } catch { /* ignore */ }
    window.dispatchEvent(new CustomEvent('active_integration_channel_changed', { detail: { key } }));
    try {
      (window as any).ApliSocialPublish?.close?.();
    } catch { /* ignore */ }
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('integrationSelectedKey') !== key) {
        url.searchParams.set('integrationSelectedKey', key);
        window.history.replaceState({}, '', url.toString());
      }
    } catch { /* ignore */ }
  };

  const [showChatMenu, setShowChatMenu] = useState(false);
  const [showChatSearch, setShowChatSearch] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<'keyword' | 'date'>('keyword');
  const [showCalendarScheduler, setShowCalendarScheduler] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [showCalendar, setShowCalendar] = useState(false);
  const [showAttachmentsMenu, setShowAttachmentsMenu] = useState(false);
  const [showMsgDropdown, setShowMsgDropdown] = useState<string | null>(null);
  const [showPollCreator, setShowPollCreator] = useState(false);
  const [showEventCreator, setShowEventCreator] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ScheduledEvent | null>(null);
  const [initialEventData, setInitialEventData] = useState<{ date: string, time: string } | null>(null);
  const [scheduledEvents, setScheduledEvents] = useState<ScheduledEvent[]>(() => {
    try {
      const saved = localStorage.getItem('scheduledEvents');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const handleStorageChange = () => {
      try {
        const saved = localStorage.getItem('scheduledEvents');
        if (saved) {
          setScheduledEvents(JSON.parse(saved));
        }
      } catch (e) {
        console.error('Error parsing scheduledEvents:', e);
      }
    };

    window.addEventListener('scheduledEventsUpdated', handleStorageChange);
    window.addEventListener('storage', (e) => {
      if (e.key === 'scheduledEvents') {
        handleStorageChange();
      }
    });

    return () => {
      window.removeEventListener('scheduledEventsUpdated', handleStorageChange);
    };
  }, []);

  useEffect(() => {
    const openPopups = () => setShowPopupCreator(true);
    window.addEventListener('open_popups', openPopups);
    return () => window.removeEventListener('open_popups', openPopups);
  }, []);

  useEffect(() => {
    const openSocialPublish = (e: Event) => {
      const ch = String((e as CustomEvent).detail?.channel || channelKey).toLowerCase();
      if (ch === 'instagram' || ch === 'messenger' || ch === 'tiktok') {
        setShowSocialPublishPanel(true);
      }
    };
    window.addEventListener('open_social_publish', openSocialPublish);
    return () => window.removeEventListener('open_social_publish', openSocialPublish);
  }, [channelKey]);
  const [showDocumentPicker, setShowDocumentPicker] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [showCamera, setShowCamera] = useState(false);

  // Refs para posicionamiento de menús
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const attachmentButtonRefDesktop = useRef<HTMLButtonElement>(null);
  const attachmentButtonRefMobile = useRef<HTMLButtonElement>(null);

  // Estados para Multimedia y Visor
  const [showImageEditor, setShowImageEditor] = useState(false);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [selectedImageFiles, setSelectedImageFiles] = useState<File[]>([]);
  const [showAudioRecorder, setShowAudioRecorder] = useState(false);
  const [showContactPicker, setShowContactPicker] = useState(false);
  const [showVideoPreview, setShowVideoPreview] = useState(false);
  const [selectedVideoFiles, setSelectedVideoFiles] = useState<File[]>([]);
  const [showVideoEmojiPicker, setShowVideoEmojiPicker] = useState(false);
  const [activeEmojiCategory, setActiveEmojiCategory] = useState('category-0');
  const [emojiSearchQuery, setEmojiSearchQuery] = useState('');

  // Estados para visor de imagen a pantalla completa
  const [showFullScreenViewer, setShowFullScreenViewer] = useState(false);
  const [showGalleryMenu, setShowGalleryMenu] = useState(false);
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);
  const [imageZoom, setImageZoom] = useState(1);
  const [imagePosition, setImagePosition] = useState({ x: 0, y: 0 });
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const galleryRef = useRef<HTMLDivElement>(null);
  const galleryItemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const videoFileInputRef = useRef<HTMLInputElement>(null);
  const audioFileInputRef = useRef<HTMLInputElement>(null);

  // Estados para grabación de audio
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [waveformHeights, setWaveformHeights] = useState<number[]>([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const waveformAnimationRef = useRef<NodeJS.Timeout | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isCancelledRef = useRef<boolean>(false);

  const renderMessageStatus = (msg: ChatMessage) => {
    if (msg.sender === 'user') return null;

    if (msg.status === 'failed') {
      return (
        <AlertCircle className="w-3.5 h-3.5 text-red-500" title="Error al enviar" />
      );
    }

    if (msg.status === 'read') {
      return (
        <svg viewBox="0 0 16 11" width="16" height="11" fill="none" className="text-[#53bdeb] ml-0.5" title="Leído">
          <path d="M4.53 7L1.53 4L0.47 5.06L4.53 9.12L13.53 0.12L12.47 -0.94L4.53 7Z" fill="currentColor" transform="translate(0, 1)"/>
          <path d="M8.53 7L5.53 4L4.47 5.06L8.53 9.12L17.53 0.12L16.47 -0.94L8.53 7Z" fill="currentColor" transform="translate(-2, 1)"/>
        </svg>
      );
    }

    if (msg.status === 'delivered') {
      return (
        <svg viewBox="0 0 16 11" width="16" height="11" fill="none" className="text-[#54656f] ml-0.5" title="Entregado">
          <path d="M4.53 7L1.53 4L0.47 5.06L4.53 9.12L13.53 0.12L12.47 -0.94L3.53 9.12L12.47 -0.94L4.53 7Z" fill="currentColor" transform="translate(0, 1)"/>
          <path d="M8.53 7L5.53 4L4.47 5.06L8.53 9.12L17.53 0.12L16.47 -0.94L8.53 7Z" fill="currentColor" transform="translate(-2, 1)"/>
        </svg>
      );
    }

    if (msg.status === 'sent' || msg.isSent) {
      return (
        <svg viewBox="0 0 16 11" width="16" height="11" fill="none" className="text-[#54656f] ml-0.5" title="Enviado">
          <path d="M4.53 7L1.53 4L0.47 5.06L4.53 9.12L13.53 0.12L12.47 -0.94L4.53 7Z" fill="currentColor" transform="translate(0, 1)"/>
        </svg>
      );
    }

    return <Clock className="w-3 h-3 text-[#54656f] animate-pulse" title="Pendiente..." />;
  };

  // Cargar perfil del bot según la red activa (Instagram ≠ Messenger ≠ WhatsApp)
  useEffect(() => {
    let cancelled = false;
    setLocalChannelConnected(null);
    setBotProfile(null);
    const fetchBotProfile = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/bot/profile?channel=${encodeURIComponent(channelKey)}`, {
          headers: getCrmAuthHeaders(activeSlotId),
        });
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          if (String(data.channel || channelKey) !== channelKey) return;
          if (typeof data.connected === 'boolean') {
            setLocalChannelConnected(data.connected);
          }
          setBotProfile({
            name: data.name,
            avatar: data.avatar,
            status: data.about,
            address: data.address,
            email: data.email,
            websites: data.websites,
            vertical: data.vertical,
            description: data.description,
          });
        } else if (res.status === 404) {
          setLocalChannelConnected(false);
        }
      } catch (err) {
        console.error('Error fetching bot profile:', err);
      }
    };
    fetchBotProfile();
    return () => {
      cancelled = true;
    };
  }, [channelKey, activeSlotId]);

  // Si la cuenta no está conectada, cerrar cualquier chat o panel abierto inmediatamente.
  useEffect(() => {
    if (isConnected) return;
    setSelectedUserId(null);
    setShowNewChat(false);
    setShowHeaderMenu(false);
    setShowDetails(false);
    setShowBusinessPanel(false);
    setShowProfileSettings(false);
    setShowOrdersPanel(false);
    setShowEventsPanel(false);
    setShowQuickRepliesPanel(false);
    setShowGmailTemplatesPanel(false);
    setShowGmailComposePanel(false);
    setShowPopupCreator(false);
    setShowCalendarScheduler(false);
    setSearchQuery('');
  }, [isConnected]);

  // Estado del flujo del bot por red (Pausar Flujo = todos los chats de esta red)
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/bot/flow-pause?channel=${encodeURIComponent(channelKey)}`,
          { headers: getCrmAuthHeaders(activeSlotId) }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setChannelFlowPaused(!!data.paused);
      } catch {
        /* ignore */
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [channelKey, activeSlotId]);

  const userMessagesRef = useRef<Map<string, ChatMessage[]>>(new Map());
  const [activeMessages, setActiveMessages] = useState<ChatMessage[]>([]);
  const visibleUsers = isConnected ? users : [];
  const selectedUser = isConnected
    ? visibleUsers.find(u => String(u.id) === String(selectedUserId))
    : undefined;

  // Referencias estables para callbacks y procesamiento asíncrono
  const usersRef = useRef(users);
  const selectedUserRef = useRef(selectedUser);
  const onUpdateUserRef = useRef(onUpdateUser);

  useEffect(() => {
    usersRef.current = users;
    selectedUserRef.current = selectedUser;
    onUpdateUserRef.current = onUpdateUser;
  }, [users, selectedUser, onUpdateUser]);

  // Effect para cargar historial de mensajes
  useEffect(() => {
    if (selectedUserId) {
      const fetchHistory = async () => {
        try {
          const res = await fetch(`${API_BASE_URL}/conversations/${encodeURIComponent(selectedUserId)}/messages?channel=${encodeURIComponent(channelKey)}`, { headers: getCrmAuthHeaders(activeSlotId) });
          if (res.ok) {
            const data = await res.json();
            const serverMsgs = (data.messages || []).map((m: any) => ({
              id: String(m.id),
              sender: m.sender,
              type: m.type || 'text',
              text: m.text,
              timestamp: new Date(m.timestamp),
              mediaUrl: getFullMediaUrl(m.mediaUrl || m.media_url),
              fileName: m.fileName || m.file_name,
              interactive: typeof m.interactive === 'string' ? JSON.parse(m.interactive) : m.interactive,
              button: typeof m.button === 'string' ? JSON.parse(m.button) : m.button,
              paymentFormat: typeof m.paymentFormat === 'string' ? JSON.parse(m.paymentFormat) : m.paymentFormat,
              isSent: true,
              status: m.status || 'sent'
            }));

            setActiveMessages(prev => {
              const currentTempMsgs = prev.filter(m => String(m.id).startsWith('temp-'));
              const merged = [...serverMsgs];
              currentTempMsgs.forEach(tm => {
                const exists = merged.some(sm => 
                  String(sm.sender) === String(tm.sender) && 
                  (sm.text === tm.text || (!sm.text && !tm.text))
                );
                if (!exists) merged.push(tm);
              });
              const finalMsgs = merged.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
              userMessagesRef.current.set(String(selectedUserId), finalMsgs);
              return finalMsgs;
            });
          }
        } catch (error) {
          console.error('[CHAT] Error fetching history:', error);
        }
      };
      fetchHistory();
    } else {
      setActiveMessages([]);
    }
  }, [selectedUserId, channelKey]);

  // Método de pago (Bolsa de Cobros): sin él el bot no procede ventas
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/integrations/payment-method`, {
          headers: getCrmAuthHeaders(activeSlotId),
        });
        const j = await res.json().catch(() => ({}));
        if (!cancelled) setPaymentMethodReady(Boolean(j?.ready));
      } catch {
        if (!cancelled) setPaymentMethodReady(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeSlotId]);

  useEffect(() => {
    if (paymentMethodReady !== false || !selectedUser || selectedUser.isBotEnabled) return;
    // Con el anuncio de método de pago faltante el bot debe quedar en PLAY
    onUpdateUserRef.current({ ...selectedUser, isBotEnabled: true });
  }, [paymentMethodReady, selectedUserId, selectedUser?.isBotEnabled]);

  const markPaymentMethodReady = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/integrations/payment-method`, {
        method: 'POST',
        headers: { ...getCrmAuthHeaders(activeSlotId), 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const j = await res.json().catch(() => ({}));
      if (!j?.ready) {
        throw new Error(
          j?.message ||
            'El ERP aún no tiene un Met-pago. Genera la bolsa de cobro y vuelve a verificar.'
        );
      }
      setPaymentMethodReady(true);
      const ids = Array.isArray(j.methods)
        ? j.methods.map((m: any) => m?.id).filter(Boolean).join(', ')
        : 'Met-pago';
      window.alert(`Método(s) encontrados en el ERP: ${ids}\nEl bot ya puede proceder ventas.`);
    } catch (e: any) {
      window.alert(e?.message || 'No se encontró Met-pago en el ERP');
    }
  };

  const filteredUsersForNewChat = visibleUsers.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(newChatSearchQuery.toLowerCase()) || 
                          user.phone.includes(newChatSearchQuery);
    return matchesSearch && !user.isBroadcast;
  }).sort((a, b) => a.name.localeCompare(b.name));

  const filteredUsers = visibleUsers.filter(user => {
    const q = (searchQuery || '').toLowerCase();
    const matchesSearch =
      !q ||
      String(user.name || '').toLowerCase().includes(q) ||
      String(user.phone || '').toLowerCase().includes(q) ||
      String((user as any).email || '').toLowerCase().includes(q) ||
      (isEmailMode &&
        (user.messages || []).some((m) => {
          const sub = String((m as any)?.button?.emailSubject || (m as any)?.button?.subject || '').toLowerCase();
          const snip = String((m as any)?.button?.emailSnippet || m?.text || '').toLowerCase();
          return sub.includes(q) || snip.includes(q);
        }));
    if (filter === 'Favoritos') return matchesSearch && user.tags.includes('Priority');
    if (filter === 'No leídos') return matchesSearch && !user.isBotEnabled;
    return matchesSearch;
  }).sort((a, b) => {
    const aLastMsg = a.messages?.[a.messages.length - 1];
    const bLastMsg = b.messages?.[b.messages.length - 1];
    const aTime = aLastMsg ? new Date(aLastMsg.timestamp).getTime() : new Date(a.lastSeen).getTime();
    const bTime = bLastMsg ? new Date(bLastMsg.timestamp).getTime() : new Date(b.lastSeen).getTime();
    return bTime - aTime;
  });

  const meUser = {
    id: 'me',
    name: botProfile?.name ? `${botProfile.name} (Tú)` : 'Bot (Tú)',
    phone: '',
    avatar: botProfile?.avatar || 'https://ui-avatars.com/api/?name=Bot&background=00a884&color=fff',
    status: botProfile?.status || 'Disponible'
  };

  const groupedContacts = filteredUsersForNewChat.reduce((acc, user) => {
    const firstLetter = user.name.charAt(0).toUpperCase();
    if (!acc[firstLetter]) acc[firstLetter] = [];
    acc[firstLetter].push(user);
    return acc;
  }, {} as Record<string, BotUser[]>);

  const alphabet = Object.keys(groupedContacts).sort();

  const filteredQuickReplies = quickReplies.filter(qr => 
    qr.label.toLowerCase().includes(searchQuickReplies.toLowerCase()) ||
    qr.message.toLowerCase().includes(searchQuickReplies.toLowerCase())
  );

  const handleQuickReplyClick = (message: string) => {
    setInputText(message);
    setShowQuickRepliesPanel(false);
  };

  const handleCreateQuickReply = () => {
    setEditingQuickReply({ id: '', label: '', message: '' });
    setShowQuickRepliesPanel(false);
  };

  const handleSaveQuickReply = (qr: QuickReply) => {
    if (qr.id) {
      setQuickReplies(prev => prev.map(q => q.id === qr.id ? qr : q));
    } else {
      setQuickReplies(prev => [...prev, { ...qr, id: Date.now().toString() }]);
    }
    setEditingQuickReply(null);
  };

  const handleCloneQuickReply = (qr: QuickReply) => {
    const cloned = { ...qr, id: Date.now().toString(), label: `${qr.label} (Copia)` };
    setQuickReplies(prev => [...prev, cloned]);
    setShowQuickReplyMenu(null);
  };

  const handleDeleteQuickReply = (id: string) => {
    setQuickReplies(prev => prev.filter(q => q.id !== id));
    setShowQuickReplyMenu(null);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!quickRepliesScrollRef.current) return;
    setIsDragging(true);
    dragStateRef.current.startX = e.pageX - quickRepliesScrollRef.current.offsetLeft;
    dragStateRef.current.scrollLeft = quickRepliesScrollRef.current.scrollLeft;
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !quickRepliesScrollRef.current) return;
    const x = e.pageX - quickRepliesScrollRef.current.offsetLeft;
    const walk = (x - dragStateRef.current.startX) * 2;
    quickRepliesScrollRef.current.scrollLeft = dragStateRef.current.scrollLeft - walk;
  }, [isDragging]);

  const handleMouseUp = useCallback(() => setIsDragging(false), []);
  const handleMouseLeave = () => setIsDragging(false);

  const handleCopyMessage = (text?: string) => {
    if (text) {
      navigator.clipboard.writeText(text);
      setShowMsgDropdown(null);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!selectedUser) return;
    setActiveMessages(prev => prev.map(m => m.id === messageId ? { ...m, isDeleted: true } : m));
    const updatedUser = {
      ...selectedUser,
      messages: selectedUser.messages.map(m => m.id === messageId ? { ...m, isDeleted: true } : m)
    };
    onUpdateUser(updatedUser);
    try {
      await fetch(`${API_BASE_URL}/messages/${messageId}/delete`, { method: 'POST', headers: getCrmAuthHeaders(activeSlotId) });
    } catch (error) {
      console.error('Error al eliminar mensaje en el servidor:', error);
    }
    setShowMsgDropdown(null);
  };

  const handleForwardMessage = (msg: ChatMessage) => {
    setShowContactPicker(true);
    setShowMsgDropdown(null);
  };

  const handleClearChat = async () => {
    if (!selectedUser) return;
    if (!window.confirm('¿Deseas vaciar los mensajes de este chat?')) {
      setShowChatMenu(false);
      return;
    }
    try {
      const response = await fetch(`${API_BASE_URL}/conversations/${selectedUser.id}/messages?channel=${encodeURIComponent(channelKey)}`, { method: 'DELETE', headers: getCrmAuthHeaders(activeSlotId) });
      if (response.ok) {
        setActiveMessages([]);
        onUpdateUserRef.current({ ...selectedUser, messages: [] } as BotUser);
      }
    } catch (error) {
      console.error('Error vaciando chat:', error);
    } finally {
      setShowChatMenu(false);
    }
  };

  const handleToggleEventPause = async (eventId: string, currentIsPaused: boolean) => {
    try {
      const event = scheduledEvents.find(e => e.id === eventId);
      if (!event) return;
      const updatedSchedule = { ...event.schedule, isPaused: !currentIsPaused };
      const res = await fetch(`${API_BASE_URL}/scheduled-events/${eventId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getCrmAuthHeaders(activeSlotId) as Record<string, string> },
        body: JSON.stringify({ schedule: updatedSchedule })
      });
      if (res.ok) setScheduledEvents(prev => prev.map(e => e.id === eventId ? { ...e, schedule: updatedSchedule } : e));
    } catch (err) { console.error("Error toggling event pause:", err); }
  };

  const handleDeleteScheduledEvent = async (id: string) => {
    if (!confirm('¿Estás seguro?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/scheduled-events/${id}`, { method: 'DELETE', headers: getCrmAuthHeaders(activeSlotId) });
      if (res.ok) setScheduledEvents(prev => prev.filter(e => e.id !== id));
    } catch (err) {
      console.error("Error deleting event:", err);
    }
  };

  const handleSendMessage = async (sender: 'human' | 'user', messageType: MessageType = 'text', content?: any) => {
    if (!selectedUser) return;

    const messageText = (content?.text || (messageType === 'text' ? inputText : '')).trim();
    if (messageType === 'text' && !messageText) return;

    const currentUser = users.find(u => String(u.id) === String(selectedUser.id));
    if (!currentUser) return;

    const tempId = `temp-${Date.now()}`;
    const optimisticMsg: ChatMessage = {
      id: tempId,
      sender,
      type: messageType,
      text: messageText || (messageType === 'image' ? 'Foto' : messageType === 'video' ? 'Video' : messageType === 'audio' ? 'Mensaje de voz' : undefined),
      mediaUrl: content?.mediaUrl || (content?.file ? URL.createObjectURL(content.file) : undefined),
      mediaType: content?.mediaType,
      fileName: content?.fileName,
      contact: content?.contact,
      poll: content?.poll,
      button: content?.button,
      interactive: content?.interactive,
      paymentFormat: content?.paymentFormat,
      timestamp: new Date(),
      isDeleted: false,
      isSent: false
    };

    setActiveMessages(prev => [...prev, optimisticMsg]);

    onUpdateUserRef.current({
      ...currentUser,
      messages: [...(currentUser.messages || []), optimisticMsg],
      lastSeen: new Date(),
    } as BotUser);

    if (messageType === 'text') setInputText('');
    setShowEmojiPicker(false);
    setShowAttachmentsMenu(false);

    if (sender === 'human') {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      try {
        let response;
        if (messageType === 'text' || messageType === 'template') {
          response = await fetch(`${API_BASE_URL}/messages/send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getCrmAuthHeaders(activeSlotId) as Record<string, string> },
            body: JSON.stringify({ 
              userId: String(selectedUser.id), 
              text: messageText,
              interactive: content?.interactive,
              button: content?.button,
              template: content?.template,
              languageCode: content?.languageCode || 'es'
            }),
            signal: controller.signal
          });
        } else if (content?.file) {
          const formData = new FormData();
          formData.append('userId', String(selectedUser.id));
          formData.append('type', messageType);
          formData.append('file', content.file);
          if (messageText) formData.append('caption', messageText);
          response = await fetch(`${API_BASE_URL}/messages/send-media`, { method: 'POST', body: formData, signal: controller.signal, headers: getCrmAuthHeaders(activeSlotId) });
        }

        if (response && response.ok) {
          const data = await response.json();
          const backendMsg = data.message || data;
          const realMsg: ChatMessage = {
            ...optimisticMsg,
            id: String(backendMsg.id || tempId),
            isSent: true,
            status: 'sent'
          };
          setActiveMessages(prev => prev.map(m => (m.id === tempId ? realMsg : m)));
          const latestU = usersRef.current.find(u => String(u.id) === String(selectedUser.id));
          if (latestU) {
            onUpdateUserRef.current({
              ...latestU,
              messages: (latestU.messages || []).map(m => m.id === tempId ? realMsg : m),
              lastSeen: new Date(),
            } as BotUser);
          }
        }
      } catch (err) {
        console.error('Error sending message:', err);
      } finally {
        clearTimeout(timeoutId);
      }
    }
  };

  const mediaMessages = showFullScreenViewer && selectedUser
    ? activeMessages.filter(m => m.type === 'image' || m.type === 'video' || m.type === 'audio')
    : [];

  const getSenderName = (media: ChatMessage) => {
    if (!media || !selectedUser) return '';
    if (media.sender === 'human') return 'Yo';
    if (media.sender === 'bot') return 'Bot';
    return selectedUser.name || selectedUser.phone;
  };

  const getSenderAvatar = (media: ChatMessage) => {
    if (!media || !selectedUser) return undefined;
    if (media.sender === 'human' || media.sender === 'bot') return botProfile?.avatar;
    return selectedUser.avatar;
  };

  const handlePreviousMedia = () => {
    if (selectedMediaIndex > 0) {
      setSelectedMediaIndex(selectedMediaIndex - 1);
      setImageZoom(1);
      setImagePosition({ x: 0, y: 0 });
    }
  };

  const handleNextMedia = () => {
    if (selectedMediaIndex < mediaMessages.length - 1) {
      setSelectedMediaIndex(selectedMediaIndex + 1);
      setImageZoom(1);
      setImagePosition({ x: 0, y: 0 });
    }
  };

  const handleZoomIn = () => {
    setImageZoom(prev => Math.min(prev + 0.5, 5));
  };

  const handleZoomOut = () => {
    setImageZoom(prev => {
      const newZoom = Math.max(prev - 0.5, 1);
      if (newZoom <= 1) {
        setImagePosition({ x: 0, y: 0 });
      }
      return newZoom;
    });
  };

  const handleImageMouseDown = (e: React.MouseEvent) => {
    if (imageZoom > 1) {
      setIsDraggingImage(true);
      setDragStart({ x: e.clientX - imagePosition.x, y: e.clientY - imagePosition.y });
    }
  };

  const handleImageMouseMove = (e: React.MouseEvent) => {
    if (isDraggingImage && imageZoom > 1) {
      setImagePosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleImageMouseUp = () => {
    setIsDraggingImage(false);
  };

  const handleGalleryClick = (index: number) => {
    setSelectedMediaIndex(index);
    setImageZoom(1);
    setImagePosition({ x: 0, y: 0 });

    // Centrar la imagen seleccionada (comportamiento WhatsApp)
    const item = galleryItemRefs.current[index];
    if (item) {
      item.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest'
      });
    }
  };

  // Centrar imagen actual cuando se abre el viewer
  useEffect(() => {
    if (showFullScreenViewer && mediaMessages.length > 0 && galleryRef.current) {
      const item = galleryItemRefs.current[selectedMediaIndex];
      if (item) {
        // Pequeño delay para asegurar que el DOM esté listo
        setTimeout(() => {
          item.scrollIntoView({
            behavior: 'smooth',
            inline: 'center',
            block: 'nearest'
          });
        }, 1000);
      }
    }
  }, [showFullScreenViewer, selectedMediaIndex, mediaMessages.length]);

  // Cuando llega nueva imagen, scroll al final (derecha) - WhatsApp style
  useEffect(() => {
    if (showFullScreenViewer && galleryRef.current && mediaMessages.length > 0) {
      const previousLength = galleryItemRefs.current.filter(ref => ref !== null).length;
      const isNewImage = mediaMessages.length > previousLength;

      if (isNewImage) {
        // Esperar a que el DOM calcule tamaños antes de hacer scroll
        requestAnimationFrame(() => {
          if (galleryRef.current) {
            // Forma correcta: scrollWidth - clientWidth (nunca se rompe)
            galleryRef.current.scrollLeft = galleryRef.current.scrollWidth - galleryRef.current.clientWidth;
          }
        });
      }
    }
  }, [mediaMessages.length, showFullScreenViewer]);

  const handleCreateContact = () => {
    if (!newContactName || !newContactPhone) return;

    const fullName = `${newContactName} ${newContactSurname}`.trim();
    const cleanPhoneBody = newContactPhone.replace(/[^0-9]/g, '');
    const fullPhone = newContactPhone.startsWith('+') ? `+${cleanPhoneBody}` : `${selectedCountryCode}${cleanPhoneBody}`;

    const newUser: BotUser = {
      id: fullPhone,
      name: fullName,
      phone: fullPhone,
      email: '',
      status: 'Lead',
      kanbanStatus: 'new',
      tags: [],
      lastSeen: new Date(),
      isBotEnabled: true,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=random`,
      messages: []
    };

    onUpdateUser(newUser);
    setSelectedUserId(newUser.id);
    setShowCreateContactPanel(false);
    setShowNewChat(false);
    
    setNewContactName('');
    setNewContactSurname('');
    setNewContactPhone('');
  };

  useEffect(() => {
    const open = () => setShowGmailTemplatesPanel(true);
    window.addEventListener('open_gmail_templates', open);
    return () => window.removeEventListener('open_gmail_templates', open);
  }, []);

  useEffect(() => {
    const open = (ev: Event) => {
      const detail = (ev as CustomEvent).detail || {};
      setGmailComposePrefill(detail);
      setShowGmailComposePanel(true);
    };
    window.addEventListener('open_gmail_compose', open);
    return () => window.removeEventListener('open_gmail_compose', open);
  }, []);

  return (
    <div className={`flex flex-1 w-full min-w-0 overflow-hidden h-full relative ${isEmailMode ? 'bg-white gmail-shell' : ''}`}>
      {showGmailTemplatesPanel && isEmailMode && (
        <GmailTemplatesPanel
          slotId={activeSlotId}
          onClose={() => setShowGmailTemplatesPanel(false)}
        />
      )}
      {showGmailComposePanel && isEmailMode && (
        <GmailComposePanel
          prefill={gmailComposePrefill}
          onClose={() => {
            setShowGmailComposePanel(false);
            setGmailComposePrefill(undefined);
          }}
        />
      )}
      {/* COLUMNA 1: Lista de Chats - Hidden on mobile if a user is selected */}
      <div className={`w-full ${isEmailMode ? 'gmail-inbox-col' : 'md:w-[410px] shrink-0'} flex flex-col ${isEmailMode ? 'bg-white border-r border-[#e8eaed]' : 'bg-[#161616]/[0.69] border-r border-[#e9edef]'} transition-all duration-300 relative ${(selectedUserId && !showEventsPanel && !showNewChat && !showCreateContactPanel) ? (isEmailMode ? 'hidden' : 'hidden md:flex') : 'flex'}`}>
        
        {/* PANEL DE EVENTOS PROGRAMADOS */}
        <div className={`absolute inset-0 z-[120] bg-[#161616] flex flex-col transition-transform duration-300 ease-in-out ${showEventsPanel ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="h-[108px] shrink-0 bg-[#ffffff] flex items-end px-6 pb-5">
            <div className="flex items-center gap-8">
              <ArrowLeft 
                className="w-6 h-6 cursor-pointer text-[#54656f] hover:text-[#25d366] transition-colors" 
                onClick={() => setShowEventsPanel(false)} 
              />
              <span className="text-[19px] font-bold text-[#111b21] truncate max-w-[200px]">
                Fijados: {selectedUser?.name || 'Programados'}
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#161616] p-4 space-y-4">
            {scheduledEvents.filter(e => e.userId === selectedUserId).length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[300px] opacity-30 mt-20">
                <Folder className="w-16 h-16 mb-4" />
                <p className="text-[#111b21] text-sm text-center px-4">No hay items fijados para este usuario</p>
              </div>
            ) : (
              scheduledEvents.filter(e => e.userId === selectedUserId).map((event) => (
                <div key={event.id} className="bg-[#ffffff] rounded-xl border border-white/5 overflow-hidden hover:border-[#25d366]/20 transition-all group">
                  <div className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${event.schedule.isPaused ? 'bg-yellow-500/10 text-yellow-500' : 'bg-[#25d366]/10 text-[#25d366]'}`}>
                        {event.schedule.isPaused ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 mx-0.5" />}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[#111b21] font-semibold text-[15px]">{event.schedule.name || `Fijado ${event.id.slice(-4)}`}</span>
                        <div className="flex items-center gap-2 text-[11px] text-[#111b21]/40 mt-1">
                          <Clock className="w-3 h-3" />
                          <span>{event.schedule.date} {event.schedule.time}</span>
                          {event.schedule.repeat !== 'none' && (
                            <span className="bg-[#25d366]/10 text-[#25d366] px-1.5 py-0.5 rounded uppercase font-bold text-[9px]">
                              {event.schedule.repeatConfig?.type === 'infinite' ? 'Infinito' : `Faltan: ${event.schedule.repeatConfig?.count || 0}`}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => {
                          setEditingEvent(event);
                          setShowEventCreator(true);
                        }}
                        className="p-1.5 hover:bg-[#25d366]/10 rounded-lg transition-colors text-[#25d366]"
                        title="Editar"
                      >
                        <FileText className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => handleToggleEventPause(event.id, !!event.schedule.isPaused)}
                        className={`p-1.5 rounded-lg transition-colors ${event.schedule.isPaused ? 'text-[#25d366] hover:bg-[#25d366]/10' : 'text-yellow-500 hover:bg-yellow-500/10'}`}
                        title={event.schedule.isPaused ? "Reanudar" : "Pausar"}
                      >
                        {event.schedule.isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
                      </button>
                      <button 
                        onClick={() => handleDeleteScheduledEvent(event.id)}
                        className="p-1.5 hover:bg-red-500/10 rounded-lg transition-colors text-red-400"
                        title="Eliminar"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        
        {/* PANEL DE NUEVO CONTACTO (ESTILO WHATSAPP WEB - COLORES DEL SITIO) */}
        <div className={`absolute inset-0 z-[110] bg-[#161616] flex flex-col transition-transform duration-300 ease-in-out ${showCreateContactPanel ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="h-[108px] shrink-0 bg-[#ffffff] flex items-end px-6 pb-5">
            <div className="flex items-center gap-8">
              <ArrowLeft 
                className="w-6 h-6 cursor-pointer text-[#54656f] hover:text-[#25d366] transition-colors" 
                onClick={() => {
                  setShowCreateContactPanel(false);
                  setNewContactName('');
                  setNewContactSurname('');
                  setNewContactPhone('');
                }} 
              />
              <span className="text-[19px] font-bold text-[#111b21]">Nuevo contacto</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#161616]">
            <div className="flex flex-col items-center py-7">
              <div className="w-[200px] h-[200px] rounded-full bg-[#f5f6f6] flex items-center justify-center mb-10 relative">
                <UserIcon className="w-32 h-32 text-[#111b21]/20" />
                <div className="absolute inset-0 rounded-full border border-white/5"></div>
              </div>

              <div className="w-full px-8 space-y-12">
                <div className="relative group">
                  <UserIcon className="absolute left-0 bottom-2.5 w-5 h-5 text-[#111b21]/30" />
                  <div className="ml-12 relative">
                    <input
                      type="text"
                      placeholder="Nombre"
                      value={newContactName}
                      onChange={(e) => setNewContactName(e.target.value)}
                      className="w-full bg-transparent border-b border-[#e9edef] py-2.5 text-[#111b21] text-[17px] outline-none focus:border-[#25d366] transition-all placeholder-white/20"
                      autoFocus
                    />
                    <div className={`absolute bottom-0 left-0 h-[2px] bg-[#25d366] transition-all duration-300 ${newContactName ? 'w-full' : 'w-0'}`}></div>
                  </div>
                </div>

                <div className="relative group">
                  <div className="ml-12 relative">
                    <input
                      type="text"
                      placeholder="Apellido"
                      value={newContactSurname}
                      onChange={(e) => setNewContactSurname(e.target.value)}
                      className="w-full bg-transparent border-b border-[#e9edef] py-2.5 text-[#111b21] text-[17px] outline-none focus:border-[#25d366] transition-all placeholder-white/20"
                    />
                    <div className={`absolute bottom-0 left-0 h-[2px] bg-[#25d366] transition-all duration-300 ${newContactSurname ? 'w-full' : 'w-0'}`}></div>
                  </div>
                </div>

                <div className="flex gap-4 ml-12">
                  <div className="w-[121px] relative">
                    <label className="text-[14px] text-[#25d366] block mb-1">País</label>
                    <div className="flex items-center gap-2 border-b border-[#25d366]/50 py-2.5 cursor-pointer hover:border-[#25d366] transition-colors">
                      <span className="text-[#111b21] text-[17px]">PE +51</span>
                      <ChevronDown className="w-4 h-4 text-[#111b21]/30 ml-auto" />
                    </div>
                  </div>
                  <div className="flex-1 relative">
                    <label className={`text-[14px] block mb-1 transition-colors ${newContactPhone ? 'text-[#25d366]' : 'text-[#111b21]/30'}`}>Teléfono</label>
                    <input
                      type="text"
                      value={newContactPhone}
                      onChange={(e) => setNewContactPhone(e.target.value)}
                      className="w-full bg-transparent border-b border-[#e9edef] py-2.5 text-[#111b21] text-[17px] outline-none focus:border-[#25d366] transition-colors placeholder-white/20"
                    />
                    <div className={`absolute bottom-0 left-0 h-[2px] bg-[#25d366] transition-all duration-300 ${newContactPhone ? 'w-full' : 'w-0'}`}></div>
                  </div>
                </div>

                <div className="flex items-start justify-between pt-4 ml-12">
                  <div className="flex flex-col gap-1 pr-10">
                    <span className="text-[#111b21] text-[17px] leading-tight">Sincronizar contacto con el teléfono</span>
                    <span className="text-[#111b21]/30 text-[13px] leading-normal mt-1">Se añadirá este contacto a la libreta de contactos de tu teléfono.</span>
                  </div>
                  <div 
                    className={`shrink-0 w-8 h-3.5 rounded-full relative cursor-pointer transition-colors mt-1.5 ${syncWithPhone ? 'bg-[#25d366]/20' : 'bg-[#ffffff]'}`}
                    onClick={() => setSyncWithPhone(!syncWithPhone)}
                  >
                    <div className={`absolute top-1/2 -translate-y-1/2 w-[20px] h-[20px] rounded-full shadow-md transition-all duration-200 ${syncWithPhone ? 'right-[-2px] bg-[#25d366]' : 'left-[-4px] bg-white/20'}`}></div>
                  </div>
                </div>

                <div className="pt-12 flex justify-center">
                  <button 
                    onClick={handleCreateContact}
                    disabled={!newContactName || !newContactPhone}
                    className={`px-14 py-3 rounded-full font-bold transition-all uppercase text-[14px] tracking-widest shadow-[0_0_20px_rgba(0,255,0,0.1)] ${(!newContactName || !newContactPhone) ? 'bg-[#ffffff] text-[#111b21]/20 cursor-not-allowed' : 'bg-[#25d366] text-black hover:bg-[#25d366]/90 hover:shadow-[0_0_30px_rgba(0,255,0,0.2)] scale-105 active:scale-95'}`}
                  >
                    Guardar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PANEL DE NUEVO CHAT (OVERLAY COMPLETO DEL SIDEBAR) */}
        <div className={`absolute inset-0 z-[100] bg-[#161616] flex flex-col transition-transform duration-300 ease-in-out ${showNewChat ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="h-[60px] shrink-0 bg-[#ffffff] flex items-center px-4">
            <div className="flex items-center gap-6">
              <ArrowLeft 
                className="w-6 h-6 cursor-pointer text-[#54656f] hover:text-[#111b21]" 
                onClick={() => {
                  setShowNewChat(false);
                  setNewChatSearchQuery('');
                }} 
              />
              <span className="text-[19px] font-bold text-[#111b21]">Nuevo chat</span>
            </div>
          </div>

          <div className="p-2 space-y-2">
            <div className="bg-[#ffffff] rounded-xl flex items-center px-4 py-2 focus-within:bg-[#f5f6f6] transition-colors border border-transparent focus-within:border-[#25d366]/30">
              <Search className="w-4 h-4 text-[#111b21]/50 mr-4" />
              <input
                type="text"
                placeholder="Buscar un nombre o número"
                className="bg-transparent text-sm text-[#111b21] outline-none w-full placeholder-white/30"
                value={newChatSearchQuery}
                onChange={(e) => setNewChatSearchQuery(e.target.value)}
                autoFocus={showNewChat}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {/* Opción Nuevo Contacto */}
            {!newChatSearchQuery && (
              <div 
                className="flex items-center gap-4 px-4 py-3 cursor-pointer hover:bg-[#f5f6f6] transition-colors"
                onClick={() => setShowCreateContactPanel(true)}
              >
                <div className="w-12 h-12 rounded-full bg-[#193b21] flex items-center justify-center shrink-0">
                  <UserIcon className="w-6 h-6 text-[#25d366]" />
                </div>
                <span className="text-[#111b21] text-[16px]">Nuevo contacto</span>
              </div>
            )}

            {/* Mi usuario */}
            {!newChatSearchQuery && (
              <div 
                className="flex items-center gap-4 px-4 py-3 cursor-pointer hover:bg-[#f5f6f6] transition-colors"
                onClick={() => {
                  setShowNewChat(false);
                }}
              >
                <img src={meUser.avatar} className="w-12 h-12 rounded-full object-contain shrink-0 transition-all" />
                <div className="flex flex-col">
                  <span className="text-[#111b21] text-[16px]">{meUser.name}</span>
                  <span className="text-[#111b21]/50 text-[13px]">{meUser.status}</span>
                </div>
              </div>
            )}

            {!newChatSearchQuery && (
              <div className="px-6 py-4">
                <span className="text-[#00a884] text-[16px] font-medium uppercase tracking-wider">CONTACTOS EN WHATSAPP</span>
              </div>
            )}

            {newChatSearchQuery ? (
              // Lista simple si hay búsqueda
              filteredUsersForNewChat.length > 0 ? (
                filteredUsersForNewChat.map(user => (
                  <div
                    key={user.id}
                    onClick={() => {
                      setSelectedUserId(user.id);
                      setShowNewChat(false);
                      setNewChatSearchQuery('');
                    }}
                    className="flex items-center gap-4 px-4 py-3 cursor-pointer hover:bg-[#f5f6f6] transition-colors"
                  >
                    <img src={user.avatar} className="w-12 h-12 rounded-full object-contain shrink-0" />
                    <div className="flex flex-col border-b border-[#e9edef] flex-1 pb-3">
                      <span className="text-[#111b21] text-[16px]">{user.name}</span>
                      <span className="text-[#111b21]/50 text-[13px] truncate">¡Hola! Estoy usando WhatsApp.</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center">
                  <p className="text-[#54656f] text-sm mb-4">No se encontraron contactos</p>
                  {/^[0-9+() \-]{8,20}$/.test(newChatSearchQuery) && (
                    <button 
                      className="bg-[#25d366] text-black px-4 py-2 rounded-full text-sm font-bold hover:bg-[#25d366]/90 transition-all shadow-[0_0_15px_rgba(0,255,0,0.1)] active:scale-95"
                      onClick={() => {
                        const cleanPhoneBody = newChatSearchQuery.replace(/[^0-9]/g, '');
                        const fullPhone = newChatSearchQuery.startsWith('+') ? `+${cleanPhoneBody}` : `${selectedCountryCode}${cleanPhoneBody}`;
                        
                        const newUser: BotUser = {
                          id: fullPhone,
                          name: newChatSearchQuery,
                          phone: fullPhone,
                          email: '',
                          status: 'Lead',
                          kanbanStatus: 'new',
                          tags: [],
                          lastSeen: new Date(),
                          isBotEnabled: true,
                          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(newChatSearchQuery)}&background=random`,
                          messages: []
                        };
                        onUpdateUser(newUser);
                        setSelectedUserId(newUser.id);
                        setShowNewChat(false);
                        setNewChatSearchQuery('');
                      }}
                    >
                      Chatear con {newChatSearchQuery}
                    </button>
                  )}
                </div>
              )
            ) : (
              // Lista agrupada alfabéticamente si no hay búsqueda
              alphabet.map(letter => (
                <div key={letter}>
                  <div className="px-6 py-4 shrink-0 h-[50px] flex items-center bg-[#161616] sticky top-0 z-10">
                    <span className="text-[#111b21]/50 text-[14px] font-medium">{letter}</span>
                  </div>
                  {groupedContacts[letter].map(user => (
                    <div
                      key={user.id}
                      onClick={() => {
                        setSelectedUserId(user.id);
                        setShowNewChat(false);
                        setNewChatSearchQuery('');
                      }}
                      className="flex items-center gap-4 px-4 py-3 cursor-pointer hover:bg-[#f5f6f6] transition-colors"
                    >
                      <img src={user.avatar} className="w-12 h-12 rounded-full object-contain shrink-0" />
                      <div className="flex flex-col border-b border-[#e9edef] flex-1 pb-3">
                        <span className="text-[#111b21] text-[16px]">{user.name}</span>
                        <span className="text-[#111b21]/50 text-[13px] truncate">¡Hola! Estoy usando WhatsApp.</span>
                      </div>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
        </div>
        
        {/* PANEL DE HERRAMIENTAS PARA LA EMPRESA (DISEÑO INTEGRADO AL CRM) */}
        <div className={`absolute inset-0 z-[105] bg-[#161616] flex flex-col transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)] ${showBusinessPanel ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0'}`}>
          {/* Cabecera del Panel (Estética CRM) */}
          <div className="h-[60px] md:h-[108px] shrink-0 bg-[#ffffff] flex items-center md:items-end px-4 md:px-5 md:pb-5 border-b border-white/5">
            <div className="flex items-center gap-6 md:gap-8 w-full">
              <button 
                className="p-1 hover:bg-black/5 rounded-full transition-colors"
                onClick={() => setShowBusinessPanel(false)}
              >
                <ArrowLeft className="w-6 h-6 text-[#54656f]" />
              </button>
              <h2 className="text-[17px] md:text-[19px] font-bold text-[#111b21]">Herramientas para la empresa</h2>
            </div>
          </div>

          {/* Contenido del Panel */}
          <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#161616]">
            {/* SECCIÓN 1: HERRAMIENTAS PARA LA EMPRESA */}
            <div className="py-2">
              <div className="px-6 py-4">
                <h3 className="text-[#25d366] text-[12px] md:text-[14px] font-black uppercase tracking-[0.15em] opacity-80">Herramientas para la empresa</h3>
              </div>
              
              <div className="space-y-0.5">
                {[
                  { icon: Building, title: "Perfil de empresa", desc: "Edita la dirección, los horarios y el sitio web.", action: () => { setShowProfileSettings(true); setShowOrdersPanel(false); } },
                  { icon: Grid3x3, title: "Catálogo", desc: "Muestra productos y servicios.", action: () => { try { window.dispatchEvent(new CustomEvent('open_catalog')); } catch { /* ignore */ } setShowBusinessPanel(false); } },
                  { icon: AppWindow, title: "Popups", desc: "Galería de popups para tu catálogo o web.", action: () => { setShowPopupCreator(true); setShowBusinessPanel(false); } },
                  { icon: List, title: "Pedidos", desc: "Administra pedidos y pagos.", action: () => { setShowOrdersPanel(true); setShowProfileSettings(false); } }
                ].map((item, idx) => (
                  <button 
                    key={idx}
                    onClick={item.action}
                    className={`w-full flex items-center gap-5 px-6 py-4 transition-colors group ${idx === 0 && showProfileSettings ? 'bg-[#f5f6f6]' : 'hover:bg-[#f5f6f6]'}`}
                  >
                    <div className="w-6 h-6 flex items-center justify-center">
                      <item.icon className={`w-5 h-5 transition-colors ${idx === 0 && showProfileSettings ? 'text-[#25d366]' : 'text-[#111b21]/40 group-hover:text-[#25d366]'}`} />
                    </div>
                    <div className="flex flex-col items-start text-left flex-1 min-w-0">
                      <span className={`text-[15px] md:text-[16px] font-medium transition-colors ${idx === 0 && showProfileSettings ? 'text-[#25d366]' : 'text-[#111b21]'}`}>{item.title}</span>
                      <span className="text-[#111b21]/40 text-[12px] md:text-[13px] truncate w-full group-hover:text-[#54656f]">{item.desc}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[1px] bg-black/5 ml-20" />

            {/* SECCIÓN 2: LLEGA A MÁS CLIENTES */}
            <div className="py-2">
              <div className="px-6 py-4">
                <h3 className="text-[#25d366] text-[12px] md:text-[14px] font-black uppercase tracking-[0.15em] opacity-80">Llega a más clientes</h3>
              </div>
              
              <button className="w-full flex items-center gap-5 px-6 py-4 hover:bg-[#f5f6f6] transition-colors group">
                <div className="w-6 h-6 flex items-center justify-center">
                  <Megaphone className="w-5 h-5 text-[#111b21]/40 group-hover:text-[#25d366] transition-colors" />
                </div>
                <div className="flex flex-col items-start text-left flex-1 min-w-0">
                  <span className="text-[#111b21] text-[15px] md:text-[16px] font-medium">Anuncios</span>
                  <span className="text-[#111b21]/40 text-[12px] md:text-[13px] truncate w-full group-hover:text-[#54656f]">Crea anuncios que dirigen a WhatsApp.</span>
                </div>
              </button>
            </div>

            <div className="h-[1px] bg-black/5 ml-20" />

            {/* SECCIÓN 3: MENSAJERÍA */}
            <div className="py-2">
              <div className="px-6 py-4">
                <h3 className="text-[#25d366] text-[12px] md:text-[14px] font-black uppercase tracking-[0.15em] opacity-80">Mensajería</h3>
              </div>
              
              {[
                { icon: Zap, title: "Respuestas rápidas", desc: "Reutiliza mensajes frecuentes." },
                { icon: MessageSquare, title: "Mensaje de bienvenida", desc: "Saluda a tus clientes cuando te escriban por primera vez." },
                { icon: Clock, title: "Mensaje de ausencia", desc: "Responde automáticamente cuando no estés disponible." }
              ].map((item, idx) => (
                <button 
                  key={idx}
                  className="w-full flex items-center gap-5 px-6 py-4 hover:bg-[#f5f6f6] transition-colors group"
                >
                  <div className="w-6 h-6 flex items-center justify-center">
                    <item.icon className="w-5 h-5 text-[#111b21]/40 group-hover:text-[#25d366] transition-colors" />
                  </div>
                  <div className="flex flex-col items-start text-left flex-1 min-w-0">
                    <span className="text-[#111b21] text-[15px] md:text-[16px] font-medium">{item.title}</span>
                    <span className="text-[#111b21]/40 text-[12px] md:text-[13px] truncate w-full group-hover:text-[#54656f]">{item.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>



        <div className="chat-selector-bar h-[60px] px-4 flex items-center justify-between bg-[#ffffff] relative">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Cambiar red"
              onClick={() => setShowNetworkMenu((v) => !v)}
              className="flex items-center gap-1 min-w-0 rounded-md px-0.5 py-0.5 hover:bg-[#f5f6f6] transition-colors"
              aria-label="Cambiar red"
            >
              <h2
                className="text-[20px] font-bold tracking-tight truncate leading-none"
                style={{ color: networkTitleColor }}
              >
                {networkLabel}
              </h2>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${showNetworkMenu ? 'rotate-180' : ''}`}
                style={{ color: networkTitleColor }}
              />
            </button>
            <span className="text-[12px] text-[#8696a0] font-medium shrink-0 ml-0.5">Api</span>
          </div>
          {isConnected && (
          <div className="flex gap-4 text-[#111b21] relative">
            <Plus 
              className="w-5 h-5 cursor-pointer hover:text-[#25d366] transition-colors" 
              onClick={() => setShowNewChat(true)}
              title="Nuevo chat"
            />
            <div className="relative">
              <button
                onClick={() => setShowHeaderMenu(!showHeaderMenu)}
                className="p-1 hover:bg-[#f5f6f6] rounded-full transition-colors"
              >
                <MoreVertical className="w-5 h-5 cursor-pointer hover:text-[#25d366]" />
              </button>
              {showHeaderMenu && (
                <>
                  <div
                    className="fixed inset-0 z-[45]"
                    onClick={() => setShowHeaderMenu(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 bg-[#ffffff] border border-[#e9edef] rounded-lg shadow-2xl z-[50] min-w-[240px] overflow-hidden">
                    {socialAppMenuLabel(channelKey) && (
                      <button
                        type="button"
                        onClick={() => openSocialPublishForChannel(channelKey)}
                        style={{ backgroundColor: socialAppMenuBrandColor(channelKey) || undefined }}
                        className="w-full px-4 py-2.5 text-left text-[11px] font-black uppercase tracking-[0.12em] text-white border-b border-black/10 hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        {socialAppMenuLabel(channelKey)}
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setShowBusinessPanel(true);
                        setShowHeaderMenu(false);
                      }}
                      className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                    >
                      <Building className="w-5 h-5 text-[#54656f]" />
                      {channelKey === 'email' ? 'Herramientas Gmail' : 'Herramientas para la empresa'}
                    </button>
                    {channelKey === 'email' ? (
                      <>
                        <button
                          onClick={() => {
                            setShowGmailTemplatesPanel(true);
                            setShowHeaderMenu(false);
                          }}
                          className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                        >
                          <Zap className="w-5 h-5 text-[#54656f]" />
                          Plantillas de mensajes
                        </button>
                        <button
                          onClick={() => {
                            setShowHeaderMenu(false);
                            try {
                              window.dispatchEvent(new CustomEvent('open_campaign'));
                            } catch {
                              /* ignore */
                            }
                          }}
                          className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                        >
                          <BellRing className="w-5 h-5 text-[#54656f]" />
                          Recordatorios
                        </button>
                        <button
                          onClick={() => setShowHeaderMenu(false)}
                          className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                        >
                          <Tag className="w-5 h-5 text-[#54656f]" />
                          Gestionar Etiquetas
                        </button>
                      </>
                    ) : (
                      <>
                    <button
                      onClick={() => {
                        setShowHeaderMenu(false);
                        try {
                          window.dispatchEvent(new CustomEvent('open_catalog'));
                        } catch {
                          /* ignore */
                        }
                      }}
                      className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                    >
                      <Grid3x3 className="w-5 h-5 text-[#54656f]" />
                      Catálogo
                    </button>
                    <button
                      onClick={() => {
                        setShowPopupCreator(true);
                        setShowHeaderMenu(false);
                      }}
                      className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                    >
                      <AppWindow className="w-5 h-5 text-[#54656f]" />
                      Popups
                    </button>
                    <button
                      onClick={() => setShowHeaderMenu(false)}
                      className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                    >
                      <BellRing className="w-5 h-5 text-[#54656f]" />
                      Push
                    </button>
                    <button
                      onClick={() => setShowHeaderMenu(false)}
                      className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                    >
                      <List className="w-5 h-5 text-[#54656f]" />
                      Pedidos
                    </button>
                    <button
                      onClick={() => {
                        setShowQuickRepliesPanel(true);
                        setShowHeaderMenu(false);
                      }}
                      className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                    >
                      <Zap className="w-5 h-5 text-[#54656f]" />
                      Respuestas rápidas
                    </button>
                    <button
                      onClick={() => setShowHeaderMenu(false)}
                      className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                    >
                      <Star className="w-5 h-5 text-[#54656f]" />
                      Mensajes destacados
                    </button>
                    <button
                      onClick={() => setShowHeaderMenu(false)}
                      className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                    >
                      <Tag className="w-5 h-5 text-[#54656f]" />
                      Gestionar Etiquetas
                    </button>
                    <button
                      onClick={async () => {
                        setShowHeaderMenu(false);
                        const nextPaused = !channelFlowPaused;
                        const label = NETWORK_CHANNELS.find((c) => c.key === channelKey)?.name || channelKey;
                        const ok = window.confirm(
                          nextPaused
                            ? `¿Pausar el flujo del bot en TODOS los chats de ${label}?\nNo se enviarán interacciones al ERP/PIX en esta red.`
                            : `¿Reanudar el flujo del bot en TODOS los chats de ${label}?`
                        );
                        if (!ok) return;
                        try {
                          setChannelFlowBusy(true);
                          const res = await fetch(`${API_BASE_URL}/bot/flow-pause`, {
                            method: 'POST',
                            headers: {
                              ...getCrmAuthHeaders(activeSlotId),
                              'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({ channel: channelKey, paused: nextPaused }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (!res.ok) {
                            window.alert(data.error || 'No se pudo actualizar el flujo');
                            return;
                          }
                          setChannelFlowPaused(!!data.paused);
                          window.alert(
                            data.paused
                              ? `Flujo pausado en ${label} (${data.usersUpdated || 0} chats).`
                              : `Flujo reanudado en ${label} (${data.usersUpdated || 0} chats).`
                          );
                          try {
                            window.dispatchEvent(new CustomEvent('apli_refresh_conversations'));
                          } catch { /* ignore */ }
                        } catch (e) {
                          console.error(e);
                          window.alert('Error al pausar/reanudar el flujo');
                        } finally {
                          setChannelFlowBusy(false);
                        }
                      }}
                      disabled={channelFlowBusy}
                      className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors disabled:opacity-50"
                    >
                      {channelFlowPaused ? (
                        <Play className="w-5 h-5 text-[#25d366]" />
                      ) : (
                        <Pause className="w-5 h-5 text-[#54656f]" />
                      )}
                      {channelFlowPaused ? 'Reanudar Flujo' : 'Pausar Flujo'}
                    </button>
                      </>
                    )}
                    <div className="border-t border-[#e9edef]">
                      <button
                        onClick={() => setShowHeaderMenu(false)}
                        className="w-full px-4 py-3 text-left text-red-400 hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                      >
                        <LogOut className="w-5 h-5 text-red-400" />
                        Cerrar sesión
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
          )}
        </div>

        {isConnected ? (
        <>
        <div className="p-2 space-y-2">
          <div
            className="bg-[#ffffff] rounded-xl flex items-center px-4 py-2.5 focus-within:bg-[#f5f6f6] transition-colors border border-transparent focus-within:border-[#25d366]/30 relative"
            style={chatSearchPointerLock ? { pointerEvents: 'none' } : undefined}
          >
            <Search className="w-4 h-4 text-[#54656f] mr-4" />
            {!chatSearchArmed ? (
              <button
                type="button"
                className="bg-transparent text-sm text-left outline-none w-full text-[#8696a0] cursor-text"
                onClick={(e) => {
                  if (chatSearchPointerLock) return;
                  e.preventDefault();
                  setChatSearchArmed(true);
                }}
              >
                {isEmailMode ? 'Buscar correo o remitente' : 'Busca un chat o inicia uno nuevo'}
              </button>
            ) : (
              <input
                ref={chatSearchInputRef}
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder={isEmailMode ? 'Buscar correo o remitente' : 'Busca un chat o inicia uno nuevo'}
                className="bg-transparent text-sm text-[#111b21] outline-none w-full placeholder-[#8696a0]"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onTouchStart={() => {
                  try { (window as any).__apliArmKb?.(); } catch { /* ignore */ }
                }}
                onMouseDown={() => {
                  try { (window as any).__apliArmKb?.(); } catch { /* ignore */ }
                }}
                onBlur={() => {
                  if (!searchQuery) {
                    setChatSearchArmed(false);
                    try { (window as any).__apliDisarmKb?.(); } catch { /* ignore */ }
                  }
                }}
              />
            )}
          </div>
          {searchQuery && /^[0-9+() \-]{8,20}$/.test(searchQuery) && !filteredUsers.some(u => u.phone === searchQuery) && (
            <div 
              onClick={() => {
                const cleanPhoneBody = searchQuery.replace(/[^0-9]/g, '');
                const fullPhone = searchQuery.startsWith('+') ? `+${cleanPhoneBody}` : `${selectedCountryCode}${cleanPhoneBody}`;
                
                const newUser: BotUser = {
                  id: fullPhone,
                  name: searchQuery,
                  phone: fullPhone,
                  email: '',
                  status: 'Lead',
                  kanbanStatus: 'new',
                  tags: [],
                  lastSeen: new Date(),
                  isBotEnabled: true,
                  avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(searchQuery)}&background=random`,
                  messages: []
                };
                onUpdateUser(newUser);
                setSelectedUserId(newUser.id);
                setSearchQuery('');
              }}
              className="mx-2 mb-2 p-3 bg-[#193b21] hover:bg-[#1f4a2a] rounded-xl flex items-center gap-4 cursor-pointer transition-all border border-[#25d366]/20 group"
            >
              <div className="w-10 h-10 rounded-full bg-[#25d366]/10 flex items-center justify-center shrink-0 group-hover:bg-[#25d366]/20">
                <Plus className="w-5 h-5 text-[#25d366]" />
              </div>
              <div className="flex flex-col">
                <span className="text-[#111b21] text-sm font-semibold">Chatear con {searchQuery}</span>
                <span className="text-[#25d366]/60 text-[11px]">Inicia una nueva conversación</span>
              </div>
            </div>
          )}
          <div className="flex gap-2 px-1 overflow-x-auto no-scrollbar pb-1">
            {['Todos', 'No leídos', 'Favoritos'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f as any)}
                className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition-all whitespace-nowrap ${filter === f ? 'bg-[#193b21] text-[#111b21]' : 'bg-[#ffffff] text-[#54656f] hover:bg-[#f5f6f6]'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar relative">
          {filteredUsers.map(user => {
            const lastMessage = user.messages[user.messages.length - 1];
            // Eliminamos la lógica de isFuture (Borrador) automática por errores de zona horaria
            // y porque interfiere con la visualización normal.
            const isFuture = false;

            return (
              <div
                key={user.id}
                onClick={() => setSelectedUserId(user.id)}
                className={`flex items-center gap-4 px-4 py-3.5 cursor-pointer transition-colors border-b border-[#e9edef] ${selectedUserId === user.id ? 'bg-[#f5f6f6]' : 'hover:bg-[#ffffff]'}`}
              >
                {user.isBroadcast ? (
                  <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shrink-0 border border-[#e9edef]">
                    <div className="relative">
                      {/* Icono de difusión estilo WhatsApp (Megaphone/Speaker) */}
                      <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#3d3d3d]">
                        <path d="M11 5L6 9H2V15H6L11 19V5Z"></path>
                        <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
                        <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                      </svg>
                    </div>
                  </div>
                ) : (
                  <img src={user.avatar} className="w-12 h-12 rounded-full object-contain" />
                )}
                <div className="flex-1 overflow-hidden">
                  <div className="flex justify-between items-center mb-0.5">
                    <div className="flex items-center gap-1.5 overflow-hidden">
                      {user.isBroadcast && <Megaphone className="w-3.5 h-3.5 text-[#00a884] shrink-0" />}
                      <span className="text-[#111b21] font-semibold truncate text-[15px]">{user.name}</span>
                    </div>
                    <span className="text-[11px] text-[#54656f] font-medium whitespace-nowrap">
                      {new Date(lastMessage?.timestamp || user.lastSeen).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima' })}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="text-[13px] text-[#54656f] opacity-90 truncate w-full flex items-center gap-1 overflow-hidden">
                      {isFuture ? (
                        <div className="flex items-center gap-1 overflow-hidden">
                          <span className="text-[#00a884] font-medium shrink-0">Borrador:</span>
                          <span className="truncate">{lastMessage.text || (lastMessage.button ? `[Botón: ${lastMessage.button.text}]` : 'Mensaje multimedia')}</span>
                        </div>
                      ) : (
                        <>
                          {/* ✅ Iconos de estado para mensajes enviados por humanos */}
                          {lastMessage?.sender === 'human' && (
                            <span aria-hidden="true" data-icon="status-dblcheck" className={`shrink-0 ${lastMessage.isSent ? 'text-sky-400' : 'text-[#54656f]'}`}>
                              <svg viewBox="0 0 18 18" height="18" width="18" preserveAspectRatio="xMidYMid meet" version="1.1" x="0px" y="0px" enableBackground="new 0 0 18 18">
                                <title>status-dblcheck</title>
                                <path fill="currentColor" d="M17.394,5.035l-0.57-0.444c-0.188-0.147-0.462-0.113-0.609,0.076l-6.39,8.198 c-0.147,0.188-0.406,0.206-0.577,0.039l-0.427-0.388c-0.171-0.167-0.431-0.15-0.578,0.038L7.792,13.13 c-0.147,0.188-0.128,0.478,0.043,0.645l1.575,1.51c0.171,0.167,0.430,0.149,0.577-0.039l7.483-9.602 C17.616,5.456,17.582,5.182,17.394,5.035z M12.502,5.035l-0.57-0.444c-0.188-0.147-0.462-0.113-0.609,0.076l-6.39,8.198 c-0.147,0.188-0.406,0.206-0.577,0.039l-2.614-2.556c-0.171-0.167-0.447-0.164-0.614,0.007l-0.505,0.516 c-0.167,0.171-0.164,0.447,0.007,0.614l3.887,3.8c0.171,0.167,0.430,0.149,0.577-0.039l7.483-9.602 C12.724,5.456,12.69,5.182,12.502,5.035z"></path>
                              </svg>
                            </span>
                          )}

                          {/* ✅ Previsualización según tipo de mensaje */}
                          {lastMessage?.type === 'audio' ? (
                            <div className="flex items-center gap-1 overflow-hidden">
                              <span aria-hidden="true" className="shrink-0">
                                <svg viewBox="0 0 24 24" height="18" width="18" fill="none">
                                  <title>ic-keyboard-voice-filled</title>
                                  <path d="M12 14C11.1667 14 10.4583 13.7083 9.875 13.125C9.29166 12.5417 9 11.8333 9 11V5C9 4.16667 9.29166 3.45833 9.875 2.875C10.4583 2.29167 11.1667 2 12 2C12.8333 2 13.5417 2.29167 14.125 2.875C14.7083 3.45833 15 4.16667 15 5V11C15 11.8333 14.7083 12.5417 14.125 13.125C13.5417 13.7083 12.8333 14 12 14ZM12 21C11.7167 21 11.4792 20.9042 11.2875 20.7125C11.0958 20.5208 11 20.2833 11 20V17.9C9.45 17.7 8.13333 17.0583 7.05 15.975C5.96666 14.8917 5.30833 13.5917 5.075 12.075C5.025 11.7917 5.1 11.5417 5.3 11.325C5.5 11.1083 5.76666 11 6.1 11C6.33333 11 6.54166 11.0875 6.725 11.2625C6.90833 11.4375 7.025 11.65 7.075 11.9C7.29166 13.0667 7.85833 14.0417 8.775 14.825C9.69166 15.6083 10.7667 16 12 16C13.2333 16 14.3083 15.6083 15.225 14.825C16.1417 14.0417 16.7083 13.0667 16.925 11.9C16.975 11.65 17.0958 11.4375 17.2875 11.2625C17.4792 11.0875 17.6917 11 17.925 11C18.2417 11 18.5 11.1083 18.7 11.325C18.9 11.5417 18.975 11.7917 18.925 12.075C18.6917 13.5917 18.0333 14.8917 16.95 15.975C15.8667 17.0583 14.55 17.7 13 17.9V20C13 20.2833 12.9042 20.5208 12.7125 20.7125C12.5208 20.9042 12.2833 21 12 21Z" fill="currentColor"></path>
                                </svg>
                              </span>
                              <AudioDurationInList src={lastMessage.mediaUrl || ''} />
                            </div>
                          ) : lastMessage?.type === 'image' ? (
                            <div className="flex items-center gap-1 overflow-hidden">
                              <span aria-hidden="true" data-icon="image-refreshed" className="shrink-0">
                                <svg viewBox="0 0 24 24" height="18" width="18" fill="none">
                                  <title>image-refreshed</title>
                                  <path d="M5 21C4.45 21 3.97917 20.8042 3.5875 20.4125C3.19583 20.0208 3 19.55 3 19V5C3 4.45 3.19583 3.97917 3.5875 3.5875C3.97917 3.19583 4.45 3 5 3H19C19.55 3 20.0208 3.19583 20.4125 3.5875C20.8042 3.97917 21 4.45 21 5V19C21 19.55 20.8042 20.0208 20.4125 20.4125C20.0208 20.8042 19.55 21 19 21H5ZM5 19H19V5H5V19ZM7 17H17C17.2 17 17.35 16.9083 17.45 16.725C17.55 16.5417 17.5333 16.3667 17.4 16.2L14.65 12.525C14.55 12.3917 14.4167 12.325 14.25 12.325C14.0833 12.325 13.95 12.3917 13.85 12.525L11.25 16L9.4 13.525C9.3 13.3917 9.16667 13.325 9 13.325C8.83333 13.325 8.7 13.3917 8.6 13.525L6.6 16.2C6.46667 16.3667 6.45 16.5417 6.55 16.725C6.65 16.9083 6.8 17 7 17Z" fill="currentColor"></path>
                                </svg>
                              </span>
                              <span className="truncate message">{lastMessage.text || 'Foto'}</span>
                            </div>
                          ) : lastMessage?.type === 'video' ? (
                            <div className="flex items-center gap-1 overflow-hidden">
                              <span aria-hidden="true" data-icon="video-call-refreshed" className="shrink-0">
                                <svg viewBox="0 0 24 24" height="18" width="18" fill="currentColor">
                                  <title>video-call-refreshed</title>
                                  <path d="M4 20C3.45 20 2.97917 19.8042 2.5875 19.4125C2.19583 19.0208 2 18.55 2 18V6C2 5.45 2.19583 4.97917 2.5875 4.5875C2.97917 4.19583 3.45 4 4 4H16C16.55 4 17.0208 4.19583 17.4125 4.5875C17.8042 4.97917 18 5.45 18 6V10.5L21.15 7.35C21.3167 7.18333 21.5 7.14167 21.7 7.225C21.9 7.30833 22 7.46667 22 7.7V16.3C22 16.5333 21.9 16.6917 21.7 16.775C21.5 16.8583 21.3167 16.8167 21.15 16.65L18 13.5V18C18 18.55 17.8042 19.0208 17.4125 19.4125C17.0208 19.8042 16.55 20 16 20H4ZM4 18H16V6H4V18Z" fill="currentColor"></path>
                                </svg>
                              </span>
                              <span className="truncate message">{lastMessage.text || 'Video'}</span>
                            </div>
                          ) : lastMessage?.text ? (
                            <span
                              className="truncate message"
                              ref={(el) => {
                                if (el && lastMessage?.text) {
                                  twemoji.parse(el, {
                                    folder: 'svg',
                                    ext: '.svg',
                                    className: 'emoji',
                                    size: 'svg'
                                  });
                                }
                              }}
                            >
                              {lastMessage.text}
                            </span>
                          ) : !lastMessage ? (
                            <span className="truncate message italic opacity-50">No hay mensajes</span>
                          ) : (
                            <span className="truncate message italic opacity-50">Archivo multimedia</span>
                          )}
                        </>
                      )}
                    </div>
                    {!user.isBotEnabled && !user.isBroadcast && <span className="bg-[#25d366] w-2 h-2 rounded-full shrink-0 ml-2"></span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        </>
        ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center md:justify-start">
          <div className="md:hidden flex flex-col items-center">
            <img
              src="/apli_chat.png?v=1789604000001"
              alt="Apli Chat Logo"
              className="w-28 h-28 object-contain mb-5 drop-shadow-sm"
            />
            <p className="text-[#54656f] text-sm max-w-[260px] leading-relaxed mb-5">
              {effectiveChannelConnected === null
                ? `Verificando conexión de ${networkLabel}...`
                : `Sin cuenta conectada. Inicia sesión en ${networkLabel} para ver usuarios y chats.`}
            </p>
            {effectiveChannelConnected === false && (
              <button
                type="button"
                className="px-6 py-2.5 rounded-full font-bold text-xs text-white uppercase tracking-wide shadow-md hover:scale-[1.02] active:scale-[0.98] transition-transform"
                style={{ backgroundColor: activeNetwork.brandColor }}
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent('open_integrations_settings', {
                      detail: { selectedKey: channelKey },
                    })
                  );
                }}
              >
                Conectar {networkLabel}
              </button>
            )}
          </div>
        </div>
        )}
      </div>

      {/* COLUMNA 2: Ventana de Chat - Full width on mobile if selected */}
      <div className={`flex-1 flex flex-col relative gmail-reading-pane ${selectedUserId ? 'gmail-has-thread' : ''} ${isEmailMode ? 'bg-white' : 'bg-[#161616]/[0.69]'} z-10 transition-all duration-300 ${selectedUserId ? 'flex' : isEmailMode ? 'hidden' : 'hidden md:flex'}`}>
        {selectedUser?.isBroadcast ? (
          <CampaignCreator
            users={users}
            onAddBroadcast={onUpdateUser}
            editingBroadcastId={selectedUserId}
          />
        ) : (
          <>
            <div className="wa-bg"></div>

            {/* Panel de Mensajes Rápidos - dentro de la columna del chat */}
            {showQuickRepliesPanel && selectedUser && (
              <>
                {/* Overlay oscuro */}
                <div
                  className="absolute inset-0 bg-[#161616]/[0.69]/60 z-[60]"
                  onClick={() => setShowQuickRepliesPanel(false)}
                />
                {/* Panel lateral */}
                <div className="absolute right-0 top-0 h-full w-1/2 bg-[#000000e0] border-l border-[#e9edef] z-[61] flex flex-col shadow-2xl">
                  {/* Header */}
                  <div className="h-[60px] px-4 flex items-center justify-between bg-[#ffffff] border-b border-[#e9edef]">
                    <h3 className="text-[#111b21] font-semibold">Mensajes Rápidos</h3>
                    <button
                      onClick={() => setShowQuickRepliesPanel(false)}
                      className="text-[#54656f] hover:text-[#111b21] p-2"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Buscador */}
                  <div className="p-4 border-b border-[#e9edef]">
                    <div className="bg-[#ffffff] rounded-xl flex items-center px-4 py-2.5">
                      <Search className="w-4 h-4 text-[#54656f] mr-3" />
                      <input
                        type="text"
                        placeholder="Buscar mensajes rápidos..."
                        className="bg-transparent text-sm text-[#111b21] outline-none w-full placeholder-white/50"
                        value={searchQuickReplies}
                        onChange={(e) => setSearchQuickReplies(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Lista de mensajes rápidos */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                    {filteredQuickReplies.map(qr => (
                      <div key={qr.id} className="space-y-2">
                        <div className="flex items-center gap-2 group">
                          <button
                            onClick={() => setSelectedQuickReply(selectedQuickReply === qr.id ? null : qr.id)}
                            className="flex-1 bg-[#ffffff] hover:bg-[#f5f6f6] text-[#111b21] px-4 py-2 rounded-full border border-[#e9edef] text-left transition-all inline-flex items-center justify-between"
                          >
                            <span className="font-semibold text-sm">{qr.label}</span>
                          </button>
                          <div className="relative">
                            <button
                              onClick={() => setShowQuickReplyMenu(showQuickReplyMenu === qr.id ? null : qr.id)}
                              className="p-2 text-[#54656f] hover:text-[#111b21] hover:bg-[#ffffff] rounded-lg transition-all"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>
                            {showQuickReplyMenu === qr.id && (
                              <div className="absolute right-0 top-full mt-1 bg-[#ffffff] border border-[#e9edef] rounded-lg shadow-xl z-10 min-w-[150px]">
                                <button
                                  onClick={() => {
                                    setEditingQuickReply(qr);
                                    setShowQuickReplyMenu(null);
                                  }}
                                  className="w-full px-4 py-2 text-left text-[#54656f] hover:text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-2 text-sm"
                                >
                                  <Edit className="w-4 h-4" />
                                  Editar
                                </button>
                                <button
                                  onClick={() => handleCloneQuickReply(qr)}
                                  className="w-full px-4 py-2 text-left text-[#54656f] hover:text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-2 text-sm"
                                >
                                  <Copy className="w-4 h-4" />
                                  Clonar
                                </button>
                                <button
                                  onClick={() => handleDeleteQuickReply(qr.id)}
                                  className="w-full px-4 py-2 text-left text-red-400 hover:text-red-300 hover:bg-[#f5f6f6] flex items-center gap-2 text-sm border-t border-[#e9edef]"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  Eliminar
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                        {selectedQuickReply === qr.id && (
                          <div className="ml-4 bg-[#ffffff] p-3 rounded-lg border border-[#e9edef] text-[#111b21] text-sm">
                            {qr.message || 'Sin mensaje'}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Botón crear nuevo */}
                  <div className="p-4 border-t border-[#e9edef]">
                    <button
                      onClick={handleCreateQuickReply}
                      className="w-full bg-[#25d366]/20 hover:bg-[#25d366]/30 text-[#25d366] border border-[#25d366]/50 px-4 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all"
                    >
                      <Plus className="w-5 h-5" />
                      Crear Mensaje Rápido
                    </button>
                  </div>
                </div>
              </>
            )}

            {selectedUser ? (
              showCalendarScheduler ? (
                <SchedulerCalendar 
                  onClose={() => setShowCalendarScheduler(false)}
                  onAddEvent={(data) => {
                    setInitialEventData(data || null);
                    setEditingEvent(null);
                    setShowEventCreator(true);
                  }}
                  onEditEvent={(event) => {
                    setEditingEvent(event);
                    setShowEventCreator(true);
                  }}
                  events={scheduledEvents}
                  onDeleteEvent={async (id) => {
                    const updated = scheduledEvents.filter(e => e.id !== id);
                    setScheduledEvents(updated);
                    localStorage.setItem('scheduledEvents', JSON.stringify(updated));
                    try {
                      await fetch(`${API_BASE_URL}/scheduled-events/${id}`, { method: 'DELETE', headers: getCrmAuthHeaders(activeSlotId) });
                    } catch (err) {
                      console.error("Error deleting event:", err);
                    }
                  }}
                  onDeleteAllEvents={async () => {
                    setScheduledEvents([]);
                    localStorage.setItem('scheduledEvents', '[]');
                    try {
                      await fetch(`${API_BASE_URL}/scheduled-events`, { method: 'DELETE', headers: getCrmAuthHeaders(activeSlotId) });
                    } catch (err) {
                      console.error("Error deleting all events:", err);
                    }
                  }}
                  selectedUser={selectedUser}
                />
              ) : (
                <>
                <div className="h-[60px] px-2 md:px-4 flex items-center justify-between bg-[#ffffff] border-l border-[#e9edef] z-10">
                  <div className="flex items-center gap-2 overflow-hidden flex-1">
                    <button 
                      onClick={() => {
                        try {
                          const st = window.history.state as { chatOpen?: boolean } | null;
                          if (st?.chatOpen) {
                            window.history.back();
                            return;
                          }
                        } catch { /* ignore */ }
                        setSelectedUserId(null);
                        initialSelectionMade.current = true;
                      }} 
                      className="p-2 text-[#111b21] hover:text-[#25d366] transition-colors"
                      title="Cerrar chat"
                    >
                      <ArrowLeft className="w-6 h-6" />
                    </button>
                    <div className="flex items-center gap-3 cursor-pointer overflow-hidden" onClick={() => setShowDetails(!showDetails)}>
                      {selectedUser.isBroadcast ? (
                        <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0 border border-[#e9edef]">
                          {/* Icono de difusión estilo WhatsApp (Megaphone/Speaker) */}
                          <svg viewBox="0 0 24 24" height="20" width="20" preserveAspectRatio="xMidYMid meet" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#3d3d3d]">
                            <path d="M11 5L6 9H2V15H6L11 19V5Z"></path>
                            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
                            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                          </svg>
                        </div>
                      ) : (
                        <img src={selectedUser.avatar} className="w-10 h-10 rounded-full shrink-0 object-contain" />
                      )}
                      <div className="overflow-hidden">
                        <h3 className="text-[#111b21] font-semibold text-sm leading-tight truncate">{selectedUser.name}</h3>
                        <p
                          className={`text-[11px] font-medium transition-colors truncate ${
                            isTyping
                              ? 'text-[#25d366]'
                              : selectedUser.isBlocked
                                ? 'text-red-400/80'
                                : 'text-[#25d366]/60'
                          }`}
                        >
                          {isTyping
                            ? 'escribiendo...'
                            : selectedUser.isBlocked
                              ? 'bloqueado'
                              : selectedUser.isBroadcast
                                ? selectedUser.phone
                                : 'en línea'}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 md:gap-3 text-[#111b21]">
                    <ConversationWindowTimer
                      messages={activeMessages}
                      channel={selectedUser.channel || activeIntegrationKey}
                    />
                    {/* Botón Eventos Programados */}
                    <button
                      onClick={() => setShowEventsPanel(true)}
                      className="p-2 hover:bg-[#f5f6f6] rounded-full transition-colors"
                    >
                      <Folder className="w-5 h-5 cursor-pointer hover:text-[#25d366]" />
                    </button>
                    {/* Botón Buscador (solo lupa) - Oculto en móvil para dar espacio */}
                    <button
                      onClick={() => setShowChatSearch(!showChatSearch)}
                      className="p-2 hover:bg-[#f5f6f6] rounded-full transition-colors hidden md:block"
                    >
                      <Search className="w-5 h-5 cursor-pointer hover:text-[#25d366]" />
                    </button>
                    {/* Botón Etiquetas - Oculto en móvil para dar espacio */}
                    <button className="p-2 hover:bg-[#f5f6f6] rounded-full transition-colors hidden md:block">
                      <Tag className="w-5 h-5 cursor-pointer hover:text-[#25d366]" />
                    </button>
                    {/* Menú de 3 puntos */}
                    <button
                      ref={menuButtonRef}
                      onClick={() => setShowChatMenu(!showChatMenu)}
                      className="p-2 hover:bg-[#f5f6f6] rounded-full transition-colors"
                    >
                      <MoreVertical className="w-5 h-5 cursor-pointer hover:text-[#25d366]" />
                    </button>
                  </div>
                </div>

                {paymentMethodReady === false && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 bg-orange-50 border-b border-orange-200 z-[9]"
                >
                  <p className="flex-1 min-w-[180px] text-[12px] font-bold leading-snug text-orange-800 tracking-wide">
                    EL BOT NO PUEDE PROCEDER VENTA HASTA QUE CREES UN METODO DE PAGO
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="https://apli-app.com/crm/bolsa-cobros"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center justify-center px-3.5 py-2 rounded-full bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-extrabold uppercase tracking-wide"
                    >
                      IR COBROS
                    </a>
                    <button
                      type="button"
                      onClick={() => void markPaymentMethodReady()}
                      className="shrink-0 inline-flex items-center justify-center px-3.5 py-2 rounded-full bg-white border border-orange-300 text-orange-800 text-[11px] font-extrabold uppercase tracking-wide hover:bg-orange-100"
                    >
                      VERIFICAR ERP
                    </button>
                  </div>
                </div>
                )}

                {/* Menú contextual - Fuera del header, por encima de todo */}
                {showChatMenu && menuButtonRef.current && (
                  <>
                    <div
                      className="fixed inset-0 z-[99998]"
                      onClick={() => setShowChatMenu(false)}
                    />
                    <div
                      className="fixed bg-[#ffffff] border border-[#e9edef] rounded-lg shadow-2xl z-[99999] min-w-[240px] overflow-hidden"
                      style={{
                        top: `${menuButtonRef.current.getBoundingClientRect().bottom + 8}px`,
                        right: `${window.innerWidth - menuButtonRef.current.getBoundingClientRect().right}px`
                      }}
                    >
                      {/* Opciones extra solo para móvil para ahorrar espacio en header */}
                      <div className="md:hidden border-b border-[#e9edef]">
                        <button
                          onClick={() => {
                            setShowChatSearch(true);
                            setShowChatMenu(false);
                          }}
                          className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                        >
                          <Search className="w-5 h-5 text-[#54656f]" />
                          Buscar mensajes
                        </button>
                        <button
                          onClick={() => {
                            setShowChatMenu(false);
                          }}
                          className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                        >
                          <Tag className="w-5 h-5 text-[#54656f]" />
                          Etiquetar chat
                        </button>
                      </div>

                      <button
                        onClick={() => {
                          setShowDetails(true);
                          setShowChatMenu(false);
                        }}
                        className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                      >
                        <Info className="w-5 h-5 text-[#54656f]" />
                        Info. del contacto
                      </button>
                      <button
                        onClick={() => setShowChatMenu(false)}
                        className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                      >
                        <CheckSquare className="w-5 h-5 text-[#54656f]" />
                        Seleccionar mensajes
                      </button>
                      <button
                        onClick={() => setShowChatMenu(false)}
                        className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                      >
                        <BellOff className="w-5 h-5 text-[#54656f]" />
                        Silenciar notificaciones
                      </button>
                      <button
                        onClick={() => setShowChatMenu(false)}
                        className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                      >
                        <Clock className="w-5 h-5 text-[#54656f]" />
                        Mensajes temporales
                      </button>
                      <button
                        onClick={() => setShowChatMenu(false)}
                        className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                      >
                        <Heart className="w-5 h-5 text-[#54656f]" />
                        Añadir a Favoritos
                      </button>
                      <button
                        onClick={() => {
                          setSelectedUserId(null);
                          setShowChatMenu(false);
                        }}
                        className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                      >
                        <X className="w-5 h-5 text-[#54656f]" />
                        Cerrar chat
                      </button>
                      <button
                        onClick={() => setShowChatMenu(false)}
                        className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                      >
                        <AlertTriangle className="w-5 h-5 text-[#54656f]" />
                        Reportar
                      </button>
                      <button
                        onClick={() => setShowChatMenu(false)}
                        className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                      >
                        <Shield className="w-5 h-5 text-[#54656f]" />
                        Bloquear
                      </button>
                      <button
                        onClick={handleClearChat}
                        className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                      >
                        <Archive className="w-5 h-5 text-[#54656f]" />
                        Vaciar chat
                      </button>
                      <div className="border-t border-[#e9edef]">
                        <button
                          onClick={() => setShowChatMenu(false)}
                          className="w-full px-4 py-3 text-left text-red-400 hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                        >
                          <Trash2 className="w-5 h-5 text-red-400" />
                          Eliminar chat
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {/* Área del chat normal - siempre visible */}
                <div
                  className="flex-1 overflow-y-auto p-4 md:p-10 space-y-1 z-10 custom-scrollbar relative"
                  style={{
                    backgroundColor: isLightTheme ? '#efeae2' : 'rgba(26, 26, 26, 0.39)',
                    backgroundImage: 'url(/D1f0nd0w4ts4pp1.png)',
                    backgroundSize: 'auto',
                    backgroundPosition: 'left top',
                    backgroundRepeat: 'repeat'
                  }}
                >
                  {/* Overlay según tema: claro ≈ WhatsApp Web claro, oscuro ≈ WhatsApp Web oscuro */}
                  <div className={`absolute inset-0 pointer-events-none z-0 ${isLightTheme ? 'bg-white/[0.06]' : 'bg-[#161616]/[0.16]'}`}></div>
                  <div className="relative z-10 h-full">
                    {activeMessages.length === 0 && (
                      <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-center px-4">
                        <div className="w-16 h-16 bg-[#1f2c33] rounded-full flex items-center justify-center mb-4">
                          <MessageSquare className="w-8 h-8 text-[#00a884]" />
                        </div>
                        <h3 className="text-[#111b21] text-lg font-medium mb-1">Inicia una conversación</h3>
                        <p className="text-[#111b21]/50 text-sm max-w-xs mb-6">
                           Envía un mensaje para comenzar a chatear con {selectedUser.name}. 
                           Recuerda que para contactos nuevos Meta exige usar una plantilla.
                        </p>
                        <button
                          onClick={() => handleSendMessage('human', 'template', { 
                            template: 'hello_world', 
                            languageCode: 'es', 
                            text: 'Hola 👋 (Plantilla de inicio)' 
                          })}
                          className="bg-[#00a884] hover:bg-[#008f6f] text-[#0b141a] px-6 py-2.5 rounded-full font-medium transition-all shadow-lg flex items-center gap-2"
                        >
                          <Zap className="w-4 h-4 fill-current" />
                          Enviar Plantilla de Inicio
                        </button>
                        <div className="mt-4 text-[10px] text-[#111b21]/30 uppercase tracking-widest">
                          Meta API Enforcement
                        </div>
                      </div>
                    )}
                    {activeMessages.map((msg, idx) => {
                      const isHumanOrBot = msg.sender === 'human' || msg.sender === 'bot';
                      const prevMsg = idx > 0 ? activeMessages[idx - 1] : null;
                      const isFirstInSequence = !prevMsg || prevMsg.sender !== msg.sender;
                      
                      return (
                        <div key={msg.id} className={`flex items-end gap-2 ${msg.sender === 'user' ? 'justify-start' : 'justify-end'} ${isFirstInSequence ? 'mt-2' : 'mt-0.5'} mb-0.5 relative`}>
                          {/* Burbuja del mensaje */}
                          <div
                            className={`relative text-[14.2px] max-w-[min(72%,260px)] md:max-w-[min(65%,260px)] min-w-0 overflow-hidden group/msg ${
                              /* Audio files uploaded from PC: no bubble wrapper (AudioFilePlayer IS the bubble) */
                              (msg.type === 'audio' && msg.fileName && !msg.fileName.startsWith('audio_'))
                                ? 'bg-transparent shadow-none p-0'
                                : msg.type === 'video'
                                  ? `${msg.sender === 'user' ? 'bg-[rgb(36,38,38)] text-[#e9edef]' : 'bg-[rgb(20,77,55)] text-[#e9edef]'} ${isFirstInSequence ? (msg.sender === 'user' ? 'rounded-tr-xl rounded-br-xl rounded-bl-xl rounded-tl-none' : 'rounded-tl-xl rounded-bl-xl rounded-br-xl rounded-tr-none') : 'rounded-xl'}`
                                  : `shadow-sm ${msg.sender === 'user' ? 'bg-[rgb(36,38,38)] text-[#e9edef]' : 'bg-[rgb(20,77,55)] text-[#e9edef]'} ${isFirstInSequence ? (msg.sender === 'user' ? 'rounded-tr-xl rounded-br-xl rounded-bl-xl rounded-tl-none' : 'rounded-tl-xl rounded-bl-xl rounded-br-xl rounded-tr-none') : 'rounded-xl'} ${(msg.type === 'image' || msg.paymentFormat || msg.interactive) ? 'overflow-hidden p-0' : ''}`
                            }`
                          }
                            style={
                              (msg.type === 'audio' && msg.fileName && !msg.fileName.startsWith('audio_'))
                                ? undefined  // no padding for audio file bubbles
                                : (msg.type !== 'image' && !msg.paymentFormat && !msg.interactive)
                                  ? { paddingLeft: '11px', paddingRight: '9px', paddingTop: '6px', paddingBottom: '7px' }
                                  : undefined
                            }
                          >
                            {/* Tail SVG - Estructura de WhatsApp con colores originales */}
                            {isFirstInSequence && (msg.type !== 'audio' || !msg.fileName || msg.fileName.startsWith('audio_')) && (
                              <div className={`absolute top-0 ${msg.sender === 'user' ? '-left-[8px]' : '-right-[8px]'}`}>
                                {msg.sender === 'user' ? (
                                  <svg viewBox="0 0 8 13" width="8" height="13">
                                    <path fill="rgb(36, 38, 38)" d="M8 0.01C8 0.01 -0.01 0 -0.01 0C1.79 1.05 4.85 3.19 7 5.92C9.33 8.87 10 13 10 13V0.01H8Z" />
                                  </svg>
                                ) : (
                                  <svg viewBox="0 0 8 13" width="8" height="13">
                                    <path fill="rgb(20, 77, 55)" d="M0 0C0 0 10.02 0.01 10.02 0.01C8.21 1.05 5.16 3.19 3.01 5.92C0.68 8.87 0 13 0 13V0Z" />
                                  </svg>
                                )}
                              </div>
                            )}

                          {/* Meta Interactive Header (Media) */}
                          {msg.interactive?.header?.type === 'image' && msg.interactive.header.mediaUrl && (
                            <div className="relative overflow-hidden mb-2 -mx-[13.6px] -mt-[5.6px] rounded-t-xl" style={{ width: '100%', maxWidth: '330px' }}>
                              <img
                                src={msg.interactive.header.mediaUrl}
                                className="max-w-full h-auto mx-auto object-contain"
                                style={{ maxHeight: '280px', minHeight: '120px' }}
                              />
                            </div>
                          )}
                          {msg.isDeleted ? (
                            <div className="flex items-center gap-2 text-[#111b21]/50 italic py-1">
                              <X className="w-3.5 h-3.5" />
                              <span>Este mensaje fue eliminado</span>
                            </div>
                          ) : (
                            <>
                              {/* WhatsApp-style "V" Down Arrow on Hover */}
                              <div className="absolute top-1.5 right-1.5 z-50">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setShowMsgDropdown(showMsgDropdown === msg.id ? null : msg.id);
                                  }}
                                  className={`p-1 rounded-full hover:bg-[#161616]/[0.69]/20 text-[#111b21]/40 hover:text-[#111b21] transition-all duration-200 ${showMsgDropdown === msg.id ? 'opacity-100' : 'opacity-0 group-hover/msg:opacity-100'}`}
                                >
                                  <ChevronDown className="w-4 h-4 drop-shadow-md" />
                                </button>

                                {/* ✅ Dropdown Menu: Copiar, Reenviar, Eliminar */}
                                {showMsgDropdown === msg.id && (
                                  <>
                                    <div
                                      className="fixed inset-0 z-[1001]"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setShowMsgDropdown(null);
                                      }}
                                    />
                                    <div className={`absolute top-full right-0 mt-1 bg-[#ffffff] border border-white/5 rounded-lg shadow-2xl z-[1002] min-w-[150px] overflow-hidden animate-in fade-in zoom-in-95 duration-100`}>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleCopyMessage(msg.text);
                                        }}
                                        className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#182229] flex items-center gap-3 text-sm transition-colors"
                                      >
                                        <Copy className="w-4 h-4 text-[#54656f]" />
                                        Copiar
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleForwardMessage(msg);
                                        }}
                                        className="w-full px-4 py-3 text-left text-[#111b21] hover:bg-[#182229] flex items-center gap-3 text-sm transition-colors"
                                      >
                                        <div className="w-4 h-4 flex items-center justify-center">
                                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[#54656f]">
                                            <path d="M3 12h12" />
                                            <path d="M10 7l5 5-5 5" />
                                            <path d="M16 7l5 5-5 5" />
                                          </svg>
                                        </div>
                                        Reenviar
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>

                              {msg.type === 'poll' && msg.poll ? (
                                <div className="bg-[#1f2c33] p-4 rounded-lg border border-[#e9edef]">
                                  <div className="font-semibold text-[#111b21] mb-3">{msg.poll.question}</div>
                                  <div className="space-y-2">
                                    {msg.poll.options.map((option, idx) => (
                                      <div key={option.id} className="flex items-center gap-2 p-2 bg-[#f5f6f6] rounded-lg">
                                        <span className="text-[#54656f] text-sm font-mono">{String.fromCharCode(65 + idx)}</span>
                                        <span className="text-[#111b21] text-sm flex-1">{option.text}</span>
                                        {option.votes !== undefined && (
                                          <span className="text-[#111b21]/50 text-xs">{option.votes} votos</span>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ) : msg.type === 'image' && msg.mediaUrl ? (
                                <div className="flex flex-col overflow-hidden max-w-full min-w-0" style={{ width: '100%', maxWidth: '300px' }}>
                                  {/* ✅ Contenedor de imagen con posición relativa para overlay de hora/checks */}
                                  <div className="relative overflow-hidden min-w-0 max-w-full">
                                    <img
                                      src={msg.mediaUrl}
                                      alt={msg.fileName || 'Imagen'}
                                      className={`max-w-full w-full h-auto cursor-pointer object-contain ${msg.text ? 'rounded-t-xl' : 'rounded-xl'}`}
                                      style={{
                                        maxWidth: '100%',
                                        maxHeight: '372px',
                                        width: '100%',
                                        height: 'auto',
                                        display: 'block'
                                      }}
                                      onClick={() => {
                                        // Obtener todos los mensajes con media (imágenes, videos, audios)
                                        const mediaMessages = activeMessages.filter(
                                          m => m.type === 'image' || m.type === 'video' || m.type === 'audio'
                                        );
                                        const clickedIndex = mediaMessages.findIndex(m => m.id === msg.id);
                                        if (clickedIndex >= 0) {
                                          setSelectedMediaIndex(clickedIndex);
                                          setShowFullScreenViewer(true);
                                          setImageZoom(1);
                                          setImagePosition({ x: 0, y: 0 });
                                        }
                                      }}
                                      onLoad={(e) => {
                                        // ✅ Detectar relación de aspecto y ajustar límites dinámicamente
                                        const img = e.currentTarget;
                                        const imgContainer = img.parentElement;
                                        const naturalWidth = img.naturalWidth;
                                        const naturalHeight = img.naturalHeight;
                                        const aspectRatio = naturalWidth / naturalHeight;

                                        // Detectar si es una imagen larga (vertical) que necesita recorte
                                        // Verificamos si la altura natural sería mayor que 372px cuando se ajusta al ancho máximo
                                        const maxWidth = 325;
                                        const maxHeight = 372;
                                        const wouldBeHeight = (naturalHeight / naturalWidth) * maxWidth;
                                        const isLongImage = wouldBeHeight > maxHeight;

                                        if (isLongImage) {
                                          // ✅ Imagen larga: mantener ancho completo (325px), altura fija 372px con recorte centrado
                                          img.style.width = '100%';
                                          img.style.maxWidth = '325px';
                                          img.style.height = '372px';
                                          img.style.objectFit = 'cover';
                                          img.style.objectPosition = 'center';
                                          if (imgContainer) {
                                            imgContainer.style.height = '372px';
                                            imgContainer.style.width = '100%';
                                          }
                                        } else {
                                          // ✅ Imagen normal: mantener proporción sin recorte
                                          img.style.maxWidth = '325px';
                                          img.style.maxHeight = '372px';
                                          img.style.width = '100%';
                                          img.style.height = 'auto';
                                          img.style.objectFit = 'contain';
                                          if (imgContainer) {
                                            imgContainer.style.height = 'auto';
                                          }
                                        }
                                      }}
                                    />
                                    {/* ✅ Hora y checks DENTRO de la imagen cuando NO hay texto (estilo WhatsApp) */}
                                    {!msg.text && (
                                      <div className="absolute bottom-1 right-1 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/40 backdrop-blur-sm">
                                        <span className="text-[11px] text-[#111b21] font-medium">
                                          {new Date(msg.timestamp).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima' })}
                                        </span>
                                        {msg.isBroadcast && <Megaphone className="w-3 h-3 text-[#54656f]" />}
                                        {renderMessageStatus(msg)}
                                      </div>
                                    )}
                                  </div>
                                  {/* ✅ Texto debajo de la imagen (si existe) */}
                                  {msg.text && (
                                    <div className="px-[11px] py-[6px] pb-[7px]" style={{ width: '100%', maxWidth: '325px' }}>
                                      <EmojiText 
                                        text={msg.text} 
                                        className="whitespace-pre-wrap leading-relaxed message text-[14.2px]" 
                                        onUrlClick={(url) => setConfirmUrl(url)}
                                      />
                                      {/* ✅ Hora y checks justo debajo del texto (estilo WhatsApp) - muy cerca para reducir burbuja */}
                                      <div className="flex justify-end items-center gap-1.5 -mt-1 mb-0">
                                        <span className="text-[11px] text-[#54656f]">
                                          {new Date(msg.timestamp).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima' })}
                                        </span>
                                        {msg.isBroadcast && <Megaphone className="w-3 h-3 text-[#54656f]" />}
                                        {renderMessageStatus(msg)}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ) : msg.type === 'video' && msg.mediaUrl ? (
                                <div className="flex flex-col overflow-hidden" style={{ width: '100%' }}>
                                  <div
                                    className="relative overflow-hidden rounded-lg cursor-pointer"
                                    onClick={(e) => {
                                      // Solo abrir el visor si el click NO es en los controles del video
                                      const target = e.target as HTMLElement;
                                      // Verificar si el click fue en los controles nativos del video
                                      if (target.tagName !== 'BUTTON' && !target.closest('button') && !target.closest('input[type="range"]')) {
                                        // Obtener todos los mensajes con media (imágenes, videos, audios)
                                        const mediaMessages = activeMessages.filter(
                                          m => m.type === 'image' || m.type === 'video' || m.type === 'audio'
                                        );
                                        const clickedIndex = mediaMessages.findIndex(m => m.id === msg.id);
                                        if (clickedIndex >= 0) {
                                          setSelectedMediaIndex(clickedIndex);
                                          setShowFullScreenViewer(true);
                                          setImageZoom(1);
                                          setImagePosition({ x: 0, y: 0 });
                                        }
                                      }
                                    }}
                                  >
                                    <video
                                      src={msg.mediaUrl}
                                      controls
                                      className="w-full h-auto block rounded-lg pointer-events-auto"
                                      style={{
                                        outline: 'none'
                                      }}
                                    />
                                    {/* ✅ Hora y checks DENTRO del video cuando NO hay texto (estilo WhatsApp) */}
                                    {!msg.text && (
                                      <div className="absolute bottom-2 right-2 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/80 backdrop-blur-sm shadow-lg">
                                        <span className="text-[12px] text-[#111b21] font-medium">
                                          {new Date(msg.timestamp).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima' })}
                                        </span>
                                        {msg.isBroadcast && <Megaphone className="w-3 h-3 text-[#54656f]" />}
                                        {renderMessageStatus(msg)}
                                      </div>
                                    )}
                                  </div>
                                  {/* ✅ Texto debajo del video (si existe) - estilo WhatsApp */}
                                  {msg.text && (
                                    <div className="px-3.5 pt-2.5" style={{ paddingBottom: '4px', width: '100%', minHeight: '38px' }}>
                                      <EmojiText 
                                        text={msg.text} 
                                        className="whitespace-pre-wrap leading-relaxed message text-[14px]" 
                                        onUrlClick={(url) => setConfirmUrl(url)}
                                      />
                                      {/* ✅ Hora y checks justo debajo del texto (estilo WhatsApp) */}
                                      <div className="flex justify-end items-center gap-1.5 -mt-1 mb-0">
                                        <span className="text-[11px] text-[#54656f]">
                                          {new Date(msg.timestamp).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima' })}
                                        </span>
                                        {msg.isBroadcast && <Megaphone className="w-3 h-3 text-[#54656f]" />}
                                        {renderMessageStatus(msg)}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ) : msg.type === 'audio' && msg.mediaUrl ? (
                                // ✅ Detectar si es audio grabado o subido desde archivo
                                // Los audios grabados tienen fileName que empieza con "audio_" y timestamp
                                // Los audios subidos tienen el fileName original del archivo
                                (msg.fileName && !msg.fileName.startsWith('audio_')) ? (
                                  // ✅ Audio subido desde archivo (música, audio descargado) - Mostrar como archivo con reproductor personalizado
                                  <AudioFilePlayer
                                    src={msg.mediaUrl}
                                    fileName={msg.fileName || 'Audio'}
                                    timestamp={msg.timestamp}
                                    sender={msg.sender}
                                  />
                                ) : (
                                  // ✅ Audio grabado - Mostrar con waveform (AudioPlayer)
                                  <>
                                    <AudioPlayer
                                      src={msg.mediaUrl}
                                      sender={msg.sender}
                                      userAvatar={msg.sender === 'user' ? selectedUser?.avatar : undefined}
                                    />
                                    {/* Metadata (hora y checks) - Debajo del audio dentro de la burbuja (estilo WhatsApp) */}
                                    <div className={`flex justify-end items-center gap-1.5 mt-1 ${msg.id.toString().startsWith('temp-') ? 'opacity-50' : 'opacity-80'}`}>
                                      <span className="text-[11px] text-[#54656f]">
                                        {new Date(msg.timestamp).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima' })}
                                      </span>
                                      {msg.isBroadcast && <Megaphone className="w-3 h-3 text-[#54656f]" />}
                                      {renderMessageStatus(msg)}
                                    </div>
                                  </>
                                )
                              ) : msg.type === 'document' && msg.mediaUrl ? (
                                <a
                                  href={msg.mediaUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-3 py-1 min-w-[200px] no-underline"
                                >
                                  <div className="w-10 h-10 rounded-md bg-[#e53935] text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                                    PDF
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-semibold truncate text-inherit">{msg.fileName || 'Documento'}</div>
                                    <div className="text-xs truncate opacity-70 text-inherit">{msg.text || 'Abrir PDF'}</div>
                                  </div>
                                </a>
                              ) : msg.type === 'contact' && msg.contact ? (
                                <div className="p-4 bg-[#1f2c33] rounded-lg border border-[#e9edef]">
                                  <div className="flex items-center gap-3 mb-2">
                                    <div className="w-10 h-10 rounded-full bg-[#00a884] flex items-center justify-center">
                                      <UserIcon className="w-6 h-6 text-[#111b21]" />
                                    </div>
                                    <div>
                                      <div className="text-[#111b21] font-semibold">{msg.contact.name}</div>
                                      <div className="text-[#54656f] text-sm">{msg.contact.phone}</div>
                                      {msg.contact.email && <div className="text-[#54656f] text-sm">{msg.contact.email}</div>}
                                    </div>
                                  </div>
                                </div>
                              ) : (msg.type === 'payment' || msg.paymentFormat || msg.interactive) ? (
                                <div className="flex flex-col overflow-hidden max-w-[100%] sm:max-w-[325px]" style={{ width: '100%' }}>
                                  {/* Header de imagen para interactivos o pagos */}
                                  {(msg.interactive?.header?.image || (msg.paymentFormat?.media && msg.type !== 'payment')) && (
                                    <div className="relative overflow-hidden mb-0 rounded-t-xl">
                                      <img
                                        src={msg.interactive?.header?.image ? getFullMediaUrl(msg.interactive.header.image.link) : msg.paymentFormat?.media?.url}
                                        className="w-full h-auto mx-auto object-contain"
                                        style={{ maxHeight: '280px', minHeight: '120px', display: 'block' }}
                                      />
                                    </div>
                                  )}

                                  {/* Contenido del mensaje (texto o detalles de pago) */}
                                  <div className="px-[11px] pt-[6px] pb-[7px]">
                                    {/* Título y cuerpo de interactivos */}
                                    {msg.interactive?.header?.text && (
                                      <div className="font-bold text-[16px] text-[#e9edef] mb-0.5">{msg.interactive.header.text}</div>
                                    )}
                                    
                                    {msg.interactive?.body?.text && (
                                       <div className={`text-[14.2px] text-[#e9edef] font-normal leading-relaxed break-words ${msg.paymentFormat ? '' : 'mb-2'}`}>
                                         <EmojiText 
                                           text={msg.interactive.body.text} 
                                           onUrlClick={(url) => setConfirmUrl(url)}
                                         />
                                       </div>
                                    )}

                                    {/* Detalles de pago (solo para transferencias manuales) */}
                                    {msg.paymentFormat && msg.paymentFormat.data.mode !== 'url' && (
                                      <div className="mt-2">
                                        <div className="font-bold text-[16px] text-[#25d366] mb-0.5">{msg.paymentFormat.data.name}</div>
                                        <div className="text-[13px] text-[#54656f] mb-3">{msg.paymentFormat.data.bank}</div>
                                        <div className="space-y-2 text-[14px] bg-black/10 rounded-lg p-2.5">
                                          {msg.paymentFormat.data.accountNumber && (
                                            <div className="flex flex-col gap-0.5">
                                              <span className="text-[11px] text-[#111b21]/40 uppercase tracking-wider">Número de cuenta</span>
                                              <div className="flex justify-between items-center bg-[#f5f6f6] rounded px-2 py-1.5 border border-white/5">
                                                <span className="font-medium font-mono">{msg.paymentFormat.data.accountNumber}</span>
                                                <button onClick={() => handleCopyMessage(msg.paymentFormat.data.accountNumber!)} className="text-[#25d366] hover:text-[#111b21] transition-colors">
                                                  <Copy className="w-3.5 h-3.5" />
                                                </button>
                                              </div>
                                            </div>
                                          )}
                                          {msg.paymentFormat.data.cci && (
                                            <div className="flex flex-col gap-0.5">
                                              <span className="text-[11px] text-[#111b21]/40 uppercase tracking-wider">CCI</span>
                                              <div className="flex justify-between items-center bg-[#f5f6f6] rounded px-2 py-1.5 border border-white/5">
                                                <span className="font-medium font-mono">{msg.paymentFormat.data.cci}</span>
                                                <button onClick={() => handleCopyMessage(msg.paymentFormat.data.cci!)} className="text-[#25d366] hover:text-[#111b21] transition-colors">
                                                  <Copy className="w-3.5 h-3.5" />
                                                </button>
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                                ) : msg.text ? (
                                  <div className="relative" style={{ width: 'fit-content' }}>
                                    <div className="px-0.5 py-0 pr-1">
                                      <EmojiText
                                        text={msg.text}
                                        className="whitespace-pre-wrap leading-relaxed break-words message text-[14.2px]"
                                        onUrlClick={(url) => setConfirmUrl(url)}
                                      />
                                    </div>
                                  </div>
                                ) : (
                                  <div className="text-[#54656f] text-sm">Mensaje multimedia</div>
                                )}

                              {/* ✅ Botones interactivos (Broadcast / Interactive) */}
                              {(msg.button || msg.interactive) && (
                                <div className={`mt-2 border-t border-white/10 pt-0 overflow-hidden rounded-b-xl w-full ${(msg.type === 'image' || msg.interactive || msg.paymentFormat) ? '' : '-ml-[9px] -mr-[7px] -mb-[8px]'}`}>
                                  {/* Legacy Button */}
                                  {msg.button && !msg.interactive && (
                                    <button
                                      onClick={() => {
                                        if (msg.button?.type === 'url' && msg.button.value) {
                                          window.open(msg.button.value.startsWith('http') ? msg.button.value : `https://${msg.button.value}`, '_blank');
                                        } else if (msg.button?.type === 'call' && msg.button.value) {
                                          window.location.href = `tel:${msg.button.value}`;
                                        } else if (msg.button?.type === 'custom') {
                                          handleSendMessage('user', 'text', { text: msg.button.text });
                                        }
                                      }}
                                      className="flex items-center justify-center gap-2 py-3 px-4 hover:bg-black/5 transition-colors w-full text-center"
                                    >
                                      {msg.button.type === 'call' ? (
                                        <Phone className="w-4 h-4 text-[#00a884]" />
                                      ) : msg.button.type === 'url' ? (
                                        <ExternalLink className="w-4 h-4 text-[#00a884]" />
                                      ) : (
                                        <Reply className="w-4 h-4 text-[#00a884]" />
                                      )}
                                      <span className="text-[#00a884] text-[15px] font-medium leading-none">
                                        {msg.button.text}
                                      </span>
                                    </button>
                                  )}

                                  {/* Meta Interactive Buttons (Quick Reply) */}
                                  {msg.interactive?.type === 'button' && msg.interactive.action.buttons?.map((btn, idx) => (
                                    <button
                                      key={btn.reply?.id || (btn as any).id || idx}
                                      onClick={() => handleSendMessage('user', 'text', { text: btn.reply?.title || (btn as any).title })}
                                      className="flex items-center justify-center gap-2 py-3 px-4 hover:bg-black/5 transition-colors w-full text-center border-t border-white/5 first:border-t-0"
                                    >
                                      <Reply className="w-[18px] h-[18px] text-[#00a884]" />
                                      <span className="text-[#00a884] text-[15px] font-medium leading-none">
                                        {btn.reply?.title || (btn as any).title}
                                      </span>
                                    </button>
                                  ))}

                                  {/* Meta Interactive CTA Buttons (URL/Call) */}
                                  {msg.interactive && (msg.interactive.type === 'cta_url' || msg.interactive.type === 'cta_call') && (
                                    <button
                                      onClick={() => {
                                        const url = msg.interactive?.action.parameters?.url || msg.interactive?.action.parameters?.phone_number;
                                        if (url) {
                                          if (url.startsWith('tel:') || (msg.interactive?.type === 'cta_call')) {
                                            window.location.href = url.startsWith('tel:') ? url : `tel:${url}`;
                                          } else {
                                            window.open(url.startsWith('http') ? url : `https://${url}`, '_blank');
                                          }
                                        }
                                      }}
                                      className="flex items-center justify-center gap-2 py-3.5 px-4 hover:bg-white/[0.08] active:bg-white/[0.12] transition-all w-full text-center outline-none"
                                    >
                                      {msg.interactive.type === 'cta_call' ? (
                                        <Phone className="w-[18px] h-[18px] text-[#00e676]" />
                                      ) : (
                                        <ExternalLink className="w-[18px] h-[18px] text-[#00e676]" />
                                      )}
                                      <span className="text-[#00e676] text-[15px] font-medium leading-none">
                                        {msg.interactive.action.parameters?.display_text}
                                      </span>
                                    </button>
                                  )}

                                  {/* Meta Interactive List Menu */}
                                  {msg.interactive?.type === 'list' && (
                                    <button
                                      onClick={() => {
                                        // Abrir un mini modal con las opciones de la lista
                                        alert("Menú de lista: " + (msg.interactive?.action.button || "Opciones"));
                                      }}
                                      className="flex items-center justify-center gap-2 py-3 px-4 hover:bg-black/5 transition-colors w-full text-center"
                                    >
                                      <Menu className="w-[18px] h-[18px] text-[#00a884]" />
                                      <span className="text-[#00a884] text-[15px] font-medium leading-none">
                                        {msg.interactive.action.button}
                                      </span>
                                    </button>
                                  )}

                                  {/* Meta Interactive Catalog */}
                                  {msg.interactive?.type === 'catalog_message' && (
                                    <button
                                      className="flex items-center justify-center gap-2 py-3 px-4 hover:bg-black/5 transition-colors w-full text-center"
                                    >
                                      <ShoppingBag className="w-[18px] h-[18px] text-[#00a884]" />
                                      <span className="text-[#00a884] text-[15px] font-medium leading-none">
                                        Ver catálogo
                                      </span>
                                    </button>
                                  )}
                                </div>
                              )}

                              {/* ✅ Hora y checks para mensajes normales (NO imágenes, NO audio, NO video) */}
                              {msg.type !== 'image' && msg.type !== 'audio' && msg.type !== 'video' && (
                                <div className={`flex justify-end mt-1 items-center gap-1 ${msg.id.toString().startsWith('temp-') ? 'opacity-50' : 'opacity-80'}`}>
                                  <span className="text-[11px] text-[#54656f] font-medium">
                                    {new Date(msg.timestamp).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima' })}
                                  </span>
                                  {msg.isBroadcast && <Megaphone className="w-3 h-3 text-[#54656f]" />}
                                  {renderMessageStatus(msg)}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })}

                    {/* Render pending scheduled events as temporary "time bomb" bubbles */}
                    {scheduledEvents
                      .filter(e => e.userId === selectedUser.id && (e.status === 'pending' || e.status === 'processing'))
                      .map(event => (
                        <ScheduledEventBubble key={`temp-${event.id}`} event={event} />
                      ))}

                    {isTyping && (
                      <div className="flex justify-end">
                        {/* Typing bubble removed from bottom, moved to header status */}
                      </div>
                    )}
                     <div className="h-14 shrink-0" />
                    <div ref={messagesEndRef} />
                  </div>
                </div>



                <div className="chat-composer-bar px-4 py-2 bg-[#ffffff] flex items-center gap-2 z-10 border-t border-[#e9edef] relative">
                  {/* Selector de Emojis */}
                  {showEmojiPicker && (
                    <>
                      <div
                        className="fixed inset-0 z-[99998]"
                        onClick={() => setShowEmojiPicker(false)}
                      />
                      <div
                        className="absolute bottom-full left-4 mb-2 bg-[#ffffff] border border-[#e9edef] rounded-lg shadow-2xl z-[99999] h-[320px] w-[340px] flex flex-col"
                        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside
                      >
                        {/* Barra de búsqueda de emojis */}
                        <div className="p-2 border-b border-[#e9edef]">
                          <div className="bg-[#ffffff] rounded-lg flex items-center px-3 py-1.5">
                            <Search className="w-4 h-4 text-[#54656f] mr-2" />
                            <input
                              type="text"
                              placeholder="Buscar emojis..."
                              className="flex-1 bg-transparent text-[#111b21] text-sm outline-none placeholder-white/50"
                              value={emojiSearchQuery}
                              onChange={(e) => setEmojiSearchQuery(e.target.value)}
                            />
                          </div>
                        </div>

                        {/* Tabs de categorías */}
                        <div className="flex items-center gap-0.5 px-1.5 py-1.5 border-b border-[#e9edef] overflow-x-auto no-scrollbar">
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
                                className={`shrink-0 p-1.5 rounded transition-colors flex items-center justify-center ${activeEmojiCategory === category.id ? 'bg-[#f5f6f6] text-[#25d366] border-b-2 border-[#25d366]' : 'hover:bg-[#f5f6f6] text-[#54656f]'}`}
                                title={category.name}
                              >
                                {getIcon()}
                              </button>
                            );
                          })}
                        </div>

                        {/* Grid de emojis - más compacto como WhatsApp */}
                        <div
                          data-emoji-picker
                          className="flex-1 overflow-y-auto p-1 custom-scrollbar"
                        >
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
                                  e.stopPropagation(); // Prevent closing the picker
                                  setInputText(prev => prev + emoji);
                                  // Panel stays open - only closes on outside click or ESC
                                }}
                                className="text-lg hover:bg-[#f5f6f6] rounded p-0.5 transition-colors twemoji-button flex items-center justify-center aspect-square min-h-[32px]"
                                title={emoji}
                                data-emoji={emoji}
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* ✅ Interfaz de grabación de audio (estilo WhatsApp profesional) */}
                  {isRecording ? (
                    <div className="flex-1 bg-[#f5f6f6] rounded-full flex items-center gap-3 px-4 py-2.5 min-h-[49px] border border-[#25d366]/30">
                      {/* Icono de basura (cancelar) */}
                      <button
                        onClick={cancelRecording}
                        className="shrink-0 p-2 hover:bg-red-500/20 rounded-full transition-colors group"
                        title="Cancelar"
                      >
                        <Trash2 className="w-5 h-5 text-[#54656f] group-hover:text-red-400 transition-colors" />
                      </button>

                      {/* Botón de pausa/reanudar */}
                      <button
                        onClick={isPaused ? resumeRecording : pauseRecording}
                        className="shrink-0 p-2 hover:bg-[#25d366]/20 rounded-full transition-colors group"
                        title={isPaused ? "Reanudar" : "Pausar"}
                      >
                        {isPaused ? (
                          <Play className="w-5 h-5 text-[#54656f] group-hover:text-[#25d366] transition-colors" fill="currentColor" />
                        ) : (
                          <Pause className="w-5 h-5 text-[#54656f] group-hover:text-[#25d366] transition-colors" fill="currentColor" />
                        )}
                      </button>

                      {/* Waveform animado (estilo WhatsApp) */}
                      <div className="flex-1 flex items-center justify-center gap-0.5 h-8 px-2">
                        {waveformHeights.length > 0 && !isPaused ? (
                          waveformHeights.map((height, i) => (
                            <div
                              key={i}
                              className="w-[2px] bg-[#25d366] rounded-full transition-all duration-150 ease-in-out shadow-sm shadow-[#00ff00]/50"
                              style={{
                                height: `${height}%`,
                                minHeight: '4px',
                                maxHeight: '100%'
                              }}
                            />
                          ))
                        ) : (
                          // Placeholder cuando está pausado o inicializando
                          Array.from({ length: 20 }).map((_, i) => (
                            <div
                              key={i}
                              className={`w-[2px] rounded-full ${isPaused ? 'bg-white/20' : 'bg-[#25d366]/30'}`}
                              style={{ height: '30%' }}
                            />
                          ))
                        )}
                      </div>

                      {/* Tiempo de grabación con formato profesional */}
                      <div className="shrink-0 flex items-center gap-1.5 text-[#111b21]">
                        <Clock className="w-4 h-4 text-[#54656f]" />
                        <span className="text-sm font-semibold tabular-nums">
                          {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                        </span>
                      </div>

                      {/* Botón de enviar (estilo WhatsApp) */}
                      <button
                        onClick={stopRecording}
                        className="shrink-0 p-2.5 bg-[#25d366] hover:bg-[#00e600] rounded-full transition-all shadow-lg hover:shadow-[#00ff00]/50"
                        title="Enviar"
                      >
                        <Send className="w-5 h-5 text-black" />
                      </button>
                    </div>
                  ) : (
                    <>
                      {selectedUser && (
                        <button
                          type="button"
                          onClick={() =>
                            setShowQuickRepliesBar((open) => {
                              const next = !open;
                              try {
                                if (next) localStorage.setItem('apli_bot_bar_visible', '1');
                                else localStorage.removeItem('apli_bot_bar_visible');
                              } catch {
                                /* ignore */
                              }
                              return next;
                            })
                          }
                          className="shrink-0 p-2.5 rounded-full border border-[#e9edef] bg-[#f5f6f6] hover:bg-[#eef0f2] text-[#54656f] hover:text-[#25d366] transition-colors"
                          title={showQuickRepliesBar ? 'Ocultar respuestas rápidas y bot' : 'Mostrar respuestas rápidas y bot'}
                          aria-label={showQuickRepliesBar ? 'Ocultar barra inferior' : 'Mostrar barra inferior'}
                          aria-expanded={showQuickRepliesBar}
                        >
                          {showQuickRepliesBar ? (
                            <ChevronDown className="w-5 h-5" />
                          ) : (
                            <ChevronUp className="w-5 h-5" />
                          )}
                        </button>
                      )}
                      {/* Contenedor del input con iconos dentro */}
                      <div className="flex-1 bg-[#f5f6f6] rounded-full flex items-center gap-2 px-4 py-2.5 min-h-[49px]">
                        {/* Icono emoji dentro del input (siempre visible) - alineado con el texto */}
                        <button
                          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                          className="shrink-0 flex items-center justify-center self-end mb-[6px]"
                        >
                          <Smile className="w-5 h-5 cursor-pointer hover:text-[#25d366] transition-colors text-[#54656f]" />
                        </button>
                        {/* Input with emoji rendering - shows emojis as SVG images */}
                        <EmojiInput
                          value={inputText}
                          onChange={(value) => setInputText(value)}
                          onKeyDown={(e) => {
                            // Solo enviar si es Enter SIN Shift
                            if (e.key === 'Enter' && !e.shiftKey) {
                              handleSendMessage('human');
                            }
                          }}
                          placeholder="Mensaje"
                          className="flex-1"
                        />
                        {/* Icono paperclip dentro del input (solo desktop) - alineado con el texto */}
                        <button
                          ref={attachmentButtonRefDesktop}
                          onClick={() => setShowAttachmentsMenu(!showAttachmentsMenu)}
                          className="hidden sm:block shrink-0 flex items-center justify-center self-end mb-[6px]"
                        >
                          <Paperclip className="w-5 h-5 cursor-pointer hover:text-[#25d366] transition-colors text-[#54656f]" />
                        </button>
                      </div>
                      {/* Icono paperclip fuera del input (solo móvil) */}
                      <button
                        ref={attachmentButtonRefMobile}
                        onClick={() => setShowAttachmentsMenu(!showAttachmentsMenu)}
                        className="sm:hidden"
                      >
                        <Paperclip className="w-6 h-6 cursor-pointer hover:text-[#25d366] transition-colors text-[#54656f] shrink-0" />
                      </button>
                      {/* Botón de enviar/micrófono */}
                      <button
                        onMouseDown={(e) => {
                          // Si no hay texto, iniciar grabación al presionar
                          if (!inputText.trim() && !isRecording) {
                            e.preventDefault();
                            startRecording();
                          }
                        }}
                        onMouseUp={(e) => {
                          // Si está grabando, detener y enviar
                          if (isRecording) {
                            e.preventDefault();
                            stopRecording();
                          }
                        }}
                        onMouseLeave={(e) => {
                          // Si el mouse sale mientras graba, cancelar
                          if (isRecording) {
                            e.preventDefault();
                            cancelRecording();
                          }
                        }}
                        onClick={(e) => {
                          // Si hay texto, enviar mensaje normal
                          if (inputText.trim()) {
                            e.preventDefault();
                            handleSendMessage('human');
                          }
                        }}
                        className={`p-3 rounded-full flex items-center justify-center transition-all shrink-0 ${inputText.trim()
                          ? 'bg-[#25d366] text-black shadow-lg hover:bg-[#00e600]'
                          : 'text-[#54656f] hover:bg-[#f5f6f6]'
                          }`}
                        title={inputText.trim() ? 'Enviar' : 'Mantén presionado para grabar'}
                      >
                        {inputText.trim() ? (
                          <Send className="w-6 h-6" />
                        ) : (
                          <Mic className="w-6 h-6" />
                        )}
                      </button>
                    </>
                  )}
                </div>

                {/* Menú de adjuntos - Overlay por encima de todo */}
                {showAttachmentsMenu && (() => {
                  const activeButton = attachmentButtonRefDesktop.current || attachmentButtonRefMobile.current;
                  if (!activeButton) return null;

                  const isMobile = window.innerWidth < 640;

                  // DESKTOP LAYOUT (Menu dropdown flotante)
                  if (!isMobile) {
                    const rect = activeButton.getBoundingClientRect();
                    const menuWidth = 240;
                    const menuHeight = 380; // Altura aproximada del menú
                    const spaceRight = window.innerWidth - rect.right;
                    const spaceBottom = rect.bottom;

                    // Ajustar posición para que esté completamente visible
                    let left = rect.right + 8; // A la derecha del botón (predeterminado)
                    let bottom = window.innerHeight - rect.bottom + 8; // Justo arriba del botón

                    // Si no cabe a la derecha, ponerlo a la izquierda
                    if (spaceRight < menuWidth + 16) {
                      left = rect.left - menuWidth - 8;
                    }

                    // Asegurar que no se salga por la izquierda
                    if (left < 8) {
                      left = 8;
                    }

                    // Asegurar que no se salga por la derecha
                    if (left + menuWidth > window.innerWidth - 8) {
                      left = window.innerWidth - menuWidth - 8;
                    }

                    // Si no cabe abajo, ajustar hacia arriba
                    if (spaceBottom < menuHeight) {
                      bottom = window.innerHeight - rect.top + 8;
                    }

                    // Asegurar que no se salga por abajo
                    if (bottom < 8) {
                      bottom = 8;
                    }

                    return (
                      <>
                        <div
                          className="fixed inset-0 z-[99998]"
                          onClick={() => setShowAttachmentsMenu(false)}
                        />
                        <div
                          className="fixed bg-[#171717] border border-[#e9edef] shadow-2xl z-[99999] w-[240px] overflow-hidden"
                          style={{
                            bottom: `${bottom}px`,
                            left: `${left}px`
                          }}
                        >
                          <ul className="py-1.5 max-h-[calc(100vh-16px)] overflow-y-auto custom-scrollbar">
                            <li>
                              <button
                                onClick={() => {
                                  setShowAttachmentsMenu(false);
                                  setShowDocumentPicker(true);
                                }}
                                className="w-full px-3 py-2 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                              >
                                <div className="w-5 h-5 flex items-center justify-center text-blue-400 shrink-0">
                                  <FileText className="w-4 h-4" />
                                </div>
                                <span className="whitespace-nowrap">Documento</span>
                              </button>
                            </li>
                            <li>
                              <button
                                onClick={() => {
                                  setShowAttachmentsMenu(false);
                                  setShowMediaPicker(true);
                                }}
                                className="w-full px-3 py-2 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                              >
                                <div className="w-5 h-5 flex items-center justify-center text-purple-400 shrink-0">
                                  <Image className="w-4 h-4" />
                                </div>
                                <span className="whitespace-nowrap">Fotos y videos</span>
                              </button>
                            </li>
                            <li>
                              <button
                                onClick={() => {
                                  setShowAttachmentsMenu(false);
                                  setShowCamera(true);
                                }}
                                className="w-full px-3 py-2 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                              >
                                <div className="w-5 h-5 flex items-center justify-center text-red-400 shrink-0">
                                  <Camera className="w-4 h-4" />
                                </div>
                                <span className="whitespace-nowrap">Cámara</span>
                              </button>
                            </li>
                            <li>
                              <button
                                onClick={() => {
                                  setShowAttachmentsMenu(false);
                                  // Abrir selector de archivos de audio (NO grabar)
                                  audioFileInputRef.current?.click();
                                }}
                                className="w-full px-3 py-2 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                              >
                                <div className="w-5 h-5 flex items-center justify-center text-orange-400 shrink-0">
                                  <Headphones className="w-4 h-4" />
                                </div>
                                <span className="whitespace-nowrap">Audio</span>
                              </button>
                            </li>
                            <li>
                              <button
                                onClick={() => {
                                  setShowAttachmentsMenu(false);
                                  setShowContactPicker(true);
                                }}
                                className="w-full px-3 py-2 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                              >
                                <div className="w-5 h-5 flex items-center justify-center text-blue-300 shrink-0">
                                  <UserIcon className="w-4 h-4" />
                                </div>
                                <span className="whitespace-nowrap">Contacto</span>
                              </button>
                            </li>
                            <li>
                              <button
                                onClick={() => {
                                  setShowAttachmentsMenu(false);
                                  setShowPollCreator(true);
                                }}
                                className="w-full px-3 py-2 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                              >
                                <div className="w-5 h-5 flex items-center justify-center text-orange-400 shrink-0">
                                  <BarChart3 className="w-4 h-4" />
                                </div>
                                <span className="whitespace-nowrap">Encuesta</span>
                              </button>
                            </li>
                             <li>
                              <button
                                onClick={() => {
                                  setShowAttachmentsMenu(false);
                                  setShowCalendarScheduler(true);
                                }}
                                className="w-full px-3 py-2 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                              >
                                <div className="w-5 h-5 flex items-center justify-center text-green-400 shrink-0">
                                  <Pin className="w-4 h-4" />
                                </div>
                                <span className="whitespace-nowrap">Fijar</span>
                              </button>
                            </li>
                            <li className="border-t border-[#e9edef] my-1"></li>
                            <li>
                              <button
                                onClick={() => setShowAttachmentsMenu(false)}
                                className="w-full px-3 py-2 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                              >
                                <div className="w-5 h-5 flex items-center justify-center text-amber-600 shrink-0">
                                  <ShoppingBag className="w-4 h-4" />
                                </div>
                                <span className="whitespace-nowrap">Catálogo</span>
                              </button>
                            </li>
                            <li>
                              <button
                                onClick={() => {
                                  setShowQuickRepliesPanel(true);
                                  setShowAttachmentsMenu(false);
                                }}
                                className="w-full px-3 py-2 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                              >
                                <div className="w-5 h-5 flex items-center justify-center text-yellow-400 shrink-0">
                                  <Zap className="w-4 h-4" />
                                </div>
                                <span className="whitespace-nowrap">Respuestas rápidas</span>
                              </button>
                            </li>
                            <li>
                              <button
                                onClick={() => setShowAttachmentsMenu(false)}
                                className="w-full px-3 py-2 text-left text-[#111b21] hover:bg-[#f5f6f6] flex items-center gap-3 text-sm transition-colors"
                              >
                                <div className="w-5 h-5 flex items-center justify-center text-blue-400 shrink-0">
                                  <Receipt className="w-4 h-4" />
                                </div>
                                <span className="whitespace-nowrap">Pedido</span>
                              </button>
                            </li>
                          </ul>
                        </div>
                      </>
                    );
                  } else {
                    // MOBILE LAYOUT (Grid estilo WhatsApp bottom sheet)
                    return (
                      <>
                        {/* Overlay oscuro para fondo (móvil suele oscurecer el chat un poco) */}
                        <div
                          className="fixed inset-0 bg-transparent z-[99998]"
                          onClick={() => setShowAttachmentsMenu(false)}
                        />
                        {/* Panel de botones grid */}
                        <div
                          className="fixed bottom-[190px] left-0 right-0 bg-[#171717] border-t border-[#e9edef] p-6 shadow-2xl z-[99999] animate-in slide-in-from-bottom-5 duration-200"
                        >
                          <div className="grid grid-cols-3 gap-y-6 gap-x-2">
                            {/* Documento */}
                            <button className="flex flex-col items-center gap-2" onClick={() => { setShowAttachmentsMenu(false); setShowDocumentPicker(true); }}>
                              <div className="w-[60px] h-[60px] rounded-[18px] bg-[#7F66FF] flex items-center justify-center shadow-lg transition-transform active:scale-95">
                                <FileText className="w-7 h-7 text-[#111b21]" />
                              </div>
                              <span className="text-[12px] text-[#111b21] tracking-tight">Documento</span>
                            </button>
                            {/* Cámara */}
                            <button className="flex flex-col items-center gap-2" onClick={() => { setShowAttachmentsMenu(false); setShowCamera(true); }}>
                              <div className="w-[60px] h-[60px] rounded-[18px] bg-[#D3396D] flex items-center justify-center shadow-lg transition-transform active:scale-95">
                                <Camera className="w-7 h-7 text-[#111b21]" />
                              </div>
                              <span className="text-[12px] text-[#111b21] tracking-tight">Cámara</span>
                            </button>
                            {/* Galería */}
                            <button className="flex flex-col items-center gap-2" onClick={() => { setShowAttachmentsMenu(false); setShowMediaPicker(true); }}>
                              <div className="w-[60px] h-[60px] rounded-[18px] bg-[#0070E6] flex items-center justify-center shadow-lg transition-transform active:scale-95">
                                <Image className="w-7 h-7 text-[#111b21]" />
                              </div>
                              <span className="text-[12px] text-[#111b21] tracking-tight">Galería</span>
                            </button>
                            {/* Audio */}
                            <button className="flex flex-col items-center gap-2" onClick={() => { setShowAttachmentsMenu(false); audioFileInputRef.current?.click(); }}>
                              <div className="w-[60px] h-[60px] rounded-[18px] bg-[#E55B2B] flex items-center justify-center shadow-lg transition-transform active:scale-95">
                                <Headphones className="w-7 h-7 text-[#111b21]" />
                              </div>
                              <span className="text-[12px] text-[#111b21] tracking-tight">Audio</span>
                            </button>
                            {/* Ubicación */}
                            <button className="flex flex-col items-center gap-2" onClick={() => setShowAttachmentsMenu(false)}>
                              <div className="w-[60px] h-[60px] rounded-[18px] bg-[#009D5E] flex items-center justify-center shadow-lg transition-transform active:scale-95">
                                <MapPin className="w-7 h-7 text-[#111b21]" />
                              </div>
                              <span className="text-[12px] text-[#111b21] tracking-tight">Ubicación</span>
                            </button>
                            {/* Pago/Pedido */}
                            <button className="flex flex-col items-center gap-2" onClick={() => setShowAttachmentsMenu(false)}>
                              <div className="w-[60px] h-[60px] rounded-[18px] bg-[#00A58A] flex items-center justify-center shadow-lg transition-transform active:scale-95">
                                <Receipt className="w-7 h-7 text-[#111b21]" />
                              </div>
                              <span className="text-[12px] text-[#111b21] tracking-tight">Pedido</span>
                            </button>
                            {/* Contacto */}
                            <button className="flex flex-col items-center gap-2" onClick={() => { setShowAttachmentsMenu(false); setShowContactPicker(true); }}>
                              <div className="w-[60px] h-[60px] rounded-[18px] bg-[#0070E6] flex items-center justify-center shadow-lg transition-transform active:scale-95">
                                <UserIcon className="w-7 h-7 text-[#111b21]" />
                              </div>
                              <span className="text-[12px] text-[#111b21] tracking-tight">Contacto</span>
                            </button>
                            {/* Encuesta */}
                            <button className="flex flex-col items-center gap-2" onClick={() => { setShowAttachmentsMenu(false); setShowPollCreator(true); }}>
                              <div className="w-[60px] h-[60px] rounded-[18px] bg-[#E3A000] flex items-center justify-center shadow-lg transition-transform active:scale-95">
                                <BarChart3 className="w-7 h-7 text-[#111b21]" />
                              </div>
                              <span className="text-[12px] text-[#111b21] tracking-tight">Encuesta</span>
                            </button>
                            {/* Fijar */}
                            <button className="flex flex-col items-center gap-2" onClick={() => { setShowAttachmentsMenu(false); setShowCalendarScheduler(true); }}>
                              <div className="w-[60px] h-[60px] rounded-[18px] bg-[#009D5E] flex items-center justify-center shadow-lg transition-transform active:scale-95">
                                <Pin className="w-7 h-7 text-[#111b21]" />
                              </div>
                              <span className="text-[12px] text-[#111b21] tracking-tight">Fijar</span>
                            </button>
                            {/* Catálogo */}
                            <button className="flex flex-col items-center gap-2" onClick={() => setShowAttachmentsMenu(false)}>
                              <div className="w-[60px] h-[60px] rounded-[18px] bg-[#e67e22] flex items-center justify-center shadow-lg transition-transform active:scale-95">
                                <ShoppingBag className="w-7 h-7 text-[#111b21]" />
                              </div>
                              <span className="text-[12px] text-[#111b21] tracking-tight">Catálogo</span>
                            </button>
                            {/* Respuesta rápida */}
                            <button className="flex flex-col items-center gap-2" onClick={() => { setShowAttachmentsMenu(false); setShowQuickRepliesPanel(true); }}>
                              <div className="w-[60px] h-[60px] rounded-[18px] bg-[#f1c40f] flex items-center justify-center shadow-lg transition-transform active:scale-95">
                                <Zap className="w-7 h-7 text-gray-900" />
                              </div>
                              <span className="text-[12px] text-[#111b21] tracking-tight flex-row text-center leading-tight">Respuesta rápida</span>
                            </button>
                          </div>
                        </div>
                      </>
                    );
                  }
                })()}
                {showQuickRepliesBar && (
                <div className="bg-[#161616]/[0.69] pl-2 sm:pl-4 pr-2 sm:pr-0 py-2 border-t border-[#e9edef] text-[11px] text-[#54656f] z-10 font-bold w-full">
                  <div className="flex items-center gap-2 w-full min-w-0">
                    {/* Contenedor scrollable para botones de mensajes rápidos */}
                    {/* Móvil: 2 botones × 9 letras = 18 letras + padding + borders + gaps = ~170px */}
                    {/* Desktop: 6 botones × 9 letras = 54 letras + padding + borders + gaps = ~550px */}
                    <div
                      ref={quickRepliesScrollRef}
                      className="flex-1 min-w-0 overflow-x-auto no-scrollbar scroll-smooth quick-replies-scroll"
                      style={{
                        WebkitOverflowScrolling: 'touch',
                        cursor: isDragging ? 'grabbing' : 'grab'
                      }}
                      onMouseDown={handleMouseDown}
                      onMouseLeave={handleMouseLeave}
                    >
                      <div className="flex gap-2 whitespace-nowrap">
                        {quickReplies.map(qr => (
                          <button
                            key={qr.id}
                            onClick={() => handleQuickReplyClick(qr.message)}
                            className="shrink-0 bg-[#ffffff] px-2 sm:px-3 py-1 rounded-full border border-[#e9edef] uppercase hover:text-[#25d366] text-[10px] sm:text-[11px]"
                          >
                            {qr.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Botones fijos a la derecha */}
                    {selectedUser && (
                      <div className="flex items-center gap-2 ml-auto">
                        {/* Botón + fijo */}
                        <button
                          onClick={() => setShowQuickRepliesPanel(true)}
                          className="shrink-0 bg-[#ffffff] px-2 sm:px-3 py-1 rounded-full border border-[#e9edef] flex items-center justify-center hover:text-[#25d366]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>

                        {/* Botón BOT fijo */}
                        <button
                          onClick={() => onUpdateUser({ ...selectedUser, isBotEnabled: !selectedUser.isBotEnabled })}
                          className={`shrink-0 uppercase font-extrabold whitespace-nowrap px-1.5 sm:px-2 md:px-3 py-1 rounded-full border transition-all flex items-center gap-1 md:gap-2 ${selectedUser.isBotEnabled
                            ? 'bg-[#25d366]/20 text-[#25d366] border-[#25d366]/50 hover:bg-[#25d366]/30'
                            : 'bg-amber-500/20 text-amber-500 border-amber-500/50 hover:bg-amber-500/30'
                            }`}
                        >
                          {selectedUser.isBotEnabled ? (
                            <>
                              <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-3 md:h-3" />
                              <span className="hidden md:inline">BOT ACTIVO</span>
                            </>
                          ) : (
                            <>
                              <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-3 md:h-3" />
                              <span className="hidden md:inline">BOT PAUSADO</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                )}
              </>
            )) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center z-10 p-8 bg-[#f0f2f5] border-b-[6px] border-white">
                <img
                  src="/apli_chat.png?v=1789604000001"
                  alt="Apli Chat Logo"
                  className="w-48 h-48 object-contain mb-8 drop-shadow-sm"
                />
                <h2
                  className="text-[32px] font-sans font-bold tracking-tight mb-2 flex items-center justify-center gap-1.5 cursor-pointer select-none"
                  style={{ color: networkTitleColor }}
                  onClick={() => {
                    try {
                      window.dispatchEvent(new CustomEvent('open_network_picker'));
                    } catch { /* ignore */ }
                    setShowNetworkMenu((v) => !v);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setShowNetworkMenu((v) => !v);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Cambiar red"
                >
                  {networkLabel}
                  <ChevronDown className="w-3.5 h-3.5" style={{ color: networkTitleColor }} />
                </h2>
                <h3 className="text-[#41525d] text-[20px] font-normal mb-4">
                  {isConnected ? (botProfile?.name || networkLabel) : networkLabel}
                </h3>
                <p className="text-[#54656f] text-sm max-w-sm leading-relaxed">
                  {!isConnected
                    ? effectiveChannelConnected === null
                      ? `Verificando conexión de ${networkLabel}...`
                      : `Sin cuenta conectada. Inicia sesión en ${networkLabel} para ver tus usuarios y chats.`
                    : botProfile?.status ||
                      'Interviene conversaciones, gestiona usuarios y automatiza con IA en tiempo real.'}
                </p>
                {effectiveChannelConnected === false && (
                  <button
                    type="button"
                    className="mt-8 px-8 py-3 rounded-full font-bold text-sm text-white uppercase tracking-wide shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-transform"
                    style={{ backgroundColor: activeNetwork.brandColor }}
                    onClick={() => {
                      try {
                        window.localStorage.setItem('integrationSelectedKey', channelKey);
                        window.localStorage.setItem('settings_tab', 'integrations');
                      } catch { /* ignore */ }
                      window.dispatchEvent(
                        new CustomEvent('open_integrations_settings', {
                          detail: { selectedKey: channelKey },
                        })
                      );
                    }}
                  >
                    Conectar {networkLabel}
                  </button>
                )}
              </div>
            )}
          </>
        )}
        {/* PANEL DE PERFIL DE EMPRESA (PANEL LATERAL DERECHO COMPACTO) */}
        <div className={`absolute inset-0 z-[110] bg-[#161616] border-l border-white/5 flex flex-col transition-all duration-300 shadow-2xl ease-[cubic-bezier(0.2,0,0,1)] ${showProfileSettings ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}`}>
          {/* Cabecera del Panel (Estilo Meta - Compacto) */}
          <div className="h-[56px] shrink-0 bg-[#ffffff] flex items-center px-4 border-b border-[#e9edef] justify-between">
            <div className="flex items-center gap-4">
              <X 
                className="w-5 h-5 cursor-pointer text-[#54656f] hover:text-[#111b21] transition-colors" 
                onClick={() => setShowProfileSettings(false)}
              />
              <span className="text-[16px] font-bold text-[#111b21]">Profile info</span>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={async () => {
                  try {
                    const res = await fetch(
                      `${API_BASE_URL}/bot/profile?channel=${encodeURIComponent(channelKey)}&refresh=true`,
                      { headers: getCrmAuthHeaders(activeSlotId) }
                    );
                    if (res.ok) {
                      const data = await res.json();
                      if (String(data.channel || channelKey) !== channelKey) return;
                      setBotProfile({
                        name: data.name,
                        avatar: data.avatar,
                        status: data.about,
                        address: data.address,
                        email: data.email,
                        websites: data.websites,
                        vertical: data.vertical,
                        description: data.description
                       });
                     }
                   } catch (err) { console.error(err); }
                }}
                className="p-1.5 rounded-full hover:bg-black/5 text-[#54656f] hover:text-[#25d366] transition-all"
                title="Actualizar"
              >
                <RefreshCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#161616]">
            <div className="px-5 py-6 space-y-8">
               {/* Foto del perfil */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[#e9edef] text-[15px] font-bold">Foto del perfil</h3>
                  <button className="text-[#25d366] text-xs font-bold hover:underline">Elegir archivo</button>
                </div>
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-full overflow-hidden relative group shadow-lg">
                    <img 
                      src={botProfile?.avatar || "https://picsum.photos/seed/bot/120"} 
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                      <Camera className="w-5 h-5 text-[#111b21]" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-[#54656f] text-xs leading-tight">Se mostrará en tu perfil de empresa para todos los contactos.</p>
                  </div>
                </div>
              </section>

              <div className="h-px bg-black/5"></div>

              {/* Nombre visible */}
              <section className="space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-[#e9edef] text-[15px] font-bold">Nombre visible</h3>
                  <button className="text-[#25d366] text-xs font-bold hover:underline">Editar</button>
                </div>
                <div className="bg-[#ffffff] border border-white/5 rounded-xl p-3">
                  <span className="text-[#111b21] text-[15px] font-medium">{botProfile?.name || "Icono"}</span>
                </div>
              </section>

              <div className="h-px bg-black/5"></div>

              {/* Cuenta de empresa oficial */}
              <section className="space-y-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-[#e9edef] text-[15px] font-bold">Cuenta oficial</h3>
                  <div className="w-[14px] h-[14px] bg-[#0095f6] rounded-full flex items-center justify-center shrink-0">
                    <Check className="w-2 h-2 text-[#111b21]" strokeWidth={5} />
                  </div>
                </div>
                <p className="text-[#54656f] text-[12px] leading-snug">
                  Las cuentas oficiales tienen una marca azul que confirma su autenticidad.
                </p>
              </section>

              <div className="h-px bg-black/5"></div>

              {/* Info de la empresa Section */}
              <section className="space-y-5">
                <h3 className="text-[#e9edef] text-[15px] font-bold">Información de la empresa</h3>

                <div className="space-y-4">
                  {[
                    { label: "Categoría", value: botProfile?.vertical || "Seleccionar categoría" },
                    { label: "Descripción", value: botProfile?.description || "Ingresa la descripción" },
                    { label: "Dirección", value: botProfile?.address || "Añadir dirección" },
                    { label: "Email", value: botProfile?.email || "Añadir email" },
                    { label: "Sitio web", value: botProfile?.websites?.[0] || "Añadir sitio web" }
                  ].map((item, id) => (
                    <div key={id} className="space-y-1.5">
                      <label className="text-[10px] text-[#54656f] font-black uppercase tracking-widest">{item.label}</label>
                      <div className="bg-[#ffffff] border border-white/5 rounded-xl p-3 flex justify-between items-center group hover:border-[#25d366]/50 transition-all cursor-pointer">
                        <span className={`text-[#111b21] text-[14px] truncate flex-1 pr-2 ${item.value.includes('Ingresa') || item.value.includes('Añadir') || item.value.includes('Seleccionar') ? 'opacity-30 italic' : ''}`}>
                          {item.value}
                        </span>
                        <ChevronRight className="w-4 h-4 text-[#54656f] group-hover:text-[#25d366] transition-colors shrink-0" />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Footer - Compacto */}
              <div className="pt-4 flex flex-col gap-2">
                 <a 
                   href="https://business.facebook.com/latest/settings/whatsapp_account/" 
                   target="_blank" 
                   rel="noopener noreferrer"
                   className="bg-[#25d366] text-black w-full py-2.5 rounded-lg text-xs font-black hover:bg-[#00cc00] transition-all flex items-center justify-center gap-2 shadow-lg uppercase tracking-wider"
                 >
                   <Edit className="w-3.5 h-3.5" />
                   Editar en Business Manager
                 </a>
                 <button 
                   onClick={() => setShowProfileSettings(false)}
                   className="w-full py-2 text-[#54656f] text-[13px] font-bold hover:bg-black/5 rounded-lg transition-colors border border-white/5"
                 >
                   Cerrar panel
                 </button>
              </div>
            </div>
          </div>
        </div>
        {/* PANEL DE PEDIDOS (TABLA ESTILO GOOGLE SHEETS) */}
        <div className={`absolute inset-0 z-[111] bg-[#0b141a] border-l border-white/5 flex flex-col transition-all duration-300 shadow-2xl ease-[cubic-bezier(0.2,0,0,1)] ${showOrdersPanel ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}`}>
          {/* Cabecera del Panel */}
          <div className="h-[56px] shrink-0 bg-[#1f2c33] flex items-center px-4 border-b border-[#2a3942] justify-between">
            <div className="flex items-center gap-4">
              <X className="w-5 h-5 cursor-pointer text-[#54656f] hover:text-[#111b21] transition-colors" onClick={() => setShowOrdersPanel(false)} />
              <div className="flex items-center gap-2">
                <List className="w-4 h-4 text-[#25d366]" />
                <span className="text-[16px] font-bold text-[#111b21]">Administración de Pedidos</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
               <div className="hidden md:flex items-center bg-[#ffffff] rounded-md px-3 py-1.5 border border-[#2a3942]">
                 <Search className="w-4 h-4 text-[#54656f] mr-2" />
                 <input type="text" placeholder="Filtrar pedidos..." className="bg-transparent text-sm text-[#111b21] outline-none w-48" />
               </div>
               <button className="flex items-center gap-2 bg-[#25d366] hover:bg-[#00cc00] text-black px-4 py-1.5 rounded-md text-xs font-black transition-all shadow-[0_0_15px_rgba(0,255,0,0.2)]">
                 <Plus className="w-4 h-4" strokeWidth={3} />
                 <span>NUEVO</span>
               </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto custom-scrollbar bg-[#0b141a]">
            <div className="min-w-max">
              <table className="w-full border-collapse">
                <thead className="sticky top-0 z-30 bg-[#1f2c33]">
                  <tr className="border-b border-[#2a3942]">
                    <th className="px-4 py-3 text-[#54656f] border-r border-[#2a3942] w-12 text-center uppercase text-[10px]">#</th>
                    <th className="px-6 py-3 text-[#25d366] border-r border-[#2a3942] min-w-[200px] uppercase text-[11px] font-black tracking-widest">Nombre</th>
                    <th className="px-6 py-3 text-[#25d366] border-r border-[#2a3942] min-w-[150px] uppercase text-[11px] font-black tracking-widest">Número</th>
                    <th className="px-6 py-3 text-[#25d366] border-r border-[#2a3942] min-w-[130px] uppercase text-[11px] font-black tracking-widest">DNI</th>
                    <th className="px-6 py-3 text-[#25d366] border-r border-[#2a3942] min-w-[300px] uppercase text-[11px] font-black tracking-widest">Compra Realizada</th>
                    <th className="px-6 py-3 text-[#25d366] border-r border-[#2a3942] min-w-[140px] uppercase text-[11px] font-black tracking-widest text-center">T.Pago</th>
                    <th className="px-6 py-3 text-[#25d366] border-r border-[#2a3942] min-w-[80px] uppercase text-[11px] font-black tracking-widest text-center">%</th>
                    <th className="px-6 py-3 text-[#25d366] border-r border-[#2a3942] min-w-[140px] uppercase text-[11px] font-black tracking-widest">Etapa</th>
                    <th className="px-6 py-3 text-[#25d366] min-w-[170px] uppercase text-[11px] font-black tracking-widest text-center">Forzar etapa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2a3942]/40">
                  {[
                    { n: "Juan Alberto Perez", t: "987 654 321", d: "72839401", c: "Curso Trading Pro v2.0 - Acceso VIP", p: "YAPE", pr: 100, s: "VERIFICADO", col: "text-purple-400" },
                    { n: "Maria Garcia Ruiz", t: "912 345 678", d: "45671239", c: "Bot de Señales Anual + Consultoría", p: "TRANSF.", pr: 50, s: "PENDIENTE", col: "text-yellow-400" },
                    { n: "Carlos Daniel Lopez", t: "955 443 322", d: "1072839401", c: "E-book Estrategias Escalpado AI", p: "PAYPAL", pr: 75, s: "EN PROCESO", col: "text-blue-400" },
                    { n: "Ana Sofia Torres", t: "922 887 766", d: "87654321", c: "Soporte Técnico Premium (3 meses)", p: "PLIN", pr: 100, s: "COMPLETADO", col: "text-emerald-400" },
                  ].map((order, i) => (
                    <tr key={i} className="hover:bg-[#1f2c33]/40 transition-colors h-12">
                      <td className="px-4 py-0 text-[#54656f] border-r border-[#2a3942]/20 text-center font-mono text-[11px]">{i + 1}</td>
                      <td className="px-6 py-0 border-r border-[#2a3942]/20 text-[#111b21] font-bold text-[13px]">{order.n}</td>
                      <td className="px-6 py-0 border-r border-[#2a3942]/20 text-[#111b21] font-mono text-[13px]">{order.t}</td>
                      <td className="px-6 py-0 border-r border-[#2a3942]/20 text-[#54656f] font-mono text-[12px]">{order.d}</td>
                      <td className="px-6 py-0 border-r border-[#2a3942]/20 text-[#3b4a54] italic text-[12px] truncate max-w-[280px]">{order.c}</td>
                      <td className="px-6 py-0 border-r border-[#2a3942]/20 text-center uppercase tracking-[0.2em]">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded border border-white/5 ${order.col} bg-[#ffffff]/40 shadow-sm`}>{order.p}</span>
                      </td>
                      <td className="px-6 py-0 border-r border-[#2a3942]/20 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span className={`text-[11px] font-black ${order.pr === 100 ? 'text-[#25d366]' : 'text-[#111b21]'}`}>{order.pr}%</span>
                          <div className="w-12 h-1 bg-black/5 rounded-full overflow-hidden">
                            <div className={`h-full ${order.pr === 100 ? 'bg-[#25d366]' : 'bg-blue-400'}`} style={{ width: `${order.pr}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-0 border-r border-[#2a3942]/20">
                        <div className="flex items-center gap-2">
                           <div className={`w-1.5 h-1.5 rounded-full ${order.s === 'VERIFICADO' || order.s === 'COMPLETADO' ? 'bg-[#25d366]' : order.s === 'PENDIENTE' ? 'bg-yellow-500' : 'bg-blue-400'}`} />
                           <span className="text-[#111b21] font-black text-[10px] tracking-widest uppercase text-center">{order.s}</span>
                        </div>
                      </td>
                      <td className="px-4 py-0 text-center">
                        <button 
                          onClick={() => setForcingOrder(order)}
                          className="bg-[#25d366]/10 border border-[#25d366]/20 text-[10px] text-[#25d366] font-black rounded px-3 py-1.5 uppercase tracking-[0.2em] hover:bg-[#25d366] hover:text-black transition-all shadow-sm active:scale-95"
                        >
                          FORZAR
                        </button>
                      </td>
                    </tr>
                  ))}
                  {/* Filas vacías para el "look" de Spreadsheet */}
                  {Array.from({ length: 15 }).map((_, i) => (
                    <tr key={`empty-${i}`} className="h-10 border-b border-[#2a3942]/10 opacity-20">
                      <td className="border-r border-[#2a3942]/10" colSpan={9}></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          
          <div className="h-8 shrink-0 bg-[#1f2c33] border-t border-[#2a3942] flex items-center px-4 gap-4 text-[10px] text-[#54656f] font-black uppercase tracking-widest">
             <div className="flex items-center gap-2 text-[#25d366] cursor-pointer">
               <div className="w-3 h-3 rounded-sm bg-[#25d366]/30 border border-[#25d366]/60 flex items-center justify-center">
                 <div className="w-1.5 h-1.5 bg-[#25d366] rounded-sm" />
               </div>
               <span>Registro 2026</span>
             </div>
             <div className="w-[1px] h-3 bg-white/10" />
             <div className="flex gap-4 opacity-50"><span>Pedidos: 4</span></div>
          </div>
        </div>
      </div>

      {/* COLUMNA 3: Detalles - Full screen mobile overlay */}
      {
        showDetails && selectedUser && (
          <div className="absolute inset-0 md:relative md:w-[400px] bg-[#161616]/[0.69] border-l border-[#e9edef] flex flex-col z-[50] animate-in slide-in-from-right duration-300">
            <div className="h-[60px] px-4 flex items-center bg-[#ffffff]">
              <button onClick={() => setShowDetails(false)} className="mr-6 text-[#111b21] hover:text-[#25d366]">
                <ArrowLeft className="w-6 h-6" />
              </button>
              <span className="text-[#111b21] font-semibold">Perfil del contacto</span>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              <div className="bg-[#161616]/[0.69] py-10 flex flex-col items-center border-b border-[#222e35]">
                <img
                  src={selectedUser.avatar}
                  alt={selectedUser.name}
                  className="w-56 h-56 rounded-full mb-6 shadow-2xl object-contain cursor-zoom-in"
                  onClick={() => {
                    const src = selectedUser.avatar;
                    if (!src) return;
                    const existing = document.querySelector('[data-apli-avatar-fs]');
                    if (existing) existing.remove();
                    const overlay = document.createElement('div');
                    overlay.setAttribute('data-apli-avatar-fs', '1');
                    overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:24px;cursor:zoom-out;';
                    const photo = document.createElement('img');
                    photo.src = src;
                    photo.alt = selectedUser.name || '';
                    photo.style.cssText = 'max-width:min(92vw,900px);max-height:92vh;object-fit:contain;border-radius:12px;cursor:default;';
                    photo.addEventListener('click', (ev) => ev.stopPropagation());
                    overlay.appendChild(photo);
                    overlay.addEventListener('click', () => overlay.remove());
                    document.body.appendChild(overlay);
                  }}
                />
                <h2 className="text-[#111b21] text-2xl font-bold">{selectedUser.name}</h2>
                <p className="text-[#25d366] font-medium mt-1">{selectedUser.phone}</p>
              </div>

              <div className="p-6 bg-[#161616]/[0.69] mt-3 space-y-6">
                <div className="space-y-3">
                  <h4 className="text-[#54656f] text-xs font-extrabold uppercase tracking-widest flex items-center gap-2">
                    <Tag className="w-3.5 h-3.5" /> ETIQUETAS
                  </h4>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {selectedUser.tags.map(t => (
                      <span key={t} className="bg-[#25d366]/10 text-[#25d366] text-[11px] px-3 py-1.5 rounded-lg font-extrabold border border-[#25d366]/20">{t.toUpperCase()}</span>
                    ))}
                    <button className="bg-transparent border border-dashed border-[#e9edef] text-[#54656f] text-[11px] px-3 py-1.5 rounded-lg hover:border-[#25d366] hover:text-[#25d366] font-bold">+ AÑADIR</button>
                  </div>
                </div>

                <div className="space-y-4 border-t border-[#222e35] pt-6">
                  <h4 className="text-[#54656f] text-xs font-extrabold uppercase tracking-widest">Información CRM</h4>
                  <div className="bg-[#ffffff] p-5 rounded-2xl border border-[#e9edef]">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs text-[#54656f] font-bold">ESTADO</span>
                      <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-2 py-1 rounded font-black">{selectedUser.status}</span>
                    </div>
                    <p className="text-sm text-[#111b21] leading-relaxed italic">
                      "Interesado en planes anuales. Sugerir descuento de bienvenida."
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      }

      {/* Modal de edición/creación */}
      {
        editingQuickReply && (
          <>
            <div
              className="fixed inset-0 bg-[#161616]/[0.69]/60 z-[70]"
              onClick={() => setEditingQuickReply(null)}
            />
            <div className="fixed inset-0 flex items-center justify-center z-[71] p-4">
              <div className="bg-[#ffffff] rounded-2xl border border-[#e9edef] p-6 max-w-md w-full">
                <h3 className="text-[#111b21] font-semibold mb-4">
                  {quickReplies.find(q => q.id === editingQuickReply.id) ? 'Editar' : 'Crear'} Mensaje Rápido
                </h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-[#54656f] text-sm block">Etiqueta</label>
                      <span className={`text-xs ${editingQuickReply.label.length > 9 ? 'text-red-400' : 'text-[#111b21]/50'}`}>
                        {editingQuickReply.label.length}/9
                      </span>
                    </div>
                    <input
                      type="text"
                      value={editingQuickReply.label}
                      onChange={(e) => {
                        const value = e.target.value.slice(0, 9);
                        setEditingQuickReply({ ...editingQuickReply, label: value });
                      }}
                      maxLength={9}
                      className="w-full bg-[#161616]/[0.69] border border-[#e9edef] rounded-lg px-4 py-2 text-[#111b21] placeholder-white/50 focus:outline-none focus:border-[#25d366]"
                      placeholder="Ej: Ayuda"
                    />
                  </div>
                  <div>
                    <label className="text-[#54656f] text-sm mb-2 block">Mensaje</label>
                    <textarea
                      value={editingQuickReply.message}
                      onChange={(e) => setEditingQuickReply({ ...editingQuickReply, message: e.target.value })}
                      className="w-full bg-[#161616]/[0.69] border border-[#e9edef] rounded-lg px-4 py-2 text-[#111b21] placeholder-white/50 focus:outline-none focus:border-[#25d366] min-h-[100px]"
                      placeholder="Escribe el mensaje que se insertará en el chat..."
                    />
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => setEditingQuickReply(null)}
                      className="flex-1 bg-[#161616]/[0.69] hover:bg-[#f5f6f6] text-[#111b21] border border-[#e9edef] px-4 py-2 rounded-lg transition-all"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={() => handleSaveQuickReply(editingQuickReply)}
                      disabled={!editingQuickReply.label.trim() || !editingQuickReply.message.trim() || editingQuickReply.label.length > 9}
                      className="flex-1 bg-[#25d366] hover:bg-[#00cc00] text-black px-4 py-2 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Guardar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )
      }
      {/* Poll Creator Modal */}
      {
        showPollCreator && (
          <PollCreator
            onClose={() => setShowPollCreator(false)}
            onSend={(poll) => {
              handleSendMessage('human', 'poll', { poll });
              setShowPollCreator(false);
            }}
          />
        )
      }

      {/* Event Creator Modal */}
      {
        showEventCreator && (
          <EventCreator
            onClose={() => {
              setShowEventCreator(false);
              setInitialEventData(null);
              setEditingEvent(null);
            }}
            onSend={async (event) => {
              // Si estamos editando, actualizar el evento existente
              if (editingEvent) {
                const updatedEvents = scheduledEvents.map(e => e.id === editingEvent.id ? event : e);
                setScheduledEvents(updatedEvents);
                localStorage.setItem('scheduledEvents', JSON.stringify(updatedEvents));
                
                try {
                  await fetch(`${API_BASE_URL}/scheduled-events/${editingEvent.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', ...getCrmAuthHeaders(activeSlotId) as Record<string, string> },
                    body: JSON.stringify(event)
                  });
                } catch (err) {
                  console.error("Error updating event in DB:", err);
                }
              } else {
                // Crear nuevo evento
                const updatedEvents = [...scheduledEvents, event];
                setScheduledEvents(updatedEvents);
                localStorage.setItem('scheduledEvents', JSON.stringify(updatedEvents));
                
                try {
                  await fetch(`${API_BASE_URL}/scheduled-events`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', ...getCrmAuthHeaders(activeSlotId) as Record<string, string> },
                    body: JSON.stringify(event)
                  });
                } catch (err) {
                  console.error("Error syncing scheduled event to DB:", err);
                }
              }

              setShowEventCreator(false);
              setInitialEventData(null);
              setEditingEvent(null);
            }}
            userId={selectedUserId || undefined}
            initialData={initialEventData}
            editEvent={editingEvent}
          />
        )
      }

      {/* Document Picker */}
      {
        showDocumentPicker && (
          <DocumentPicker
            onClose={() => setShowDocumentPicker(false)}
            onSelect={(file) => {
              const url = URL.createObjectURL(file);
              handleSendMessage('human', 'document', {
                mediaUrl: url,
                mediaType: file.type,
                fileName: file.name,
                file: file
              });
              setShowDocumentPicker(false);
            }}
          />
        )
      }

      {/* Media Picker (Photos/Videos) */}
      {
        showMediaPicker && (
          <MediaPicker
            allowMultiple={true}
            onClose={() => setShowMediaPicker(false)}
            onSelect={(files) => {
              // Separar imágenes y videos
              const imageFiles = files.filter(file => file.type.startsWith('image/'));
              const videoFiles = files.filter(file => file.type.startsWith('video/'));

              // Si hay imágenes, abrir el editor con todas
              if (imageFiles.length > 0) {
                setSelectedImageFiles(imageFiles);
                setSelectedImageFile(imageFiles[0]); // Primera imagen para compatibilidad
                setShowImageEditor(true);
                setShowMediaPicker(false);
              }

              // Si hay videos, agregar a la lista existente o abrir preview
              if (videoFiles.length > 0) {
                if (showVideoPreview && selectedVideoFiles.length > 0) {
                  // Si ya hay videos, agregar los nuevos a la lista existente
                  setSelectedVideoFiles(prev => [...prev, ...videoFiles]);
                } else {
                  // Si no hay videos, abrir preview con los nuevos
                  setSelectedVideoFiles(videoFiles);
                  setShowVideoPreview(true);
                }
              }

              if (imageFiles.length === 0) {
                setShowMediaPicker(false);
              }
            }}
          />
        )
      }

      {/* Input oculto para agregar más videos directamente */}
      <input
        ref={videoFileInputRef}
        type="file"
        accept="video/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length > 0) {
            // Agregar los nuevos videos a la lista existente
            if (showVideoPreview && selectedVideoFiles.length > 0) {
              setSelectedVideoFiles(prev => [...prev, ...files]);
            } else {
              // Si no hay videos, abrir preview con los nuevos
              setSelectedVideoFiles(files);
              setShowVideoPreview(true);
            }
          }
          // Resetear el input para permitir seleccionar el mismo archivo de nuevo
          e.target.value = '';
        }}
      />

      {/* Input oculto para subir archivos de audio/música */}
      <input
        ref={audioFileInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const input = e.target as HTMLInputElement;
          const files = Array.from(input.files || []);
          if (files.length > 0 && files[0]) {
            const audioFile = files[0];
            const url = URL.createObjectURL(audioFile);
            handleSendMessage('human', 'audio', {
              mediaUrl: url,
              mediaType: audioFile.type,
              fileName: audioFile.name,
              file: audioFile
            });
          }
          // Resetear el input para permitir seleccionar el mismo archivo de nuevo
          input.value = '';
        }}
      />

      {/* Video Preview (antes de enviar) */}
      {
        showVideoPreview && selectedVideoFiles.length > 0 && (
          <VideoPreview
            videoFiles={selectedVideoFiles}
            onClose={() => {
              setShowVideoPreview(false);
              setSelectedVideoFiles([]);
            }}
            onSend={(files, message) => {
              // ✅ Enviar videos recortados al chat (WhatsApp-style)
              // IMPORTANTE: Los 'files' recibidos aquí son LOS ARCHIVOS FINALES (recortados o originales si no hubo recorte)
              // El archivo original fue descartado si hubo recorte (estilo WhatsApp)

              // ✅ VERIFICACIÓN CRÍTICA: Confirmar que estamos recibiendo los archivos recortados
              files.forEach((file, index) => {
                console.log(`📤 ChatInterface: ENVIANDO video ${index + 1} al chat:`, {
                  nombre: file.name,
                  tamaño: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
                  tipo: file.type,
                  lastModified: new Date(file.lastModified).toISOString(),
                  esInstanciaDeFile: file instanceof File,
                  tieneSize: typeof file.size === 'number',
                  tieneType: typeof file.type === 'string'
                });

                // ✅ Crear URL temporal para preview inmediato (WhatsApp-style)
                // Este blob URL será DIFERENTE al del preview del modal (normal, cada ObjectURL es único)
                // PERO el contenido del archivo debe ser el mismo (recortado)
                const previewURL = URL.createObjectURL(file);

                console.log(`🔗 ObjectURL creado para video ${index + 1}:`, previewURL);

                // ✅ Enviar mensaje al chat inmediatamente (UI instantánea)
                // El 'file' aquí es EL ARCHIVO FINAL (ya recortado si hubo trimming)
                // Este es el mismo File que viste en el preview del modal (con trimming aplicado)
                handleSendMessage('human', 'video', {
                  mediaUrl: previewURL, // ObjectURL del archivo final (recortado)
                  mediaType: file.type,
                  fileName: file.name,
                  file: file,
                  text: index === 0 ? message : '' // Solo agregar mensaje al primer video
                });

                // ✅ Nota: La limpieza de ObjectURL se hace cuando:
                // - El mensaje ya fue enviado y procesado
                // - Se cierra el chat
                // - El componente se desmonta
                // (Se maneja automáticamente por React/el navegador en la mayoría de casos)
              });

              // ✅ LIMPIAR: Descartar referencias a archivos originales (WhatsApp-style)
              // El estado selectedVideoFiles ya no se usa después de enviar
              setShowVideoPreview(false);
              setSelectedVideoFiles([]); // Limpiar referencias originales
              setShowVideoEmojiPicker(false);
            }}
            showEmojiPicker={showVideoEmojiPicker}
            setShowEmojiPicker={setShowVideoEmojiPicker}
            onAddMore={() => {
              // Abrir directamente el selector de archivos del sistema
              videoFileInputRef.current?.click();
            }}
          />
        )
      }

      {/* Image Editor */}
      {
        showImageEditor && selectedImageFile && (
          <ImageEditor
            imageFile={selectedImageFile}
            imageFiles={selectedImageFiles.length > 0 ? selectedImageFiles : undefined}
            onClose={() => {
              setShowImageEditor(false);
              setSelectedImageFile(null);
              setSelectedImageFiles([]);
            }}
            onSave={(items) => {
              // Enviar cada imagen individualmente con su texto
              if (items && items.length > 0) {
                console.log('Enviando imágenes:', items.length);

                // Obtener el usuario inicial
                const initialUser = users.find(u => u.id === selectedUserId);
                if (!initialUser) {
                  console.error('Usuario no encontrado');
                  setShowImageEditor(false);
                  setSelectedImageFile(null);
                  setSelectedImageFiles([]);
                  return;
                }

                // Enviar cada mensaje secuencialmente
                items.forEach((item, index) => {
                  setTimeout(() => {
                    const url = URL.createObjectURL(item.file);
                    handleSendMessage('human', 'image', {
                      mediaUrl: url,
                      mediaType: item.file.type,
                      fileName: item.file.name,
                      file: item.file,
                      text: item.text
                    });
                  }, index * 200); // Delay para efecto visual
                });

                // Cerrar el editor después de que todas las imágenes se hayan enviado
                setTimeout(() => {
                  setShowImageEditor(false);
                  setSelectedImageFile(null);
                  setSelectedImageFiles([]);
                }, items.length * 200 + 300);
              } else {
                setShowImageEditor(false);
                setSelectedImageFile(null);
                setSelectedImageFiles([]);
              }
            }}
          />
        )
      }

      {/* Camera Capture */}
      {
        showCamera && (
          <CameraCapture
            onClose={() => setShowCamera(false)}
            onCapture={(file) => {
              // Abrir el editor después de capturar
              setSelectedImageFile(file);
              setSelectedImageFiles([file]);
              setShowImageEditor(true);
              setShowCamera(false);
            }}
          />
        )
      }

      {/* Audio Recorder */}
      {
        showAudioRecorder && (
          <AudioRecorder
            onClose={() => setShowAudioRecorder(false)}
            onSend={(file) => {
              const url = URL.createObjectURL(file);
              handleSendMessage('human', 'audio', {
                mediaUrl: url,
                mediaType: file.type,
                fileName: file.name,
                file: file
              });
              setShowAudioRecorder(false);
            }}
          />
        )
      }

      {/* Contact Picker */}
      {
        showContactPicker && (
          <ContactPicker
            onClose={() => setShowContactPicker(false)}
            onSend={(contact) => {
              handleSendMessage('human', 'contact', { contact });
              setShowContactPicker(false);
            }}
          />
        )
      }

      {/* Full-Screen Image Viewer */}
      {
        showFullScreenViewer && selectedUser && currentMedia && (
          <div
            className="fixed inset-0 bg-[#1e1e1e] z-[200] flex flex-col"
            onClick={(e) => {
              if (showGalleryMenu) setShowGalleryMenu(false);
              if (e.target === e.currentTarget) {
                setShowFullScreenViewer(false);
              }
            }}
          >
            {/* Top Bar: Action Buttons */}
            <div className="absolute top-4 right-4 flex items-center gap-2 z-30 bg-white shadow-md px-2 md:px-4 py-2 rounded-lg">
              <button
                onClick={handleZoomOut}
                className="hidden md:flex w-10 h-10 bg-transparent hover:bg-black/5 rounded-lg flex items-center justify-center text-[#111b21] transition-colors"
                title="Alejar"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"></circle>
                  <path d="M8 11h6"></path>
                </svg>
              </button>
              <button
                onClick={handleZoomIn}
                className="hidden md:flex w-10 h-10 bg-transparent hover:bg-black/5 rounded-lg flex items-center justify-center text-[#111b21] transition-colors"
                title="Acercar"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"></circle>
                  <path d="M11 8v6"></path>
                  <path d="M8 11h6"></path>
                </svg>
              </button>
              <button
                onClick={() => {
                  setShowFullScreenViewer(false);
                }}
                className="hidden md:flex w-10 h-10 bg-transparent hover:bg-black/5 rounded-lg flex items-center justify-center text-[#111b21] transition-colors"
                title="Ir al mensaje"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                  <polyline points="9 22 9 12 15 12 15 22"></polyline>
                </svg>
              </button>
              <button
                onClick={() => { }}
                className="hidden md:flex w-10 h-10 bg-transparent hover:bg-black/5 rounded-lg flex items-center justify-center text-[#111b21] transition-colors"
                title="Responder"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 17 4 12 9 7"></polyline>
                  <path d="M20 18v-2a4 4 0 0 0-4-4H4"></path>
                </svg>
              </button>
              <button
                onClick={() => { }}
                className="w-10 h-10 bg-transparent hover:bg-black/5 rounded-lg flex items-center justify-center text-[#111b21] transition-colors"
                title="Destacar"
              >
                <Star className="w-5 h-5" />
              </button>
              <button
                onClick={() => { }}
                className="hidden md:flex w-10 h-10 bg-transparent hover:bg-black/5 rounded-lg flex items-center justify-center text-[#111b21] transition-colors"
                title="Fijar"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="19" x2="12" y2="5"></line>
                  <polyline points="5 12 12 5 19 12"></polyline>
                </svg>
              </button>
              <button
                onClick={() => { }}
                className="hidden md:flex w-10 h-10 bg-transparent hover:bg-black/5 rounded-lg flex items-center justify-center text-[#111b21] transition-colors"
                title="Reaccionar"
              >
                <Smile className="w-5 h-5" />
              </button>
              <button
                onClick={() => { }}
                className="w-10 h-10 bg-transparent hover:bg-black/5 rounded-lg flex items-center justify-center text-[#111b21] transition-colors"
                title="Reenviar"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="17 1 21 5 17 9"></polyline>
                  <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
                  <polyline points="7 23 3 19 7 15"></polyline>
                  <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
                </svg>
              </button>
              <button
                onClick={() => {
                  if (currentMedia.mediaUrl) {
                    const link = document.createElement('a');
                    link.href = currentMedia.mediaUrl;
                    link.download = currentMedia.fileName || 'media';
                    link.click();
                  }
                }}
                className="hidden md:flex w-10 h-10 bg-transparent hover:bg-black/5 rounded-lg flex items-center justify-center text-[#111b21] transition-colors"
                title="Descargar"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
              </button>
              <div className="relative">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowGalleryMenu(!showGalleryMenu);
                  }}
                  className="w-10 h-10 bg-transparent hover:bg-black/5 rounded-lg flex items-center justify-center text-[#111b21] transition-colors"
                  title="Menú"
                >
                  <MoreVertical className="w-5 h-5" />
                </button>
                {showGalleryMenu && (
                  <div className="absolute top-12 right-0 bg-[#ffffff] border border-[#e9edef] rounded-lg shadow-2xl py-2 w-48 z-[201] md:hidden">
                    <button className="w-full text-left px-4 py-3 text-[#111b21] hover:bg-black/5 text-sm" onClick={() => { setShowFullScreenViewer(false); setShowGalleryMenu(false); }}>Ir al mensaje</button>
                    <button className="w-full text-left px-4 py-3 text-[#111b21] hover:bg-black/5 text-sm" onClick={() => { setShowGalleryMenu(false); }}>Responder</button>
                    <button className="w-full text-left px-4 py-3 text-[#111b21] hover:bg-black/5 text-sm" onClick={() => { setShowGalleryMenu(false); }}>Fijar</button>
                    <button className="w-full text-left px-4 py-3 text-[#111b21] hover:bg-black/5 text-sm" onClick={() => { setShowGalleryMenu(false); }}>Reaccionar</button>
                    <button className="w-full text-left px-4 py-3 text-[#111b21] hover:bg-black/5 text-sm" onClick={() => {
                      if (currentMedia.mediaUrl) {
                        const link = document.createElement('a');
                        link.href = currentMedia.mediaUrl;
                        link.download = currentMedia.fileName || 'media';
                        link.click();
                      }
                      setShowGalleryMenu(false);
                    }}>Descargar</button>
                  </div>
                )}
              </div>
              <button
                onClick={() => setShowFullScreenViewer(false)}
                className="hidden md:flex w-10 h-10 bg-transparent hover:bg-black/5 rounded-lg flex items-center justify-center text-[#111b21] transition-colors"
                title="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Top Left: Avatar + Name (fecha abajo del media) */}
            <div className="absolute top-4 left-4 flex flex-row items-center gap-3 z-30 bg-white shadow-md px-2 md:px-4 py-2 rounded-lg">
              <button
                onClick={() => setShowFullScreenViewer(false)}
                className="md:hidden p-1 bg-transparent hover:bg-black/5 rounded-full flex items-center justify-center text-[#111b21] transition-colors"
                title="Atrás"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>

              <div className="flex shrink-0">
                {getSenderAvatar(currentMedia) ? (
                  <img
                    src={getSenderAvatar(currentMedia)!}
                    alt={getSenderName(currentMedia)}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#00a884] flex items-center justify-center">
                    <UserIcon className="w-6 h-6 text-white" />
                  </div>
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[#111b21] font-semibold text-sm truncate">{getSenderName(currentMedia)}</span>
              </div>
            </div>


            {/* Left Navigation Button */}
            {selectedMediaIndex > 0 && (
              <button
                onClick={handlePreviousMedia}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/60 backdrop-blur-sm hover:bg-black/80 rounded-full flex items-center justify-center text-[#111b21] z-30"
                title="Anterior"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
            )}

            {/* Right Navigation Button */}
            {selectedMediaIndex < mediaMessages.length - 1 && (
              <button
                onClick={handleNextMedia}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/60 backdrop-blur-sm hover:bg-black/80 rounded-full flex items-center justify-center text-[#111b21] z-30"
                title="Siguiente"
              >
                <ArrowLeft className="w-6 h-6 rotate-180" />
              </button>
            )}

            {/* Main Media Display Area */}
            <div className="flex-1 flex items-center justify-center overflow-hidden relative w-full h-full">
              {currentMedia.type === 'image' && currentMedia.mediaUrl ? (
                <div
                  className="relative w-full h-full flex items-center justify-center overflow-hidden"
                  onMouseDown={handleImageMouseDown}
                  onMouseMove={handleImageMouseMove}
                  onMouseUp={handleImageMouseUp}
                  onMouseLeave={handleImageMouseUp}
                  style={{ cursor: imageZoom > 1 ? (isDraggingImage ? 'grabbing' : 'grab') : 'default' }}
                >
                  <img
                    src={currentMedia.mediaUrl}
                    alt={currentMedia.fileName || 'Imagen'}
                    className="w-full h-full object-contain"
                    style={{
                      transform: `scale(${imageZoom}) translate(${imagePosition.x / imageZoom}px, ${imagePosition.y / imageZoom}px)`,
                      transition: isDraggingImage ? 'none' : 'transform 0.2s',
                      transformOrigin: 'center center',
                      maxWidth: '100%',
                      maxHeight: '100%'
                    }}
                    draggable={false}
                  />
                </div>
              ) : currentMedia.type === 'video' && currentMedia.mediaUrl ? (
                <video
                  src={currentMedia.mediaUrl}
                  controls
                  className="w-full h-full object-contain"
                  autoPlay
                  style={{ maxWidth: '100%', maxHeight: '100%' }}
                />
              ) : currentMedia.type === 'audio' && currentMedia.mediaUrl ? (
                <div className="flex flex-col items-center gap-4 p-8 bg-[#1f2c33] rounded-lg max-w-md">
                  <AudioPlayer
                    src={currentMedia.mediaUrl}
                    sender={currentMedia.sender}
                    userAvatar={getSenderAvatar(currentMedia)}
                  />
                </div>
              ) : null}

              {/* Texto + fecha/hora debajo del media */}
              <div className="absolute bottom-20 left-0 right-0 px-8 text-center z-20 flex flex-col items-center gap-2">
                {currentMedia.text && (
                  <div className="inline-block bg-white shadow-md px-4 py-2 rounded-lg max-w-2xl">
                    <p className="text-[#111b21] text-sm whitespace-pre-wrap">{currentMedia.text}</p>
                  </div>
                )}
                <div className="inline-block bg-white shadow-md px-3 py-1.5 rounded-lg">
                  <span className="text-[#111b21] text-xs tabular-nums">
                    {new Date(currentMedia.timestamp).toLocaleString([], {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
              </div>
            </div>

            {/* Multimedia History Gallery at Bottom - WhatsApp Style */}
            {mediaMessages.length > 0 && (
              <>
                <style>{`
                  .gallery-wrapper {
                    width: 100%;
                    background: #000;
                  }
                  .gallery {
                    display: flex;
                    flex-direction: row;
                    align-items: center;
                    gap: 8px;
                    overflow-x: auto;
                    overflow-y: hidden;
                    scroll-behavior: smooth;
                    padding: 6px 12px;
                    white-space: nowrap;
                  }
                  .gallery::-webkit-scrollbar {
                    height: 4px;
                  }
                  .gallery::-webkit-scrollbar-track {
                    background: transparent;
                  }
                  .gallery::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.25);
                    border-radius: 10px;
                  }
                  .gallery {
                    scrollbar-width: thin;
                    scrollbar-color: rgba(255, 255, 255, 0.3) transparent;
                  }
                `}</style>
                <div className="gallery-wrapper bg-black/80 backdrop-blur-sm border-t border-white/10">
                  <div
                    ref={galleryRef}
                    id="gallery"
                    role="list"
                    aria-label="Lista de archivos multimedia"
                    className="gallery"
                  >
                    {mediaMessages.map((media, index) => (
                      <div
                        key={media.id}
                        ref={(el) => {
                          galleryItemRefs.current[index] = el;
                        }}
                        role="listitem"
                        onClick={() => {
                          handleGalleryClick(index);
                        }}
                        className={`relative rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${index === selectedMediaIndex
                          ? 'border-[#00a884] ring-2 ring-[#00a884]/50'
                          : 'border-transparent hover:border-white/30'
                          }`}
                        style={{
                          width: '47.2px',
                          height: '47.2px',
                          flexShrink: 0
                        }}
                      >
                        {media.type === 'image' && media.mediaUrl ? (
                          <div
                            className="w-full h-full bg-cover bg-center"
                            style={{ backgroundImage: `url(${media.mediaUrl})` }}
                          />
                        ) : media.type === 'video' && media.mediaUrl ? (
                          <div className="w-full h-full bg-[#1f2c33] flex items-center justify-center relative">
                            <video
                              src={media.mediaUrl}
                              className="w-full h-full object-contain"
                              muted
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                              <div className="w-5 h-5 rounded-full bg-black/60 flex items-center justify-center">
                                <Play className="w-3 h-3 text-[#111b21]" fill="white" />
                              </div>
                            </div>
                          </div>
                        ) : media.type === 'audio' && media.mediaUrl ? (
                          <div className="w-full h-full bg-[#1f2c33] flex items-center justify-center">
                            <Headphones className="w-4 h-4 text-[#54656f]" />
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      {/* ✅ Modal de Confirmación de URL (Premium Style) */}
      {confirmUrl && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-[#0b141a]/95 backdrop-blur-sm"
            onClick={() => setConfirmUrl(null)}
          />
          <div className="relative bg-[#ffffff] w-full max-w-[440px] rounded-3xl shadow-2xl border border-white/5 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-8 pb-6">
              <div className="w-16 h-16 bg-[#53bdeb]/10 rounded-full flex items-center justify-center mb-6 mx-auto">
                <Globe className="w-8 h-8 text-[#53bdeb]" />
              </div>
              <h2 className="text-xl font-bold text-[#111b21] text-center mb-3">¿Abrir sitio web externo?</h2>
              <div className="bg-black/20 p-4 rounded-2xl mb-6">
                <p className="text-[#111b21]/40 text-xs uppercase tracking-wider mb-2 font-medium">Sitio de destino:</p>
                <p className="text-[#53bdeb] text-sm break-all font-mono leading-relaxed">{confirmUrl}</p>
              </div>
              <p className="text-[#54656f] text-sm text-center leading-relaxed">
                Estás a punto de abandonar el CRM para visitar un sitio externo. Asegúrate de que el enlace sea de confianza.
              </p>
            </div>

            <div className="flex flex-col gap-2 p-8 pt-0">
              <button
                onClick={() => {
                  window.open(confirmUrl, '_blank', 'noopener,noreferrer');
                  setConfirmUrl(null);
                }}
                className="w-full bg-[#00a884] hover:bg-[#008f6f] text-[#0b141a] py-4 rounded-2xl font-bold text-base transition-all active:scale-[0.98] shadow-lg"
              >
                Sí, abrir enlace
              </button>
              <button
                onClick={() => setConfirmUrl(null)}
                className="w-full bg-transparent hover:bg-black/5 text-[#54656f] py-4 rounded-2xl font-semibold text-base transition-all"
              >
                Cancelar
              </button>
            </div>

            <div className="bg-[#1c272d] px-8 py-3 flex items-center justify-center gap-2">
              <Shield className="w-3.5 h-3.5 text-[#111b21]/30" />
              <span className="text-[11px] text-[#111b21]/30 uppercase tracking-widest font-medium">Navegación Protegida</span>
            </div>
          </div>
        </div>
      )}
      {/* ⚠️ MODAL PARA FORZAR ETAPA DE PEDIDO (ADMIN INTERVENTION) */}
      {forcingOrder && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#0b141a]/95 backdrop-blur-md" onClick={() => setForcingOrder(null)} />
          <div className="relative bg-[#1f2c33] border border-white/5 rounded-[2rem] w-full max-w-[420px] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-8">
              <div className="w-16 h-16 bg-yellow-500/10 rounded-full flex items-center justify-center mb-6 mx-auto">
                <AlertTriangle className="w-8 h-8 text-yellow-500" />
              </div>
              <h2 className="text-xl font-black text-[#111b21] text-center mb-3 tracking-tight uppercase tracking-[0.1em]">Advertencia</h2>
              <p className="text-[#54656f] text-sm text-center leading-relaxed mb-8">
                Estás por cambiar manualmente la etapa del pedido de <span className="text-[#111b21] font-bold">{forcingOrder.n}</span>.
              </p>

              <div className="space-y-6">
                <div className="space-y-3">
                  <label className="text-[10px] text-[#25d366] font-black uppercase tracking-[0.2em]">Seleccionar Nueva Etapa:</label>
                  <div className="relative group">
                    <select 
                      id="force-stage-select-modal"
                      className="w-full bg-[#ffffff] border border-[#2a3942] rounded-2xl px-5 py-4 text-[#111b21] text-[15px] font-bold outline-none appearance-none focus:border-[#25d366] transition-all cursor-pointer group-hover:border-[#25d366]/40"
                      defaultValue={forcingOrder.s}
                    >
                      <option value="PENDIENTE">PENDIENTE</option>
                      <option value="VERIFICADO">VERIFICADO</option>
                      <option value="EN PROCESO">EN PROCESO</option>
                      <option value="COMPLETADO">COMPLETADO</option>
                      <option value="ANULADO">ANULADO</option>
                    </select>
                    <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#111b21]/30 pointer-events-none group-hover:text-[#25d366] transition-colors" />
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-2">
                  <button 
                    onClick={() => {
                       const select = document.getElementById('force-stage-select-modal') as HTMLSelectElement;
                       console.log('Forced stage change to:', select?.value);
                       setForcingOrder(null);
                    }}
                    className="w-full bg-[#25d366] hover:bg-[#00cc00] text-black py-4 rounded-2xl font-black text-[13px] tracking-widest transition-all active:scale-[0.98] shadow-lg shadow-[#00ff00]/10 uppercase"
                  >
                    Confirmar Cambio
                  </button>
                  <button 
                    onClick={() => setForcingOrder(null)}
                    className="w-full bg-transparent hover:bg-black/5 text-[#111b21]/40 py-4 rounded-2xl font-bold text-sm transition-all"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-[#1c272d] px-8 py-3 flex items-center justify-center gap-2">
              <Zap className="w-3.5 h-3.5 text-[#25d366] animate-pulse" />
              <span className="text-[10px] text-[#25d366] uppercase tracking-[0.2em] font-black">Intervención Administrativa</span>
            </div>
          </div>
        </div>
      )}

      {showPopupCreator && (
        <PopupCreator
          onClose={() => setShowPopupCreator(false)}
          catalogUrl={catalogPublicUrl}
          onContinue={(draft) => {
            try {
              localStorage.setItem('popup_draft', JSON.stringify(draft));
            } catch {}
            setShowPopupCreator(false);
            alert(
              `Popup configurado para:\n${draft.destinationUrl}\n\nPlantilla: ${draft.templateName}`
            );
          }}
        />
      )}

      {showSocialPublishPanel && (channelKey === 'instagram' || channelKey === 'messenger' || channelKey === 'tiktok') && (
        <SocialPublishScheduler
          channel={channelKey}
          companyId={catalogCompanyId}
          onClose={() => setShowSocialPublishPanel(false)}
        />
      )}

      {showNetworkMenu && (
        <>
          <div
            className="fixed inset-0 z-[200] bg-black/40"
            onClick={() => setShowNetworkMenu(false)}
            aria-hidden
          />
          <div
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[201] border rounded-2xl shadow-2xl min-w-[280px] max-w-[90vw] py-2 overflow-hidden"
            style={{
              backgroundColor: isLightTheme ? '#ffffff' : '#1e1e1e',
              borderColor: isLightTheme ? '#e9edef' : '#303030',
            }}
          >
            <p className="px-4 py-2 text-[11px] font-black uppercase tracking-widest text-[#8696a0]">
              Cambiar red
            </p>
            {NETWORK_CHANNELS.map((ch) => {
              const itemColor = ch.key === 'whatsapp'
                ? (isLightTheme ? '#111b21' : '#25d366')
                : ch.brandColor;
              const selected = channelKey === ch.key;
              return (
                <button
                  key={ch.key}
                  type="button"
                  onClick={() => selectNetwork(ch.key)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-[#f5f6f6] transition-colors border-l-[3px] ${
                    selected ? 'bg-[#f0f2f5]' : 'bg-transparent'
                  }`}
                  style={{
                    borderLeftColor: ch.brandColor,
                    backgroundColor: selected
                      ? (isLightTheme ? '#f0f2f5' : '#262626')
                      : undefined,
                  }}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: ch.brandColor }}
                  />
                  <span className="text-[15px] font-semibold" style={{ color: itemColor }}>
                    {ch.name}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export default ChatInterface;
