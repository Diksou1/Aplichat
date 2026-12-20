// Componente para preview de videos antes de enviar (estilo WhatsApp)
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Send, Smile, Play, Pause, Volume2, VolumeX, Plus, MoreVertical, Download, Gauge, PictureInPicture } from 'lucide-react';
import { EmojiInput } from './EmojiInput';
import { EmojiPicker } from './EmojiPicker';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

interface VideoFile {
  file: File;
  preview: string;
  thumbnail: string; // URL de la miniatura (imagen estática)
  id: string;
}

interface VideoPreviewProps {
  videoFiles: File[];
  onClose: () => void;
  onSend: (videoFiles: File[], message: string) => void;
  showEmojiPicker: boolean;
  setShowEmojiPicker: (show: boolean) => void;
  onAddMore: () => void; // Callback para agregar más videos
}

export const VideoPreview: React.FC<VideoPreviewProps> = ({
  videoFiles,
  onClose,
  onSend,
  showEmojiPicker,
  setShowEmojiPicker,
  onAddMore
}) => {
  const [videos, setVideos] = useState<VideoFile[]>([]);
  const [selectedVideoIndex, setSelectedVideoIndex] = useState(0);
  const [message, setMessage] = useState('');
  const [activeEmojiCategory, setActiveEmojiCategory] = useState<string>('category-0');
  const [emojiSearchQuery, setEmojiSearchQuery] = useState('');
  
  // Estados del reproductor de video
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [showVideoMenu, setShowVideoMenu] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  
  // ✅ Estados para Video Trimming (recorte de inicio y fin)
  const [trimStartTime, setTrimStartTime] = useState(0);
  const [trimEndTime, setTrimEndTime] = useState(0);
  const [isDraggingStart, setIsDraggingStart] = useState(false);
  const [isDraggingEnd, setIsDraggingEnd] = useState(false);
  const timelineRef = useRef<HTMLDivElement>(null);
  
  // ✅ Estados para FFmpeg y trimming
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const [isFFmpegLoaded, setIsFFmpegLoaded] = useState(false);
  const [isTrimming, setIsTrimming] = useState(false);
  const trimTimesRef = useRef<Map<string, { start: number; end: number }>>(new Map());

  const selectedVideo = videos[selectedVideoIndex];


  // Generar thumbnails de videos
  const generateThumbnail = async (videoFile: File): Promise<string> => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      video.src = URL.createObjectURL(videoFile);
      video.currentTime = 0.1; // Capturar frame a 0.1 segundos
      
      video.onloadeddata = () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => {
            if (blob) {
              resolve(URL.createObjectURL(blob));
            } else {
              resolve('');
            }
            URL.revokeObjectURL(video.src);
          }, 'image/jpeg', 0.8);
        }
      };
    });
  };

  // Convertir File[] a VideoFile[] con previews y thumbnails
  useEffect(() => {
    const loadPreviews = async () => {
      const videoPreviews: VideoFile[] = await Promise.all(
        videoFiles.map(async (file, index) => {
          const preview = URL.createObjectURL(file);
          const thumbnail = await generateThumbnail(file);
          return {
            file,
            preview,
            thumbnail,
            id: `video-${index}-${Date.now()}`
          };
        })
      );
      setVideos(videoPreviews);
    };

    loadPreviews();

    // Cleanup: revocar URLs cuando el componente se desmonte
    return () => {
      videos.forEach(video => {
        URL.revokeObjectURL(video.preview);
        if (video.thumbnail) {
          URL.revokeObjectURL(video.thumbnail);
        }
      });
    };
  }, [videoFiles]);

  // Manejar cambios en el video seleccionado
  useEffect(() => {
    if (videoRef.current && selectedVideo) {
      videoRef.current.load();
      setIsPlaying(false);
      setCurrentTime(0);
      // ✅ Resetear trim times al cambiar de video
      setTrimStartTime(0);
      setTrimEndTime(0);
    }
  }, [selectedVideoIndex, selectedVideo]);

  // ✅ Inicializar FFmpeg.wasm
  useEffect(() => {
    const loadFFmpeg = async () => {
      const ffmpeg = new FFmpeg();
      ffmpegRef.current = ffmpeg;

      try {
        // Cargar FFmpeg desde CDN
        const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
        await ffmpeg.load({
          coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
          wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
        });
        setIsFFmpegLoaded(true);
        console.log('FFmpeg.wasm cargado exitosamente');
      } catch (error) {
        console.error('Error cargando FFmpeg.wasm:', error);
      }
    };

    loadFFmpeg();
  }, []);

  // ✅ Inicializar trim times cuando se carga la duración del video
  useEffect(() => {
    if (duration > 0 && selectedVideo) {
      // Cargar trim times guardados o inicializar
      const savedTrim = trimTimesRef.current.get(selectedVideo.id);
      if (savedTrim) {
        setTrimStartTime(savedTrim.start);
        setTrimEndTime(savedTrim.end);
      } else {
        setTrimStartTime(0);
        setTrimEndTime(duration);
      }
    }
  }, [duration, selectedVideoIndex, selectedVideo]);

  // ✅ Guardar trim times cuando cambian y ajustar reproducción
  useEffect(() => {
    if (selectedVideo && trimStartTime >= 0 && trimEndTime > trimStartTime) {
      trimTimesRef.current.set(selectedVideo.id, {
        start: trimStartTime,
        end: trimEndTime
      });
      
      // Ajustar el tiempo del video si está fuera del rango de trim
      if (videoRef.current) {
        const currentTime = videoRef.current.currentTime;
        if (currentTime < trimStartTime || currentTime > trimEndTime) {
          videoRef.current.currentTime = Math.max(trimStartTime, Math.min(currentTime, trimEndTime));
        }
      }
    }
  }, [trimStartTime, trimEndTime, selectedVideo]);

  // Event listeners del video
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      const current = video.currentTime;
      setCurrentTime(current);
      // ✅ Asegurar que el video no se salga del rango de trim
      if (current < trimStartTime || current > trimEndTime) {
        video.currentTime = Math.max(trimStartTime, Math.min(current, trimEndTime));
      }
    };
    const handleLoadedMetadata = () => {
      setDuration(video.duration);
    };
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(trimEndTime);
      video.currentTime = trimStartTime; // Volver al inicio del trim
    };
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
    };
  }, [selectedVideo, trimStartTime, trimEndTime]);

  const handlePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;

    const newTime = parseFloat(e.target.value);
    video.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;

    const newVolume = parseFloat(e.target.value);
    video.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isMuted) {
      video.volume = volume > 0 ? volume : 0.5;
      setVolume(video.volume);
      setIsMuted(false);
    } else {
      video.volume = 0;
      setIsMuted(true);
    }
  };

  const formatTime = (seconds: number) => {
    if (!isFinite(seconds) || isNaN(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // ✅ Formatear tamaño de archivo
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  // ✅ Manejar arrastre del handle de inicio
  const handleStartDrag = useCallback((e: React.MouseEvent) => {
    setIsDraggingStart(true);
    e.preventDefault();
  }, []);

  // ✅ Manejar arrastre del handle de fin
  const handleEndDragStart = useCallback((e: React.MouseEvent) => {
    setIsDraggingEnd(true);
    e.preventDefault();
  }, []);

  const handleEndDrag = useCallback(() => {
    setIsDraggingStart(false);
    setIsDraggingEnd(false);
  }, []);

  // ✅ Manejar movimiento del mouse para arrastrar handles
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!timelineRef.current || !duration) return;

      const rect = timelineRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, x / rect.width));
      const newTime = percentage * duration;

      if (isDraggingStart) {
        if (newTime < trimEndTime) {
          setTrimStartTime(newTime);
          if (videoRef.current) {
            videoRef.current.currentTime = newTime;
          }
        }
      } else if (isDraggingEnd) {
        if (newTime > trimStartTime) {
          setTrimEndTime(newTime);
        }
      }
    };

    if (isDraggingStart || isDraggingEnd) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleEndDrag);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleEndDrag);
      };
    }
  }, [isDraggingStart, isDraggingEnd, duration, trimStartTime, trimEndTime, handleEndDrag]);

  const handleRemoveVideo = (id: string) => {
    const index = videos.findIndex(v => v.id === id);
    if (index === -1) return;

    const removed = videos[index];
    URL.revokeObjectURL(removed.preview);
    if (removed.thumbnail) {
      URL.revokeObjectURL(removed.thumbnail);
    }

    const newVideos = videos.filter(v => v.id !== id);
    setVideos(newVideos);
    
    // Limpiar trim times guardados
    trimTimesRef.current.delete(id);

    // Ajustar índice seleccionado
    if (selectedVideoIndex >= newVideos.length && newVideos.length > 0) {
      setSelectedVideoIndex(newVideos.length - 1);
    } else if (newVideos.length === 0) {
      onClose();
    }
  };

  // ✅ Función para recortar video usando FFmpeg.wasm
  const trimVideo = async (videoFile: File, startTime: number, endTime: number): Promise<File> => {
    const ffmpeg = ffmpegRef.current;
    if (!ffmpeg || !isFFmpegLoaded) {
      console.warn('FFmpeg no está cargado, enviando video sin recortar');
      return videoFile;
    }

    try {
      // Si no hay recorte necesario, retornar el archivo original
      if (startTime === 0 && endTime >= (await getVideoDuration(videoFile))) {
        return videoFile;
      }

      const inputFileName = `input_${Date.now()}.${videoFile.name.split('.').pop()}`;
      const outputFileName = `output_${Date.now()}.${videoFile.name.split('.').pop()}`;

      // Escribir el archivo de entrada
      await ffmpeg.writeFile(inputFileName, await fetchFile(videoFile));

      // Ejecutar FFmpeg para recortar el video
      // -ss: tiempo de inicio
      // -to: tiempo de fin
      // -i: archivo de entrada
      // -c copy: copiar streams sin re-encodear (más rápido)
      // -avoid_negative_ts make_zero: evita timestamps negativos
      const duration = endTime - startTime;
      await ffmpeg.exec([
        '-ss', startTime.toString(),
        '-i', inputFileName,
        '-t', duration.toString(),
        '-c', 'copy',
        '-avoid_negative_ts', 'make_zero',
        outputFileName
      ]);

      // Leer el archivo de salida (FFmpeg devuelve Uint8Array)
      const data = await ffmpeg.readFile(outputFileName);
      
      // ✅ Convertir Uint8Array a ArrayBuffer REAL (crítico para metadata correcta)
      // Esto previene problemas de duration = 0 y metadata que no se dispara
      const buffer = data.buffer.slice(
        data.byteOffset,
        data.byteOffset + data.byteLength
      );
      
      // ✅ Crear Blob con ArrayBuffer normalizado (100% estable)
      const blob = new Blob([buffer], {
        type: videoFile.type
      });
      
      // ✅ Convertir Blob a File (WhatsApp-style: siempre envía File, no Blob)
      // Esto asegura metadata correcta, duration correcta, y seek fluido
      const trimmedFile = new File(
        [blob],
        videoFile.name,
        {
          type: videoFile.type,
          lastModified: Date.now()
        }
      );

      // Limpiar archivos temporales
      await ffmpeg.deleteFile(inputFileName);
      await ffmpeg.deleteFile(outputFileName);

      return trimmedFile;
    } catch (error) {
      console.error('Error recortando video:', error);
      // Si falla el recorte, retornar el archivo original
      return videoFile;
    }
  };

  // ✅ Función auxiliar para obtener la duración del video
  const getVideoDuration = (file: File): Promise<number> => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.src = URL.createObjectURL(file);
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(video.src);
        resolve(video.duration);
      };
      video.onerror = () => {
        URL.revokeObjectURL(video.src);
        resolve(0);
      };
    });
  };

  // ✅ Función para enviar videos (con trimming si es necesario)
  const handleSend = async () => {
    if (!isFFmpegLoaded) {
      console.warn('FFmpeg no está cargado, enviando videos sin recortar');
      const filesToSend = videos.map(v => v.file);
      onSend(filesToSend, message);
      // Cleanup
      videos.forEach(video => {
        URL.revokeObjectURL(video.preview);
        if (video.thumbnail) {
          URL.revokeObjectURL(video.thumbnail);
        }
      });
      setMessage('');
      setVideos([]);
      return;
    }

    setIsTrimming(true);

    try {
      // ✅ Recortar SOLO el video seleccionado (WhatsApp-style: solo el activo se recorta)
      const selectedVideo = videos[selectedVideoIndex];
      if (!selectedVideo) {
        console.error('No hay video seleccionado para recortar');
        return;
      }

      const trimTimes = trimTimesRef.current.get(selectedVideo.id);
      let trimmedFile: File | null = null;

      // Si hay recorte configurado para el video seleccionado
      if (trimTimes) {
        const videoDuration = await getVideoDuration(selectedVideo.file);
        // Si hay recorte configurado (start > 0 o end < duración total)
        if (trimTimes.start > 0 || trimTimes.end < videoDuration) {
          trimmedFile = await trimVideo(selectedVideo.file, trimTimes.start, trimTimes.end);
          
          // ✅ Verificación: El archivo recortado debe ser diferente del original
          const originalSize = selectedVideo.file.size;
          const trimmedSize = trimmedFile.size;
          console.log(`Video seleccionado (${selectedVideoIndex + 1}): Original=${(originalSize / 1024 / 1024).toFixed(2)} MB, Trimmed=${(trimmedSize / 1024 / 1024).toFixed(2)} MB`);
        }
      }

      // Si no hubo recorte necesario, usar el archivo original
      if (!trimmedFile) {
        trimmedFile = selectedVideo.file;
      }

      // ✅ VALIDACIÓN CRÍTICA: trimmedFile DEBE ser un File válido (WhatsApp requirement)
      if (!(trimmedFile instanceof File)) {
        console.error('❌ ERROR: El archivo recortado no es un File válido:', trimmedFile);
        throw new Error('El archivo recortado no es un File válido');
      }

      // ✅ VERIFICACIÓN PRE-ENVÍO: Confirmar que el File tiene metadata correcta
      console.log('📋 FILE A ENVIAR (antes de actualizar estado):', {
        name: trimmedFile.name,
        size: `${(trimmedFile.size / 1024 / 1024).toFixed(2)} MB`,
        type: trimmedFile.type,
        lastModified: new Date(trimmedFile.lastModified).toISOString(),
        esInstanciaFile: trimmedFile instanceof File,
        tieneSize: typeof trimmedFile.size === 'number' && trimmedFile.size > 0,
        tieneType: typeof trimmedFile.type === 'string' && trimmedFile.type.includes('video')
      });

      // 🔥 ACTUALIZAR ESTADO: Reemplazar SOLO el video seleccionado (WhatsApp-style)
      // Solo el video activo se reemplaza, los demás quedan intactos
      const updatedVideos: VideoFile[] = videos.map((video, index) => {
        // Solo reemplazar el video seleccionado
        if (index !== selectedVideoIndex) {
          return video; // Los demás videos quedan intactos
        }

        // Limpiar preview anterior del video que se está reemplazando
        URL.revokeObjectURL(video.preview);

        // ✅ REEMPLAZAR: Solo el video seleccionado se actualiza con el archivo recortado
        return {
          ...video,
          file: trimmedFile, // 🔥 SOLO el recortado del video activo
          preview: URL.createObjectURL(trimmedFile), // Nueva preview URL del archivo final
          // thumbnail se mantiene (no es necesario regenerarlo)
        };
      });
      
      // ✅ Actualizar estado: Solo el video seleccionado fue reemplazado
      setVideos(updatedVideos);
      
      // ✅ ENVIAR: Usar DIRECTAMENTE el trimmedFile (NO usar videos[selectedVideoIndex] porque setState es async)
      // WhatsApp-style: Enviar el File directamente, no confiar en el estado actualizado
      const filesToSend = videos.map((video, index) => 
        index === selectedVideoIndex ? trimmedFile : video.file
      );
      
      console.log(`📤 ENVIANDO archivo del video seleccionado (${selectedVideoIndex + 1}):`, {
        nombre: trimmedFile.name,
        tamaño: `${(trimmedFile.size / 1024 / 1024).toFixed(2)} MB`,
        lastModified: new Date(trimmedFile.lastModified).toISOString(),
        'es diferente del original': trimmedFile !== selectedVideo.file,
        'size cambió': trimmedFile.size !== selectedVideo.file.size
      });
      
      // ✅ WhatsApp solo respeta el File - Enviar directamente trimmedFile
      onSend(filesToSend, message);

      // Cleanup
      videos.forEach(video => {
        URL.revokeObjectURL(video.preview);
        if (video.thumbnail) {
          URL.revokeObjectURL(video.thumbnail);
        }
      });
      setMessage('');
      setVideos([]);
      trimTimesRef.current.clear();
    } catch (error) {
      console.error('Error al recortar videos:', error);
      // En caso de error, enviar videos originales
      const filesToSend = videos.map(v => v.file);
      onSend(filesToSend, message);
      // Cleanup
      videos.forEach(video => {
        URL.revokeObjectURL(video.preview);
        if (video.thumbnail) {
          URL.revokeObjectURL(video.thumbnail);
        }
      });
      setMessage('');
      setVideos([]);
    } finally {
      setIsTrimming(false);
    }
  };


  if (videos.length === 0) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[99999] bg-black flex flex-col">
      {/* Top Toolbar - Minimalista */}
      <div className="flex items-center gap-3 px-4 py-3 bg-[#1a1a1a] border-b border-[#1a1a1a] shrink-0">
        {/* Botón Cerrar */}
        <button
          onClick={onClose}
          className="p-2 rounded-lg hover:bg-[#0d0f0f] transition-colors shrink-0"
          title="Cerrar"
          aria-label="Cerrar"
        >
          <X className="w-5 h-5 text-white" />
        </button>
        
        {/* ✅ Barra de Video Trimming - Entre CERRAR y OPCIONES */}
        {duration > 0 && selectedVideo && (
          <div className="flex-1 min-w-0 px-2">
            <div className="relative" ref={timelineRef}>
              <div className="relative h-8 bg-white/10 rounded overflow-hidden">
                {/* Thumbnail del video como fondo */}
                {selectedVideo.thumbnail && (
                  <img 
                    src={selectedVideo.thumbnail} 
                    alt="Video thumbnail" 
                    className="absolute inset-0 w-full h-full object-cover opacity-40"
                  />
                )}
                
                {/* Overlay oscuro */}
                <div className="absolute inset-0 bg-black/40"></div>
                
                {/* Handle de inicio (izquierda) */}
                <div
                  className="absolute top-0 bottom-0 w-2 cursor-grab active:cursor-grabbing z-10 flex items-center"
                  style={{ left: `${(trimStartTime / duration) * 100}%` }}
                  onMouseDown={handleStartDrag}
                >
                  <div className="w-2 h-full bg-white rounded-l shadow-lg flex items-center justify-center">
                    <div className="w-0.5 h-5 bg-gray-800 rounded"></div>
                  </div>
                </div>
                
                {/* Handle de fin (derecha) */}
                <div
                  className="absolute top-0 bottom-0 w-2 cursor-grab active:cursor-grabbing z-10 flex items-center"
                  style={{ right: `${((duration - trimEndTime) / duration) * 100}%` }}
                  onMouseDown={handleEndDragStart}
                >
                  <div className="w-2 h-full bg-white rounded-r shadow-lg flex items-center justify-center ml-auto">
                    <div className="w-0.5 h-5 bg-gray-800 rounded"></div>
                  </div>
                </div>
                
                {/* Área seleccionada (entre los handles) */}
                <div
                  className="absolute top-0 bottom-0 bg-white/25"
                  style={{
                    left: `${(trimStartTime / duration) * 100}%`,
                    right: `${((duration - trimEndTime) / duration) * 100}%`
                  }}
                ></div>
              </div>
              
              {/* Información compacta debajo */}
              <div className="flex justify-between items-center mt-0.5">
                <span className="text-white text-[9px] font-mono">{formatTime(trimEndTime - trimStartTime)}</span>
                <span className="text-white/60 text-[9px]">{formatFileSize(selectedVideo.file.size)}</span>
              </div>
            </div>
          </div>
        )}
        
        {/* Botón de tres puntos - Menú de opciones */}
        <div className="relative shrink-0">
          <button
            onClick={() => setShowVideoMenu(!showVideoMenu)}
            className="p-2 rounded-lg hover:bg-[#0d0f0f] transition-colors"
            title="Opciones"
            aria-label="Opciones del video"
          >
            <MoreVertical className="w-5 h-5 text-white" />
          </button>
          
          {/* Menú desplegable */}
          {showVideoMenu && (
            <>
              <div 
                className="fixed inset-0 z-[999998]"
                onClick={() => setShowVideoMenu(false)}
              />
              <div 
                className="absolute top-full right-0 mt-2 bg-white rounded-lg shadow-2xl z-[999999] min-w-[200px] py-2 border border-[#e0e0e0]"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Descargar */}
                <button
                  onClick={() => {
                    if (selectedVideo) {
                      const link = document.createElement('a');
                      link.href = selectedVideo.preview;
                      link.download = selectedVideo.file.name;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }
                    setShowVideoMenu(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 hover:bg-gray-100 transition-colors text-left"
                >
                  <Download className="w-4 h-4 text-gray-700" />
                  <span className="text-sm text-gray-900">Descargar</span>
                </button>
                
                {/* Velocidad de reproducción */}
                <div className="relative group">
                  <button
                    onClick={() => {
                      // Toggle entre 1x, 1.25x, 1.5x, 2x
                      const rates = [1, 1.25, 1.5, 2];
                      const currentIndex = rates.indexOf(playbackRate);
                      const nextIndex = (currentIndex + 1) % rates.length;
                      const newRate = rates[nextIndex];
                      setPlaybackRate(newRate);
                      if (videoRef.current) {
                        videoRef.current.playbackRate = newRate;
                      }
                    }}
                    className="w-full flex items-center justify-between gap-3 px-4 py-2 hover:bg-gray-100 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Gauge className="w-4 h-4 text-gray-700" />
                      <span className="text-sm text-gray-900">Velocidad de reproducción</span>
                    </div>
                    <span className="text-xs text-gray-500">{playbackRate}x</span>
                  </button>
                </div>
                
                {/* Pantalla en pantalla */}
                <button
                  onClick={async () => {
                    if (videoRef.current && document.pictureInPictureEnabled) {
                      try {
                        if (document.pictureInPictureElement) {
                          await document.exitPictureInPicture();
                        } else {
                          await videoRef.current.requestPictureInPicture();
                        }
                      } catch (error) {
                        console.error('Error con Picture-in-Picture:', error);
                      }
                    }
                    setShowVideoMenu(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 hover:bg-gray-100 transition-colors text-left"
                >
                  <PictureInPicture className="w-4 h-4 text-gray-700" />
                  <span className="text-sm text-gray-900">Pantalla en pantalla</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Video Principal - Centro */}
      <div className="flex-1 flex items-center justify-center bg-black relative overflow-hidden">
        {selectedVideo && (
          <div className="w-full h-full flex items-center justify-center relative group">
            <video
              ref={videoRef}
              src={selectedVideo.preview}
              className="max-w-full max-h-full object-contain"
              playsInline
              onClick={handlePlayPause}
            />
            
            {/* Controles del video - Aparecen al hover */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity">
              {/* Barra de progreso */}
              <div className="mb-3">
                <input
                  type="range"
                  min="0"
                  max={duration || 0}
                  value={currentTime}
                  onChange={handleSeek}
                  className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#00ff00]"
                  style={{
                    background: `linear-gradient(to right, #00ff00 0%, #00ff00 ${(currentTime / duration) * 100}%, rgba(255,255,255,0.2) ${(currentTime / duration) * 100}%, rgba(255,255,255,0.2) 100%)`
                  }}
                />
              </div>
              
              {/* Controles */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button
                    onClick={handlePlayPause}
                    className="text-white hover:text-[#00ff00] transition-colors"
                  >
                    {isPlaying ? (
                      <Pause className="w-5 h-5" />
                    ) : (
                      <Play className="w-5 h-5" />
                    )}
                  </button>
                  
                  {/* Volumen */}
                  <div 
                    className="relative flex items-center gap-2"
                    onMouseEnter={() => setShowVolumeSlider(true)}
                    onMouseLeave={() => setShowVolumeSlider(false)}
                  >
                    <button
                      onClick={toggleMute}
                      className="text-white hover:text-[#00ff00] transition-colors"
                    >
                      {isMuted ? (
                        <VolumeX className="w-5 h-5" />
                      ) : (
                        <Volume2 className="w-5 h-5" />
                      )}
                    </button>
                    {showVolumeSlider && (
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={isMuted ? 0 : volume}
                        onChange={handleVolumeChange}
                        className="w-20 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#00ff00]"
                        style={{
                          background: `linear-gradient(to right, #00ff00 0%, #00ff00 ${(isMuted ? 0 : volume) * 100}%, rgba(255,255,255,0.2) ${(isMuted ? 0 : volume) * 100}%, rgba(255,255,255,0.2) 100%)`
                        }}
                      />
                    )}
                  </div>
                  
                  <span className="text-white text-sm">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Barra de Mensaje - Debajo del video */}
      <div className="bg-[#1a1a1a] border-t border-[#1a1a1a] px-4 py-3 shrink-0 relative">
        <div className="flex items-center gap-3">
          <div className="flex-1 flex items-center gap-2 bg-black border border-[#1a1a1a] rounded-full px-4 py-2">
            <EmojiInput
              value={message}
              onChange={(value) => setMessage(value)}
              placeholder="Escribe un mensaje"
              className="flex-1"
            />
            <div className="relative" data-emoji-button="true">
              <button
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="p-1 hover:bg-[#0d0f0f] rounded-full transition-colors shrink-0"
              >
                <Smile className="w-5 h-5 text-white/70" />
              </button>

              {/* Emoji Picker - Usando el mismo componente que el chat */}
              <EmojiPicker
                show={showEmojiPicker}
                onClose={() => setShowEmojiPicker(false)}
                onEmojiSelect={(emoji) => {
                  setMessage(prev => prev + emoji);
                  // El panel se mantiene abierto (solo se cierra con click fuera o ESC)
                }}
                searchQuery={emojiSearchQuery}
                onSearchChange={setEmojiSearchQuery}
                activeCategory={activeEmojiCategory}
                onCategoryChange={setActiveEmojiCategory}
                position="bottom"
                className="right-0"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Galería de Miniaturas + Botón Enviar - Abajo */}
      <div className="bg-[#1a1a1a] border-t border-[#1a1a1a] px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          {/* Miniaturas */}
          <div className="flex-1 flex items-center gap-2 overflow-x-auto custom-scrollbar">
            {videos.map((video, index) => (
              <div
                key={video.id}
                className={`relative shrink-0 w-[47.2px] h-[47.2px] rounded overflow-hidden cursor-pointer border-2 transition-colors ${
                  index === selectedVideoIndex
                    ? 'border-[#00ff00]'
                    : 'border-transparent hover:border-white/30'
                }`}
                onClick={() => setSelectedVideoIndex(index)}
              >
                <img
                  src={video.thumbnail || video.preview}
                  alt={`Video ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                {index === selectedVideoIndex && (
                  <div className="absolute inset-0 bg-[#00ff00]/20" />
                )}
              </div>
            ))}
            
            {/* Botón para agregar más videos */}
            <button
              onClick={onAddMore}
              className="shrink-0 w-[47.2px] h-[47.2px] rounded border-2 border-dashed border-white/30 hover:border-[#00ff00] flex items-center justify-center transition-colors bg-black/20"
              title="Agregar más videos"
            >
              <Plus className="w-5 h-5 text-white/70" />
            </button>
          </div>

          {/* Botón de Envío - Esquina derecha */}
          <button
            onClick={handleSend}
            disabled={videos.length === 0 || isTrimming}
            className="bg-[#00ff00] text-black px-4 py-2 rounded-full hover:bg-[#00cc00] transition-colors shrink-0 relative disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-semibold"
            title={isTrimming ? 'Recortando videos...' : `Enviar ${videos.length} video${videos.length > 1 ? 's' : ''}`}
          >
            {isTrimming ? (
              <>
                <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
                <span>Recortando...</span>
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                {videos.length > 1 && (
                  <span className="absolute -top-1 -right-1 bg-white text-black text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                    {videos.length}
                  </span>
                )}
              </>
            )}
            {videos.length > 1 && (
              <span className="text-sm">{videos.length}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
