
import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  X, 
  Calendar as CalendarIcon, 
  Clock, 
  Check, 
  MoreVertical,
  Trash2,
  RefreshCw,
  MessageSquare,
  Mic,
  Video,
  ImageIcon,
  CreditCard,
  Pin
} from 'lucide-react';
import { ScheduledEvent, BotUser } from '../types';

interface SchedulerCalendarProps {
  onClose: () => void;
  onAddEvent: (initialData?: { date: string, time: string }) => void;
  onEditEvent?: (event: ScheduledEvent, chapterEvents?: ScheduledEvent[]) => void;
  events: ScheduledEvent[];
  onDeleteEvent: (id: string) => void;
  onDeleteAllEvents?: () => void;
  selectedUser: BotUser | null;
}

export const SchedulerCalendar: React.FC<SchedulerCalendarProps> = ({ 
  onClose, 
  onAddEvent, 
  onEditEvent,
  events, 
  onDeleteEvent,
  onDeleteAllEvents,
  selectedUser
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [now, setNow] = useState(new Date());
  const [view, setView] = useState<'month' | 'week' | 'day'>('week');
  const [selectedEvent, setSelectedEvent] = useState<ScheduledEvent | null>(null);
  const [selectedEventCardPos, setSelectedEventCardPos] = useState<{ left: number; top: number } | null>(null);

  // Actualizar la hora actual cada minuto para la línea roja
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const daysOfWeek = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const months = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  // Obtener días de la semana actual
  const getDaysInWeek = (date: Date) => {
    const startOfWeek = new Date(date);
    startOfWeek.setDate(date.getDate() - date.getDay());
    
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      return day;
    });
  };

  const weekDays = getDaysInWeek(currentDate);

  const prevPeriod = () => {
    const newDate = new Date(currentDate);
    if (view === 'month') newDate.setMonth(currentDate.getMonth() - 1);
    else if (view === 'week') newDate.setDate(currentDate.getDate() - 7);
    else newDate.setDate(currentDate.getDate() - 1);
    setCurrentDate(newDate);
  };

  const nextPeriod = () => {
    const newDate = new Date(currentDate);
    if (view === 'month') newDate.setMonth(currentDate.getMonth() + 1);
    else if (view === 'week') newDate.setDate(currentDate.getDate() + 7);
    else newDate.setDate(currentDate.getDate() + 1);
    setCurrentDate(newDate);
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  };

  const hours = Array.from({ length: 24 }, (_, i) => i);
  // Alto en píxeles de cada "hora" del grid (celdas)
  const HOUR_HEIGHT_PX = 96;

  // Filtrar eventos por el usuario seleccionado si existe
  const filteredEvents = selectedUser 
    ? events.filter(e => e.userId === selectedUser.id)
    : events;

  // Detecta el conjunto de "capítulos" para un evento creado en modo "Variar Capítulo".
  // Usado tanto para "Editar" como para mostrar el rótulo correcto en la carta.
  const getChapterSetEvents = (e: ScheduledEvent): ScheduledEvent[] => {
    const targetUserId = e.userId ?? null;
    const sortedByTs = [...filteredEvents].sort((a, b) => a.schedule.timestamp - b.schedule.timestamp);

    const isSameUser = (ev: ScheduledEvent) => (ev.userId ?? null) === targetUserId;
    const selRepeat = e.schedule.repeat || 'none';
    const selRepeatType = e.schedule.repeatConfig?.type || 'none';
    const selRepeatCount = e.schedule.repeatConfig?.count ?? e.schedule.repeatConfig?.total ?? 0;

    const candidatesByRepeat = sortedByTs.filter((ev) => {
      if (!isSameUser(ev)) return false;

      const evRepeat = ev.schedule.repeat || 'none';
      const evRepeatType = ev.schedule.repeatConfig?.type || 'none';
      const evRepeatCount = ev.schedule.repeatConfig?.count ?? ev.schedule.repeatConfig?.total ?? 0;

      return ev.schedule.date === e.schedule.date && evRepeat === selRepeat && evRepeatType === selRepeatType && evRepeatCount === selRepeatCount;
    });

    if (candidatesByRepeat.length > 1) return candidatesByRepeat;

    // Fallback: agrupar por cercanía temporal (cuando no tenemos datos suficientes para repetir).
    const selectedIndex = sortedByTs.findIndex((ev) => ev.id === e.id);
    if (selectedIndex < 0) return [e];

    const MAX_GAP_MS = 15 * 60 * 1000; // 15 minutos

    let start = selectedIndex;
    while (start > 0) {
      const curr = sortedByTs[start];
      const prev = sortedByTs[start - 1];
      if (curr.schedule.timestamp - prev.schedule.timestamp <= MAX_GAP_MS) start -= 1;
      else break;
    }

    let end = selectedIndex;
    while (end < sortedByTs.length - 1) {
      const curr = sortedByTs[end];
      const next = sortedByTs[end + 1];
      if (next.schedule.timestamp - curr.schedule.timestamp <= MAX_GAP_MS) end += 1;
      else break;
    }

    return sortedByTs.slice(start, end + 1).filter(isSameUser);
  };

  const closeSelectedEventCard = () => {
    setSelectedEvent(null);
    setSelectedEventCardPos(null);
  };

  const openSelectedEventCard = (event: ScheduledEvent, anchorEl: HTMLElement) => {
    if (typeof window === 'undefined') return;

    const rect = anchorEl.getBoundingClientRect();
    const CARD_WIDTH = 360;
    const MARGIN = 12;

    const idealLeft = rect.left + rect.width / 2 - CARD_WIDTH / 2;
    const left = Math.min(Math.max(idealLeft, MARGIN), window.innerWidth - CARD_WIDTH - MARGIN);
    const top = Math.min(Math.max(rect.top, MARGIN), window.innerHeight - 420);

    setSelectedEvent(event);
    setSelectedEventCardPos({ left, top });
  };

  useEffect(() => {
    if (!selectedEvent) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSelectedEventCard();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedEvent]);

  // Función para determinar si un evento cae en una fecha específica (considerando repeticiones)
  const isEventOnDate = (event: ScheduledEvent, date: Date) => {
    const repeat = event.schedule.repeat || 'none';
    const startDay = new Date(event.schedule.date + 'T00:00:00');
    const targetDay = new Date(date);
    targetDay.setHours(0, 0, 0, 0);

    if (targetDay < startDay) return false;
    if (repeat === 'none') return targetDay.getTime() === startDay.getTime();
    if (repeat === 'daily') return true;
    if (repeat === 'weekly') return targetDay.getDay() === startDay.getDay();
    if (repeat === 'monthly') return targetDay.getDate() === startDay.getDate();
    if (repeat === 'yearly') return targetDay.getDate() === startDay.getDate() && targetDay.getMonth() === startDay.getMonth();
    return false;
  };

  // Ref para el contenedor de scroll (solo vertical)
  const scrollRef = React.useRef<HTMLDivElement>(null);

  return (
    <div className="flex-1 flex flex-col bg-[#121212] h-full overflow-hidden text-white">
      {/* Header del Calendario - Diseño Ultra-Compacto para Móvil y PC */}
      <div className="h-[52px] md:h-[56px] w-full px-1 md:px-2 border-b border-white/5 flex items-center justify-start bg-[#1a1a1b] shrink-0 gap-1 md:gap-3 z-30">
        {/* GRUPO 1: Cerrar + Vistas */}
        <div className="flex items-center gap-1 md:gap-3 shrink-0">
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-white/5 rounded-full text-white/40 hover:text-red-500 transition-colors shrink-0"
            title="Cerrar"
          >
            <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
          </button>
          
          <div className="flex bg-[#252526] rounded-md p-0.5 shrink-0 shadow-inner">
            {['month', 'week', 'day'].map((v) => (
              <button 
                key={v}
                onClick={() => setView(v as any)}
                className={`px-1.5 md:px-3 py-1 rounded text-[9px] md:text-[10px] font-black uppercase transition-all ${view === v ? 'bg-[#00a884] text-white shadow-lg' : 'text-white/20 hover:text-white'}`}
              >
                {v === 'month' ? 'Mes' : v === 'week' ? 'Sem' : 'Día'}
              </button>
            ))}
          </div>

          <button 
            onClick={() => setCurrentDate(new Date())}
            className="p-1.5 bg-[#252526] rounded-md text-[#00a884] hover:bg-[#3e3e42] transition-colors shrink-0 border border-white/5"
            title="Hoy"
          >
            <CalendarIcon className="w-3.5 h-3.5 md:w-4 md:h-4" />
          </button>
        </div>

        {/* GRUPO 2: Navegador de Fecha */}
        <div className="flex items-center gap-0.5 md:gap-1 bg-[#252526] rounded-md px-1 py-0.5 md:py-1 shrink-0 shadow-inner divide-x divide-white/5">
          <button onClick={prevPeriod} className="p-0.5"><ChevronLeft className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#00a884]" /></button>
          <span className="text-[9px] md:text-xs font-black text-white/90 px-1.5 uppercase tracking-tighter">
            {view === 'month' ? `${months[currentDate.getMonth()].substring(0,3)} ${currentDate.getFullYear()}` : 
             view === 'week' ? `${weekDays[0].getDate()}-${weekDays[6].getDate()} ${months[weekDays[6].getMonth()].substring(0,3)}` :
             `${currentDate.getDate()} ${months[currentDate.getMonth()].substring(0,3)}`}
          </span>
          <button onClick={nextPeriod} className="p-0.5"><ChevronRight className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#00a884]" /></button>
        </div>

        {/* GRUPO 3: Acciones */}
        <div className="flex items-center gap-1 md:gap-2 shrink-0">
          {onDeleteAllEvents && (
            <button
              onClick={() => {
                if (confirm('¿Estás seguro de que deseas eliminar TODOS los items fijados?')) {
                  onDeleteAllEvents();
                }
              }}
              className="p-1.5 hover:bg-red-500/10 rounded-full text-red-500/30 hover:text-red-500 transition-colors shrink-0"
              title="Borrar todo"
            >
              <Trash2 className="w-4 h-4 md:w-5 md:h-5" />
            </button>
          )}

          <button 
            onClick={onAddEvent}
            className="bg-[#00a884] hover:bg-[#008f6f] text-white p-1.5 md:px-4 md:py-2 rounded-full font-black flex items-center gap-1 md:gap-2 transition-all shadow-lg hover:scale-105 active:scale-95 shrink-0"
            title="Fijar"
          >
            <Pin className="w-4 h-4 md:w-5 md:h-5 -rotate-45" />
            <span className="text-[9px] md:text-xs uppercase font-black tracking-widest hidden sm:inline">Fijar</span>
          </button>
        </div>
      </div>

      {/* Grid del Calendario - Vista Estática (Cabe todo en pantalla) */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar relative bg-[#121212]"
      >
        {/* Contenedor interno: Se ajusta al 100% del ancho disponible */}
        <div className="w-full flex flex-col h-max bg-[#121212]">
          {/* Cabecera de días sticky */}
          <div className="flex border-b border-white/5 bg-[#1a1a1b] sticky top-0 z-40">
            <div className="w-7 md:w-12 items-center justify-center border-r border-white/5 bg-[#1a1a1b] shrink-0 flex">
              <Clock className="w-3 h-3 text-white/20" />
            </div>
            <div className="flex-1 flex">
              {weekDays.map((day, i) => (
                <div key={i} className={`flex-1 w-[48px] md:min-w-[100px] py-1 md:py-2.5 flex flex-col items-center gap-0 border-r border-white/5 last:border-r-0 ${isToday(day) ? 'bg-[#00a884]/15' : ''}`}>
                  <span className="text-[6px] md:text-[8px] uppercase font-bold text-white/30 tracking-tighter">{daysOfWeek[i].substring(0,1)}</span>
                  <span className={`w-4 h-4 md:w-7 md:h-7 flex items-center justify-center rounded-full text-[8px] md:text-xs font-black transition-all ${isToday(day) ? 'bg-[#00a884] text-white' : 'text-white/60'}`}>
                    {day.getDate()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex min-h-max bg-[#121212]">
            {/* Columna de horas sticky a la izquierda */}
            <div className="w-7 md:w-12 shrink-0 border-r border-white/5 bg-[#1a1a1b] sticky left-0 z-30 shadow-xl">
              {hours.map(hour => (
                <div
                  key={hour}
                  className="border-b border-white/5 flex items-start justify-center pt-1"
                  style={{ height: `${HOUR_HEIGHT_PX}px` }}
                >
                  <span className="text-[6px] md:text-[9px] font-bold text-white/20 font-mono italic">
                    {hour === 0 ? '12A' : hour < 12 ? `${hour}A` : hour === 12 ? '12P' : `${hour - 12}P`}
                  </span>
                </div>
              ))}
            </div>

            {/* Grid de días interactivo */}
            <div className="flex-1 flex relative">
              {weekDays.map((day, dayIdx) => (
                <div key={dayIdx} className={`flex-1 w-[48px] md:min-w-[100px] border-r border-white/5 last:border-r-0 relative ${isToday(day) ? 'bg-[#00a884]/[0.02]' : ''}`}>
                  
                  {/* Línea de hora actual */}
                  {isToday(day) && (
                    <div 
                      className="absolute left-0 right-0 z-10 flex items-center pointer-events-none"
                      style={{ top: `${(now.getHours() * HOUR_HEIGHT_PX) + (now.getMinutes() / 60 * HOUR_HEIGHT_PX)}px` }}
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-red-500 -ml-[3px]"></div>
                      <div className="flex-1 h-[1px] bg-red-500 opacity-60"></div>
                    </div>
                  )}

                  {hours.map(hour => {
                    const slotDate = new Date(day);
                    slotDate.setHours(hour, 0, 0, 0);
                    const isPastSlot = slotDate.getTime() < now.getTime();
                    
                    return (
                      <div 
                        key={hour} 
                        onClick={() => {
                          if (!isPastSlot) {
                            const dateStr = day.toISOString().split('T')[0];
                            const timeStr = `${hour.toString().padStart(2, '0')}:00`;
                            onAddEvent({ date: dateStr, time: timeStr });
                          }
                        }}
                        className={`border-b border-white/5 relative group transition-colors ${
                          isPastSlot ? 'cursor-not-allowed bg-white/[0.01]' : 'cursor-pointer hover:bg-white/[0.03]'
                        }`}
                        style={{ height: `${HOUR_HEIGHT_PX}px` }}
                      >
                        {/* Eventos (apilados para que todos sean visibles) */}
                        {(() => {
                          const eventsInSlot = filteredEvents
                            .filter((event) => {
                              const baseDate = new Date(event.schedule.timestamp);
                              if (baseDate.getHours() !== hour) return false;
                              return isEventOnDate(event, day);
                            })
                            .sort((a, b) => a.schedule.timestamp - b.schedule.timestamp);

                          if (eventsInSlot.length === 0) return null;

                          const n = eventsInSlot.length;
                          const textSizeClass = n >= 9 ? 'text-[8px]' : n >= 5 ? 'text-[9px]' : 'text-[10px]';
                          // Para ahorrar espacio en el calendario solo mostramos la hora.
                          const showName = false;

                          const stackAreaPx =
                            n <= 1 ? 18 :
                            n === 2 ? 26 :
                            n === 3 ? 34 :
                            n === 4 ? 42 :
                            n === 5 ? 50 :
                            Math.floor(HOUR_HEIGHT_PX * 0.75);

                          return (
                            <div
                              className="absolute left-1 right-1 top-0 z-10 flex flex-col min-h-0"
                              style={{ height: `${stackAreaPx}px` }}
                            >
                              {eventsInSlot.map((event) => {
                            const baseDate = new Date(event.schedule.timestamp);
                            const minutes = baseDate.getMinutes();
                            const isPaused = !!event.schedule.isPaused;

                            const instanceDate = new Date(day);
                            instanceDate.setHours(hour, minutes, 0, 0);
                            const isPast = instanceDate.getTime() < now.getTime();

                            return (
                              <div
                                key={`${event.id}-${day.getTime()}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openSelectedEventCard(event, e.currentTarget);
                                }}
                                className={`flex-1 min-h-0 p-[3px] rounded border-l-4 shadow-lg cursor-pointer hover:brightness-110 transition-all overflow-hidden ${
                                      isPaused
                                        ? 'bg-yellow-500/10 border-yellow-500 text-yellow-500'
                                        : isPast
                                          ? 'bg-[#2a3942] border-white/20 opacity-50 grayscale'
                                          : 'bg-[#00a884] border-white text-white'
                                    }`}
                                title={`Ver evento: ${event.schedule.name || 'Fijado'} (${event.schedule.time})`}
                                role="button"
                              >
                                <div className={`flex flex-col ${textSizeClass} gap-0.5 h-full`}>
                                  <div className="flex items-center justify-between overflow-hidden">
                                    <span className="font-bold flex items-center gap-1 overflow-hidden">
                                      <Clock className="w-2.5 h-2.5" />
                                      <span className="truncate">{event.schedule.time}</span>
                                    </span>
                                  </div>
                                  {showName && (
                                    <span className="font-bold truncate">{event.schedule.name || 'Fijado'}</span>
                                  )}
                                </div>
                              </div>
                            );
                              })}
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Carta flotante del evento */}
      {selectedEvent && selectedEventCardPos && (
        <>
          <div
            className="fixed inset-0 z-[40]"
            onClick={closeSelectedEventCard}
          />
          <div
            className="fixed z-[41] bg-[#171717] border border-white/5 rounded-2xl shadow-2xl p-4"
            style={{
              left: `${selectedEventCardPos.left}px`,
              top: `${selectedEventCardPos.top}px`,
              width: 360,
              maxWidth: 'calc(100vw - 24px)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {(() => {
                  const chapterSet = getChapterSetEvents(selectedEvent);
                  const isVaried = chapterSet.length > 1;
                  const isRepeated = selectedEvent.schedule.repeat && selectedEvent.schedule.repeat !== 'none';

                  // Nombre del evento (opcional):
                  // 1) Primero intentamos usar el del capítulo clickeado (`selectedEvent.schedule.name`).
                  // 2) Si viene vacío, hacemos fallback buscando en el set.
                  const selectedName = (selectedEvent.schedule.name || '').trim();
                  const eventName =
                    selectedName ||
                    chapterSet
                      .map((ev) => (ev.schedule.name || '').trim())
                      .find((n) => n.length > 0) ||
                    '';

                  const baseTitle = isVaried
                    ? `Evento variado${eventName ? `: ${eventName}` : ''}`
                    : (selectedEvent.schedule.name || 'Fijado');
                  return (
                    <div className="text-white font-black text-sm truncate">
                      {baseTitle}
                      {isRepeated ? ' (repetido)' : ''}
                    </div>
                  );
                })()}
                <div className="text-white/60 text-[11px] mt-1">
                  {selectedEvent.schedule.date} - {selectedEvent.schedule.time}
                </div>
                {selectedEvent.schedule.isPaused && (
                  <div className="mt-1 inline-flex items-center gap-2 text-amber-400 text-[11px] font-bold">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Pausado
                  </div>
                )}
                <div className="mt-2 text-[11px] text-white/70">
                  {selectedEvent.schedule.repeat && selectedEvent.schedule.repeat !== 'none' ? `Repetido: ${selectedEvent.schedule.repeat}` : 'No repetido'}
                  {selectedEvent.schedule.repeatConfig && (
                    <span className="text-white/50">
                      {' '}
                      · {selectedEvent.schedule.repeatConfig.type === 'infinite' ? 'Infinito' : `Count: ${selectedEvent.schedule.repeatConfig.count ?? 0} (Total: ${selectedEvent.schedule.repeatConfig.total ?? '—'})`}
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[11px] text-white/70">
                  Estado: {selectedEvent.status}
                </div>
              </div>
              <button
                onClick={closeSelectedEventCard}
                className="p-1.5 rounded-lg hover:bg-white/5 text-white/60 hover:text-white transition-colors shrink-0"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2">
              <div className="text-[11px] uppercase tracking-widest text-white/50 font-bold">
                Contenido
              </div>

              {(() => {
                const firstText =
                  selectedEvent.content.text ||
                  selectedEvent.content.texts?.[0];

                const imagesCount = selectedEvent.content.images?.length ?? (selectedEvent.content.image ? 1 : 0);
                const videosCount = selectedEvent.content.videos?.length ?? (selectedEvent.content.video ? 1 : 0);
                const audiosCount = selectedEvent.content.audios?.length ?? (selectedEvent.content.audio ? 1 : 0);
                const docsCount = selectedEvent.content.documents?.length ?? (selectedEvent.content.document ? 1 : 0);

                return (
                  <>
                    <div className="text-white/80 text-[12px] break-words">
                      {firstText ? (
                        <>
                          <span className="text-white/60">Texto:</span> {firstText}
                        </>
                      ) : (
                        <span className="text-white/50 italic">Sin texto</span>
                      )}
                    </div>
                    <div className="text-white/60 text-[11px]">
                      Imágenes: {imagesCount} · Videos: {videosCount} · Audios: {audiosCount} · Documentos: {docsCount}
                    </div>
                    {selectedEvent.content.paymentFormat?.enabled && (
                      <div className="text-green-400 text-[11px] font-bold">
                        Pago: {selectedEvent.content.paymentFormat.data.bank} · {selectedEvent.content.paymentFormat.data.name}
                      </div>
                    )}
                    {selectedEvent.content.interactive && (
                      <div className="text-white/60 text-[11px]">
                        Interactivo: {selectedEvent.content.interactive.type}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>

            <div className="mt-4 flex items-center gap-2 justify-end">
              {onEditEvent && (
                <button
                  onClick={() => {
                    const e = selectedEvent;
                    if (!e) return;
                    const chapterEvents = getChapterSetEvents(e);

                    closeSelectedEventCard();
                    // Asegura que el modal de edición se abra después de cerrar la carta
                    setTimeout(() => onEditEvent(e, chapterEvents), 0);
                  }}
                  className="px-3 py-2 rounded-lg bg-[#2a3942] hover:bg-[#2a3a4a] text-white/90 transition-colors font-bold text-[12px] border border-white/5"
                  title="Editar"
                >
                  Editar
                </button>
              )}
              <button
                onClick={() => {
                  const e = selectedEvent;
                  closeSelectedEventCard();
                  setTimeout(() => onDeleteEvent(e.id), 0);
                }}
                className="px-3 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors font-bold text-[12px] border border-red-500/20"
                title="Eliminar"
              >
                Eliminar
              </button>
            </div>
          </div>
        </>
      )}

      {/* Footer Simple - Leyenda y Usuario */}
      <div className="h-10 px-6 bg-[#1a1a1b] border-t border-white/5 flex items-center justify-between text-[10px] uppercase font-bold tracking-widest text-white/40 shrink-0">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-[#00a884]"></div>
            <span>Envíos</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div>
            <span>Pagos</span>
          </div>
        </div>
        <div className="font-mono italic">
          {selectedUser ? `User: ${selectedUser.name}` : 'Todos los envíos'}
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #121212;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #374045;
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
};
