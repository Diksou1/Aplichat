
import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Search,
  X,
  Check,
  MoreVertical,
  Lock,
  Paperclip,
  Camera,
  Zap,
  Smile,
  Send,
  Mic,
  FileText,
  Image,
  Headphones,
  Users,
  Leaf,
  Coffee,
  MapPin,
  Activity,
  Lightbulb,
  Hash,
  Flag,
  Reply,
  Phone,
  ExternalLink,
  Pencil,
  Calendar,
  Clock,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { BotUser, ChatMessage, MessageType, WhatsAppInteractive, WhatsAppListSection, WhatsAppListRow } from '../types';
import { EmojiText } from './EmojiText';
import { EmojiInput } from './EmojiInput';
import { AudioRecorder } from './AudioRecorder';
import { MediaPicker } from './MediaPicker';
import { DocumentPicker } from './DocumentPicker';
import { CameraCapture } from './CameraCapture';
import { ImageEditor } from './ImageEditor';
import { VideoPreview } from './VideoPreview';
import { emojiCategories, emojisByCategory } from './emojiData';
import twemoji from 'twemoji';

// Componente para la cuenta regresiva del mensaje de difusión
const BroadcastTimer: React.FC<{ targetDate: Date; isSent?: boolean; onSent?: () => void }> = ({ targetDate, isSent: initialIsSent, onSent }) => {
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isSent, setIsSent] = useState(initialIsSent || false);

  useEffect(() => {
    // Si ya está marcado como enviado desde las props, no ejecutar timer
    if (initialIsSent) {
      setIsSent(true);
      setTimeLeft('ENVIADO');
      return;
    }

    const updateTimer = () => {
      const now = new Date();
      const diff = targetDate.getTime() - now.getTime();

      if (diff <= 0) {
        setIsSent(true);
        setTimeLeft('ENVIADO');
        if (onSent) onSent();
        return true;
      }

      setIsSent(false);
      const totalSeconds = Math.floor(diff / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      const timeStr = `${hours > 0 ? hours + 'h ' : ''}${minutes}m ${seconds}s`;
      setTimeLeft(`ESTE MENSAJE SE ENVIARA EN ${timeStr}`);
      return false;
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [targetDate, initialIsSent, onSent]);

  return (
    <div className={`text-[9px] font-black leading-[1.1] uppercase tracking-tighter max-w-[110px] drop-shadow-sm transition-colors duration-300 ${isSent ? 'text-[#00ff00]' : 'text-[#ff4444]'}`}>
      {timeLeft}
    </div>
  );
};

interface CampaignCreatorProps {
  users: BotUser[];
  onAddBroadcast: (broadcast: BotUser) => void;
  editingBroadcastId?: string; // Optional: if provided, we are editing this broadcast
}

export const CampaignCreator: React.FC<CampaignCreatorProps> = ({ users, onAddBroadcast, editingBroadcastId }) => {
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [messageText, setMessageText] = useState('');
  const [sentMessages, setSentMessages] = useState<ChatMessage[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showAttachmentsMenu, setShowAttachmentsMenu] = useState(false);
  const [showDocumentPicker, setShowDocumentPicker] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [showImageEditor, setShowImageEditor] = useState(false);
  const [showAudioRecorder, setShowAudioRecorder] = useState(false);
  const [showVideoPreview, setShowVideoPreview] = useState(false);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [selectedImageFiles, setSelectedImageFiles] = useState<File[]>([]);
  const [selectedVideoFiles, setSelectedVideoFiles] = useState<File[]>([]);
  const [activeEmojiCategory, setActiveEmojiCategory] = useState('category-0');
  const [emojiSearchQuery, setEmojiSearchQuery] = useState('');
  const [showAddButtonPanel, setShowAddButtonPanel] = useState(false);
  const [showCustomResponseConfig, setShowCustomResponseConfig] = useState(false);
  const [customResponseText, setCustomResponseText] = useState('');
  const [showCallButtonConfig, setShowCallButtonConfig] = useState(false);
  const [callButtonPhone, setCallButtonPhone] = useState('');
  const [callButtonCode, setCallButtonCode] = useState('');
  const [callButtonText, setCallButtonText] = useState('');
  const [showWebsiteButtonConfig, setShowWebsiteButtonConfig] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [websiteButtonText, setWebsiteButtonText] = useState('');
  const [websiteTrackingEnabled, setWebsiteTrackingEnabled] = useState(true);
  const [showQuickReplyConfig, setShowQuickReplyConfig] = useState(false);
  const [quickReplies, setQuickReplies] = useState<{ id: string; title: string }[]>([]);
  const [showListMenuConfig, setShowListMenuConfig] = useState(false);
  const [listMenuButtonText, setListMenuButtonText] = useState('');
  const [listSections, setListSections] = useState<WhatsAppListSection[]>([]);
  const [showCatalogConfig, setShowCatalogConfig] = useState(false);
  const [catalogProductId, setCatalogProductId] = useState('');
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [tempEditText, setTempEditText] = useState('');
  const [showSchedulingPanel, setShowSchedulingPanel] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + 1);
    d.setSeconds(0, 0);
    return d;
  });
  const [tempDate, setTempDate] = useState(new Date());
  const [viewMonth, setViewMonth] = useState(new Date());
  const [tempHour, setTempHour] = useState(new Date().getHours() % 12 || 12);
  const [tempMinute, setTempMinute] = useState(new Date().getMinutes());
  const [tempIsPM, setTempIsPM] = useState(new Date().getHours() >= 12);
  const [isEditingMinutes, setIsEditingMinutes] = useState(false);
  const [isDraggingClock, setIsDraggingClock] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const chatAreaRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const attachmentButtonRef = useRef<HTMLButtonElement>(null);
  const audioFileInputRef = useRef<HTMLInputElement>(null);

  const handleAudioFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('audio/')) {
      const url = URL.createObjectURL(file);
      handleSendMessage('audio', {
        mediaUrl: url,
        mediaType: file.type,
        fileName: file.name
      });
    }
    // Reset input
    if (audioFileInputRef.current) {
      audioFileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    if (editingBroadcastId) {
      const broadcastUser = users.find(u => u.id === editingBroadcastId);
      if (broadcastUser) {
        if (broadcastUser.broadcastRecipients) {
          setSelectedUserIds(broadcastUser.broadcastRecipients);
        }
        if (broadcastUser.messages) {
          setSentMessages(broadcastUser.messages);
        }
      }
    }
  }, [editingBroadcastId, users]);

  const toggleUserSelection = (userId: string) => {
    setSelectedUserIds(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const removeSelectedUser = (userId: string) => {
    setSelectedUserIds(prev => prev.filter(id => id !== userId));
  };

  const handleSendMessage = (messageType: MessageType = 'text', content?: any) => {
    if (messageType === 'text' && !messageText.trim()) return;

    const newMessage: ChatMessage = {
      id: Date.now().toString(),
      sender: 'human',
      type: messageType,
      text: messageType === 'text' ? messageText.trim() : (content?.text || undefined),
      mediaUrl: content?.mediaUrl,
      mediaType: content?.mediaType,
      fileName: content?.fileName,
      contact: content?.contact,
      poll: messageType === 'poll' ? content?.poll : undefined,
      timestamp: new Date(),
      isBroadcast: true
    };

    setSentMessages(prev => [...prev, newMessage]);
    if (messageType === 'text') {
      setMessageText('');
    }
    setShowEmojiPicker(false);

    // Scroll to bottom
    setTimeout(() => {
      if (chatAreaRef.current) {
        chatAreaRef.current.scrollTop = chatAreaRef.current.scrollHeight;
      }
    }, 100);
  };

  const handleSaveTextEdit = (messageId: string, newText: string) => {
    setSentMessages(prev => prev.map(msg => 
      msg.id === messageId ? { ...msg, text: newText } : msg
    ));
    setEditingTextId(null);
    setTempEditText('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (selectedCount >= 2 && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage('text');
    }
  };

  const formatTime = (date: Date) => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    return `${hours}:${minutes.toString().padStart(2, '0')}`;
  };

  const formatScheduledDate = (date: Date) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    let dayStr = "";
    if (date.toDateString() === today.toDateString()) {
      dayStr = "Hoy";
    } else if (date.toDateString() === tomorrow.toDateString()) {
      dayStr = "Mañana";
    } else {
      const options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };
      dayStr = date.toLocaleDateString('es-ES', options).replace('.', '');
    }

    const timeStr = date.toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
    const formattedTime = timeStr.includes('p. m.') || timeStr.includes('pm') ? timeStr.replace(/p\. m\.|pm/, 'p. m.') : timeStr.replace(/a\. m\.|am/, 'a. m.');
    return `${dayStr}, ${formattedTime}`;
  };

  const contacts = users.filter(user => !user.isBroadcast);
  const selectedUsers = contacts.filter(user => selectedUserIds.includes(user.id));
  const totalUsers = contacts.length;
  const selectedCount = selectedUserIds.length;
  const currentEditingMessage = sentMessages.find(msg => msg.id === editingMessageId);

  // Parsear emojis con twemoji cuando se abre el selector
  useEffect(() => {
    if (showEmojiPicker) {
      setTimeout(() => {
        const picker = document.querySelector('[data-emoji-picker]') as HTMLElement;
        if (picker) {
          twemoji.parse(picker, {
            folder: 'svg',
            ext: '.svg',
            className: 'emoji',
            size: 'svg'
          });
        }
      }, 100);
    }
  }, [showEmojiPicker, activeEmojiCategory]);

  return (
    <div className="campaign-root w-full h-full flex flex-col bg-black text-[#e9edef] overflow-hidden">
      {/* Main Container: Two Panels */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left Panel: Recipient Selection - Hidden if editingBroadcastId is present */}
        {!editingBroadcastId && (
          <div className={`${showMobileChat ? 'hidden md:flex' : 'flex'} w-full md:w-1/2 border-r border-[#1a1a1a] flex-col overflow-hidden bg-[#04080b]`}>
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between border-b border-[#1a1a1a] shrink-0">
              <button className="p-2 text-[#8696a0] hover:text-white transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button className="p-2 text-[#8696a0] hover:text-white transition-colors">
                <Search className="w-5 h-5" />
              </button>
            </div>

            {/* Title and Counter */}
            <div className="px-4 py-3 border-b border-[#1a1a1a] shrink-0">
              <h2 className="text-base font-semibold text-white mb-1">Selecciona los destinatarios</h2>
              <p className="text-sm text-[#8696a0]">
                {selectedCount} de {totalUsers} seleccionados
              </p>
            </div>

            {/* Selected Users - Horizontal Scroll */}
            {selectedUsers.length > 0 && (
              <div className="px-4 py-3 border-b border-[#1a1a1a] shrink-0 overflow-x-auto">
                <div className="flex gap-3">
                  {selectedUsers.map(user => (
                    <div key={user.id} className="flex-shrink-0 flex flex-col items-center w-16">
                      <div className="relative">
                        <div className="w-12 h-12 rounded-full overflow-hidden bg-[#2a3942] flex items-center justify-center">
                          {user.avatar ? (
                            <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-white text-sm font-medium">
                              {user.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => removeSelectedUser(user.id)}
                          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#202c33] border-2 border-black flex items-center justify-center text-[#8696a0] hover:text-white hover:bg-red-500 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-xs text-[#8696a0] mt-1 text-center truncate w-full">
                        {user.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* User List */}
            <div className="flex-1 overflow-y-auto">
              {contacts.map(user => {
                const isSelected = selectedUserIds.includes(user.id);
                return (
                  <div
                    key={user.id}
                    onClick={() => toggleUserSelection(user.id)}
                    className="px-4 py-3 flex items-center gap-3 hover:bg-[#0d1117] cursor-pointer transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-[#2a3942] flex items-center justify-center flex-shrink-0">
                      {user.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-white text-sm font-medium">
                          {user.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{user.name}</p>
                      {user.phone && (
                        <p className="text-xs text-[#8696a0] truncate">{user.phone}</p>
                      )}
                    </div>
                    {isSelected && (
                      <div className="w-5 h-5 rounded-full bg-[#00ff00] flex items-center justify-center flex-shrink-0">
                        <Check className="w-3 h-3 text-black" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Confirm Button */}
            {selectedCount > 0 && (
              <div className="p-4 border-t border-[#1a1a1a] shrink-0 flex justify-end">
                <button
                  onClick={() => setShowMobileChat(true)}
                  className="w-10 h-10 rounded-lg bg-[#00ff00] text-black flex items-center justify-center hover:bg-[#00cc00] transition-colors"
                >
                  <Check className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Right Panel: Messaging Area */}
        <div className={`${!editingBroadcastId && !showMobileChat ? 'hidden md:flex' : 'flex'} flex-col ${editingBroadcastId ? 'w-full' : 'w-full md:w-1/2'} overflow-hidden bg-[#0b141a] relative`}>
          {showQuickReplyConfig ? (
            <div className="flex-1 flex flex-col bg-[#0b141a] absolute inset-0 z-50 overflow-y-auto custom-scrollbar">
              {/* Header */}
              <div className="px-4 py-3 flex items-center gap-3 bg-[#0b141a] border-b border-[#1a1a1a] shrink-0">
                <button
                  onClick={() => {
                    setShowQuickReplyConfig(false);
                    setQuickReplies([]);
                  }}
                  className="p-1.5 text-white hover:bg-[#202c33] rounded-full transition-colors"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
                <h3 className="text-[17px] font-medium text-white">Botones de respuesta rápida</h3>
              </div>

              {/* Content */}
              <div className="flex-1 p-5 flex flex-col bg-[#0b141a]">
                <div className="mb-6">
                  <p className="text-[14px] text-[#8696a0] mb-4">
                    Sirven para que los clientes elijan una opción rápida. Puedes añadir hasta 3 botones.
                  </p>
                  
                  {/* Body Text (Required for Interactive) */}
                  <div className="border border-[#233138] rounded-lg p-3 bg-[#0b141a] relative min-h-[56px] flex flex-col justify-center focus-within:border-[#00a884] mb-6">
                    <label className="absolute -top-2 left-2 bg-[#0b141a] px-1 text-[12px] text-[#8696a0]">
                      Texto del cuerpo
                    </label>
                    <textarea
                      value={currentEditingMessage?.text || messageText}
                      disabled
                      className="w-full bg-transparent text-white outline-none text-[15px] resize-none opacity-70"
                      rows={2}
                    />
                  </div>

                  {/* Buttons List */}
                  <div className="flex flex-col gap-3">
                    <label className="text-[13px] text-[#00a884] font-medium px-1 uppercase tracking-wider">
                      Botones ({quickReplies.length}/3)
                    </label>
                    
                    {quickReplies.map((reply, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <div className="flex-1 border border-[#00a884] rounded-lg p-3 bg-[#0b141a] relative min-h-[56px] flex flex-col justify-center">
                          <input
                            type="text"
                            maxLength={20}
                            value={reply.title}
                            autoFocus={index === quickReplies.length - 1}
                            onChange={(e) => {
                              const newReplies = [...quickReplies];
                              newReplies[index].title = e.target.value;
                              newReplies[index].id = e.target.value.toLowerCase().replace(/\s+/g, '_');
                              setQuickReplies(newReplies);
                            }}
                            className="w-full bg-transparent text-white outline-none text-[15px]"
                            placeholder={`Botón ${index + 1}`}
                          />
                        </div>
                        <button
                          onClick={() => setQuickReplies(quickReplies.filter((_, i) => i !== index))}
                          className="p-2 text-[#f15c5c] hover:bg-white/5 rounded-full transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    ))}

                    {quickReplies.length < 3 && (
                      <button
                        onClick={() => setQuickReplies([...quickReplies, { id: '', title: '' }])}
                        className="flex items-center gap-2 text-[#00a884] font-medium text-[15px] px-2 py-1.5 hover:bg-white/5 rounded-lg transition-colors w-fit"
                      >
                        <Zap className="w-4 h-4" />
                        Añadir otro botón
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-auto pb-4 pt-6 border-t border-[#1a1a1a]">
                  <div className="flex items-center justify-between gap-4">
                    <button
                      onClick={() => {
                        setSentMessages(prev => prev.map(msg =>
                          msg.id === editingMessageId
                            ? { ...msg, interactive: undefined, isSent: false }
                            : msg
                        ));
                        setShowQuickReplyConfig(false);
                        setQuickReplies([]);
                        setEditingMessageId(null);
                      }}
                      className="text-[#f15c5c] font-medium text-[15px] hover:opacity-80 px-4"
                    >
                      Quitar todos
                    </button>
                    <button
                      onClick={() => {
                        if (quickReplies.some(r => r.title.trim().length > 0) && editingMessageId) {
                          setSentMessages(prev => prev.map(msg =>
                            msg.id === editingMessageId
                              ? { 
                                  ...msg, 
                                  interactive: { 
                                    type: 'button', 
                                    body: { text: msg.text || 'Hola 👋 ¿Qué deseas hacer?' }, 
                                    action: { 
                                      buttons: quickReplies
                                        .filter(r => r.title.trim().length > 0)
                                        .map(r => ({
                                          type: 'reply' as const,
                                          reply: { id: r.id, title: r.title.trim() }
                                        }))
                                    } 
                                  }, 
                                  isSent: false 
                                }
                              : msg
                          ));
                          setShowQuickReplyConfig(false);
                          setQuickReplies([]);
                          setEditingMessageId(null);
                          setShowAddButtonPanel(false);
                        }
                      }}
                      disabled={quickReplies.every(r => r.title.trim().length === 0)}
                      className={`flex-1 rounded-full py-3.5 font-medium transition-colors text-[15px] ${quickReplies.some(r => r.title.trim().length > 0)
                        ? 'bg-[#00a884] text-[#111b21] hover:bg-[#008f6f]'
                        : 'bg-[#233138] text-white/50 cursor-not-allowed'
                        }`}
                    >
                      Guardar botones
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {showCallButtonConfig ? (
            <div className="flex-1 flex flex-col bg-[#0b141a] absolute inset-0 z-50">
              {/* Header */}
              <div className="px-4 py-3 flex items-center gap-3 bg-[#0b141a] border-b border-[#1a1a1a] shrink-0">
                <button
                  onClick={() => setShowCallButtonConfig(false)}
                  className="p-1.5 text-white hover:bg-[#202c33] rounded-full transition-colors"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
                <h3 className="text-[17px] font-medium text-white">Botón de llamada</h3>
              </div>

              {/* Content */}
              <div className="flex-1 p-5 flex flex-col bg-[#0b141a]">
                <div className="flex gap-4 mb-4">
                  {/* Código */}
                  <div className="w-[85px] border border-[#233138] rounded-lg p-3 bg-[#0b141a] relative min-h-[56px] flex flex-col justify-center focus-within:border-[#00a884]">
                    <label className="absolute -top-2 left-2 bg-[#0b141a] px-1 text-[12px] text-[#8696a0]">
                      Codi...
                    </label>
                    <input
                      type="text"
                      value={callButtonCode}
                      onChange={(e) => setCallButtonCode(e.target.value)}
                      className="w-full bg-transparent text-white outline-none text-[15px]"
                      placeholder=""
                    />
                  </div>
                  {/* Número */}
                  <div className="flex-1 border border-[#233138] rounded-lg p-3 bg-[#0b141a] relative min-h-[56px] flex flex-col justify-center focus-within:border-[#00a884]">
                    <label className="absolute -top-2 left-2 bg-[#0b141a] px-1 text-[12px] text-[#8696a0]">
                      Número de teléfono
                    </label>
                    <input
                      type="text"
                      value={callButtonPhone}
                      onChange={(e) => setCallButtonPhone(e.target.value)}
                      className="w-full bg-transparent text-white outline-none text-[15px]"
                      placeholder=""
                    />
                  </div>
                </div>

                <div className="mt-2 mb-2">
                  <div className="border border-[#00a884] rounded-lg p-3 bg-[#0b141a] relative min-h-[56px] flex flex-col justify-center">
                    <label className="absolute -top-2 left-2 bg-[#0b141a] px-1 text-[12px] text-[#00a884]">
                      Texto del botón
                    </label>
                    <input
                      type="text"
                      maxLength={20}
                      value={callButtonText}
                      onChange={(e) => setCallButtonText(e.target.value)}
                      className="w-full bg-transparent text-white outline-none text-[15px]"
                      placeholder=""
                    />
                  </div>
                  <div className="text-[13px] text-[#8696a0] mt-1.5 px-0.5">
                    {20 - callButtonText.length} caracteres restantes
                  </div>
                </div>

                <div className="flex gap-4 mt-6">
                  <Lightbulb className="w-5 h-5 text-[#8696a0] shrink-0 mt-0.5 fill-transparent" />
                  <p className="text-[14px] leading-relaxed text-[#8696a0]">
                    Los destinatarios pueden tocar este botón para iniciar una llamada a un número. Ingresa el número y el texto para el botón, por ejemplo "Llamar para info.".
                  </p>
                </div>

                <div className="mt-auto pb-4">
                  {currentEditingMessage?.button ? (
                    <div className="flex items-center justify-between gap-4">
                      <button
                        onClick={() => {
                          setSentMessages(prev => prev.map(msg =>
                            msg.id === editingMessageId
                              ? { ...msg, button: undefined }
                              : msg
                          ));
                          setShowCallButtonConfig(false);
                          setCallButtonText('');
                          setEditingMessageId(null);
                        }}
                        className="text-[#f15c5c] font-medium text-[15px] hover:opacity-80 px-4"
                      >
                        Quitar
                      </button>
                      <button
                        onClick={() => {
                        if (callButtonText.trim().length > 0 && callButtonPhone.trim().length > 0 && editingMessageId) {
                          setSentMessages(prev => prev.map(msg =>
                            msg.id === editingMessageId
                              ? { 
                                  ...msg, 
                                  interactive: { 
                                    type: 'cta_url', // Mapeado a cta_url con tel: para mayor compatibilidad
                                    body: { text: msg.text || 'Llámanos:' }, 
                                    action: { 
                                      name: 'cta_url',
                                      parameters: { 
                                        display_text: callButtonText.trim(), 
                                        url: `tel:${callButtonCode}${callButtonPhone.trim()}` 
                                      } 
                                    } 
                                  }, 
                                  isSent: false 
                                }
                              : msg
                          ));
                          setShowCallButtonConfig(false);
                          setCallButtonText('');
                          setCallButtonPhone('');
                          setEditingMessageId(null);
                          setShowAddButtonPanel(false);
                        }
                        }}
                        disabled={callButtonText.trim().length === 0 || callButtonPhone.trim().length === 0}
                        className={`flex-1 rounded-full py-3.5 font-medium transition-colors text-[15px] ${(callButtonText.trim().length > 0 && callButtonPhone.trim().length > 0)
                          ? 'bg-white text-black hover:bg-gray-200'
                          : 'bg-[#233138] text-white/50 cursor-not-allowed'
                          }`}
                      >
                        Guardar
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        if (callButtonText.trim().length > 0 && callButtonPhone.trim().length > 0 && editingMessageId) {
                          setSentMessages(prev => prev.map(msg =>
                            msg.id === editingMessageId
                              ? { ...msg, button: { text: callButtonText.trim(), type: 'call', value: `+${callButtonCode}${callButtonPhone}` }, isSent: false }
                              : msg
                          ));
                          setShowCallButtonConfig(false);
                          setCallButtonText('');
                          setEditingMessageId(null);
                          setShowAddButtonPanel(false);
                        }
                      }}
                      disabled={callButtonText.trim().length === 0 || callButtonPhone.trim().length === 0}
                      className={`w-full rounded-full py-3.5 font-medium transition-colors text-[15px] ${(callButtonText.trim().length > 0 && callButtonPhone.trim().length > 0)
                        ? 'bg-white text-black hover:bg-gray-200'
                        : 'bg-[#233138] text-white/50 cursor-not-allowed'
                        }`}
                    >
                      Añadir al borrador
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {showWebsiteButtonConfig ? (
            <div className="flex-1 flex flex-col bg-[#0b141a] absolute inset-0 z-50">
              {/* Header */}
              <div className="px-4 py-3 flex items-center gap-3 bg-[#0b141a] border-b border-[#1a1a1a] shrink-0">
                <button
                  onClick={() => setShowWebsiteButtonConfig(false)}
                  className="p-1.5 text-white hover:bg-[#202c33] rounded-full transition-colors"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
                <h3 className="text-[17px] font-medium text-white">Botón de sitio web</h3>
              </div>

              {/* Content */}
              <div className="flex-1 p-5 flex flex-col bg-[#0b141a] overflow-y-auto custom-scrollbar">
                <div className="mt-2 mb-4">
                  <div className="border border-[#233138] rounded-lg p-3 bg-[#0b141a] relative min-h-[56px] flex flex-col justify-center focus-within:border-[#00a884]">
                    <label className="absolute -top-2 left-2 bg-[#0b141a] px-1 text-[12px] text-[#8696a0]">
                      URL del sitio web
                    </label>
                    <input
                      type="text"
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      className="w-full bg-transparent text-white outline-none text-[15px]"
                      placeholder=""
                    />
                  </div>
                </div>

                <div className="mt-2 mb-2">
                  <div className="border border-[#00a884] rounded-lg p-3 bg-[#0b141a] relative min-h-[56px] flex flex-col justify-center">
                    <label className="absolute -top-2 left-2 bg-[#0b141a] px-1 text-[12px] text-[#00a884]">
                      Texto del botón
                    </label>
                    <input
                      type="text"
                      maxLength={20}
                      value={websiteButtonText}
                      onChange={(e) => setWebsiteButtonText(e.target.value)}
                      className="w-full bg-transparent text-white outline-none text-[15px]"
                      placeholder=""
                    />
                  </div>
                  <div className="text-[13px] text-[#8696a0] mt-1.5 px-0.5">
                    {20 - websiteButtonText.length} caracteres restantes
                  </div>
                </div>

                <div className="flex gap-4 mt-6">
                  <Lightbulb className="w-5 h-5 text-[#8696a0] shrink-0 mt-0.5 fill-transparent" />
                  <p className="text-[14px] leading-relaxed text-[#8696a0]">
                    Los destinatarios pueden tocar este botón para abrir un sitio web desde tu mensaje. Ingresa la dirección del sitio y el texto para el botón, por ejemplo, "Visitar sitio web".
                  </p>
                </div>

                <div className="mt-8 flex items-start gap-3">
                  <div
                    onClick={() => setWebsiteTrackingEnabled(!websiteTrackingEnabled)}
                    className={`mt-1 w-5 h-5 rounded border flex items-center justify-center cursor-pointer transition-colors ${websiteTrackingEnabled ? 'bg-[#00a884] border-[#00a884]' : 'border-[#8696a0]'
                      }`}
                  >
                    {websiteTrackingEnabled && <Check className="w-3.5 h-3.5 text-[#111b21]" />}
                  </div>
                  <p className="text-[13px] leading-tight text-[#8696a0]">
                    Permitir que Meta utilice el seguimiento de enlaces para informar los clics en el sitio web de este mensaje. Si no se marca esta opción, no se contarán ni mostrarán los clics en el sitio web.
                  </p>
                </div>

                <div className="mt-auto pb-4 pt-4">
                  {currentEditingMessage?.button ? (
                    <div className="flex items-center justify-between gap-4">
                      <button
                        onClick={() => {
                          setSentMessages(prev => prev.map(msg =>
                            msg.id === editingMessageId
                              ? { ...msg, button: undefined, isSent: false }
                              : msg
                          ));
                          setShowWebsiteButtonConfig(false);
                          setWebsiteButtonText('');
                          setEditingMessageId(null);
                        }}
                        className="text-[#f15c5c] font-medium text-[15px] hover:opacity-80 px-4"
                      >
                        Quitar
                      </button>
                      <button
                        onClick={() => {
                          if (websiteButtonText.trim().length > 0 && websiteUrl.trim().length > 0 && editingMessageId) {
                            setSentMessages(prev => prev.map(msg =>
                              msg.id === editingMessageId
                                ? { 
                                    ...msg, 
                                    interactive: {
                                      type: 'cta_url',
                                      body: { text: msg.text || 'Visita nuestro sitio:' },
                                      action: {
                                        name: 'cta_url',
                                        parameters: {
                                          display_text: websiteButtonText.trim(),
                                          url: websiteUrl.trim()
                                        }
                                      }
                                    },
                                    isSent: false 
                                  }
                                : msg
                            ));
                            setShowWebsiteButtonConfig(false);
                            setWebsiteButtonText('');
                            setEditingMessageId(null);
                            setShowAddButtonPanel(false);
                          }
                        }}
                        disabled={websiteButtonText.trim().length === 0 || websiteUrl.trim().length === 0}
                        className={`flex-1 rounded-full py-3.5 font-medium transition-colors text-[15px] ${(websiteButtonText.trim().length > 0 && websiteUrl.trim().length > 0)
                          ? 'bg-white text-black hover:bg-gray-200'
                          : 'bg-[#233138] text-white/50 cursor-not-allowed'
                          }`}
                      >
                        Guardar
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        if (websiteButtonText.trim().length > 0 && websiteUrl.trim().length > 0 && editingMessageId) {
                          setSentMessages(prev => prev.map(msg =>
                            msg.id === editingMessageId
                                ? { 
                                    ...msg, 
                                    interactive: {
                                      type: 'cta_url',
                                      body: { text: msg.text || 'Visita nuestro sitio:' },
                                      action: {
                                        name: 'cta_url',
                                        parameters: {
                                          display_text: websiteButtonText.trim(),
                                          url: websiteUrl.trim()
                                        }
                                      }
                                    },
                                    isSent: false 
                                  }
                              : msg
                          ));
                          setShowWebsiteButtonConfig(false);
                          setWebsiteButtonText('');
                          setEditingMessageId(null);
                          setShowAddButtonPanel(false);
                        }
                      }}
                      disabled={websiteButtonText.trim().length === 0 || websiteUrl.trim().length === 0}
                      className={`w-full rounded-full py-3.5 font-medium transition-colors text-[15px] ${(websiteButtonText.trim().length > 0 && websiteUrl.trim().length > 0)
                        ? 'bg-white text-black hover:bg-gray-200'
                        : 'bg-[#233138] text-white/50 cursor-not-allowed'
                        }`}
                    >
                      Añadir al borrador
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {showListMenuConfig ? (
            <div className="flex-1 flex flex-col bg-[#0b141a] absolute inset-0 z-50 overflow-y-auto custom-scrollbar">
              {/* Header */}
              <div className="px-4 py-3 flex items-center gap-3 bg-[#0b141a] border-b border-[#1a1a1a] shrink-0">
                <button
                  onClick={() => setShowListMenuConfig(false)}
                  className="p-1.5 text-white hover:bg-[#202c33] rounded-full transition-colors"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
                <h3 className="text-[17px] font-medium text-white">Configurar menú de lista</h3>
              </div>

              {/* Content */}
              <div className="flex-1 p-5 flex flex-col bg-[#0b141a]">
                <div className="mb-6">
                  <p className="text-[14px] text-[#8696a0] mb-4 leading-relaxed">
                    Un menú de lista permite a los clientes seleccionar una opción de una lista estructurada.
                  </p>
                  
                  {/* List Button Text */}
                  <div className="border border-[#233138] rounded-lg p-3 bg-[#0b141a] relative min-h-[56px] flex flex-col justify-center focus-within:border-[#00a884] mb-6">
                    <label className="absolute -top-2 left-2 bg-[#0b141a] px-1 text-[12px] text-[#00a884]">
                      Texto del botón de apertura
                    </label>
                    <input
                      type="text"
                      maxLength={20}
                      value={listMenuButtonText}
                      onChange={(e) => setListMenuButtonText(e.target.value)}
                      className="w-full bg-transparent text-white outline-none text-[15px]"
                      placeholder="Ej: Ver opciones"
                    />
                  </div>

                  {/* Sections List */}
                  <div className="flex flex-col gap-6">
                    <div className="flex items-center justify-between px-1">
                      <label className="text-[13px] text-[#00a884] font-medium uppercase tracking-wider">
                        Secciones ({listSections.length}/10)
                      </label>
                      <button
                        onClick={() => setListSections([...listSections, { title: '', rows: [{ id: `row_${Date.now()}`, title: '' }] }])}
                        disabled={listSections.length >= 10}
                        className="text-[13px] text-white flex items-center gap-1.5 hover:bg-white/5 px-2 py-1 rounded transition-colors"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        Añadir sección
                      </button>
                    </div>

                    {listSections.map((section, sIndex) => (
                      <div key={sIndex} className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <div className="flex items-center gap-2 mb-4">
                          <input
                            type="text"
                            placeholder="Título de la sección"
                            value={section.title}
                            onChange={(e) => {
                              const newSections = [...listSections];
                              newSections[sIndex].title = e.target.value;
                              setListSections(newSections);
                            }}
                            className="flex-1 bg-transparent border-b border-white/20 text-white font-medium py-1 outline-none focus:border-[#00a884] transition-colors"
                          />
                          <button
                            onClick={() => setListSections(listSections.filter((_, i) => i !== sIndex))}
                            className="p-1.5 text-[#f15c5c] hover:bg-white/5 rounded-full transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex flex-col gap-3 pl-2 border-l-2 border-[#00a884]/30">
                          {section.rows.map((row, rIndex) => (
                            <div key={rIndex} className="flex gap-2">
                              <div className="flex-1 flex flex-col gap-1.5">
                                <input
                                  type="text"
                                  placeholder="Título de la fila"
                                  value={row.title}
                                  onChange={(e) => {
                                    const newSections = [...listSections];
                                    const rowTitle = e.target.value;
                                    newSections[sIndex].rows[rIndex].title = rowTitle;
                                    // Generar ID único basado en título + timestamp para evitar colisiones
                                    newSections[sIndex].rows[rIndex].id = rowTitle.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 20) || `row_${Date.now()}_${rIndex}`;
                                    setListSections(newSections);
                                  }}
                                  className="bg-transparent text-[14px] text-white/90 outline-none border-b border-white/10 focus:border-[#00a884] transition-colors pb-0.5"
                                />
                                <input
                                  type="text"
                                  placeholder="Descripción (opcional)"
                                  value={row.description || ''}
                                  onChange={(e) => {
                                    const newSections = [...listSections];
                                    newSections[sIndex].rows[rIndex].description = e.target.value;
                                    setListSections(newSections);
                                  }}
                                  className="bg-transparent text-[12px] text-[#8696a0] outline-none"
                                />
                              </div>
                              <button
                                onClick={() => {
                                  const newSections = [...listSections];
                                  newSections[sIndex].rows = section.rows.filter((_, i) => i !== rIndex);
                                  setListSections(newSections);
                                }}
                                className="p-1 px-2 text-[#f15c5c]/70 hover:text-[#f15c5c] hover:bg-white/5 rounded transition-colors self-start"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          {listSections.reduce((acc, s) => acc + s.rows.length, 0) < 10 && (
                            <button
                              onClick={() => {
                                const newSections = [...listSections];
                                newSections[sIndex].rows.push({ id: `row_${Date.now()}_${section.rows.length}`, title: '' });
                                setListSections(newSections);
                              }}
                              className="text-[12px] text-[#00a884] hover:underline w-fit mt-1 px-1"
                            >
                              + Añadir fila
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-auto pb-4 pt-6 border-t border-[#1a1a1a]">
                  <div className="flex items-center justify-between gap-4">
                    <button
                      onClick={() => {
                        setSentMessages(prev => prev.map(msg =>
                          msg.id === editingMessageId
                            ? { ...msg, interactive: undefined, isSent: false }
                            : msg
                        ));
                        setShowListMenuConfig(false);
                        setListMenuButtonText('');
                        setListSections([]);
                        setEditingMessageId(null);
                      }}
                      className="text-[#f15c5c] font-medium text-[15px] hover:opacity-80 px-4"
                    >
                      Quitar Todo
                    </button>
                    <button
                      onClick={() => {
                        const totalRows = listSections.reduce((acc, s) => acc + s.rows.length, 0);
                        const isValid = listMenuButtonText.trim().length > 0 && 
                                      listSections.length > 0 && 
                                      totalRows > 0 && totalRows <= 10 &&
                                      listSections.every(s => s.title.trim().length > 0 && s.rows.length > 0 && s.rows.every(r => r.title.trim().length > 0));
                        
                        if (isValid && editingMessageId) {
                          setSentMessages(prev => prev.map(msg =>
                            msg.id === editingMessageId
                              ? { 
                                  ...msg, 
                                  interactive: { 
                                    type: 'list', 
                                    body: { text: msg.text || 'Selecciona una opción:' }, 
                                    action: { 
                                      button: listMenuButtonText.trim(), 
                                      sections: listSections 
                                    } 
                                  }, 
                                  isSent: false 
                                }
                              : msg
                          ));
                          setShowListMenuConfig(false);
                          setListMenuButtonText('');
                          setListSections([]);
                          setEditingMessageId(null);
                          setShowAddButtonPanel(false);
                        }
                      }}
                      className={`flex-1 rounded-full py-3.5 font-medium transition-colors text-[15px] ${(() => {
                        const totalRows = listSections.reduce((acc, s) => acc + s.rows.length, 0);
                        return listMenuButtonText.trim().length > 0 && listSections.length > 0 && totalRows > 0 && totalRows <= 10;
                      })()
                        ? 'bg-[#00a884] text-[#111b21] hover:bg-[#008f6f]'
                        : 'bg-[#233138] text-white/50 cursor-not-allowed'
                        }`}
                    >
                      Guardar menú
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {showCatalogConfig ? (
            <div className="flex-1 flex flex-col bg-[#0b141a] absolute inset-0 z-50">
              {/* Header */}
              <div className="px-4 py-3 flex items-center gap-3 bg-[#0b141a] border-b border-[#1a1a1a] shrink-0">
                <button
                  onClick={() => setShowCatalogConfig(false)}
                  className="p-1.5 text-white hover:bg-[#202c33] rounded-full transition-colors"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
                <h3 className="text-[17px] font-medium text-white">Configurar catálogo</h3>
              </div>

              {/* Content */}
              <div className="flex-1 p-5 flex flex-col bg-[#0b141a]">
                <div className="mb-8">
                  <p className="text-[14px] text-[#8696a0] mb-6">
                    Añade un botón directo para que el cliente abra tu catálogo de productos.
                  </p>
                  
                  {/* Retailer ID */}
                  <div className="border border-[#233138] rounded-lg p-3 bg-[#0b141a] relative min-h-[56px] flex flex-col justify-center focus-within:border-[#00a884]">
                    <label className="absolute -top-2 left-2 bg-[#0b141a] px-1 text-[12px] text-[#00a884]">
                      ID de producto (opcional)
                    </label>
                    <input
                      type="text"
                      value={catalogProductId}
                      onChange={(e) => setCatalogProductId(e.target.value)}
                      className="w-full bg-transparent text-white outline-none text-[15px]"
                      placeholder="Ej: sku_123 (dejar vacío para catálogo general)"
                    />
                  </div>
                </div>

                <div className="mt-auto pb-4 pt-6 border-t border-[#1a1a1a]">
                   <button
                    onClick={() => {
                      if (editingMessageId) {
                        setSentMessages(prev => prev.map(msg =>
                          msg.id === editingMessageId
                            ? { 
                                ...msg, 
                                interactive: { 
                                  type: 'catalog_message', 
                                  body: { text: msg.text || 'Mira nuestro catálogo:' }, 
                                  action: { 
                                    name: 'catalog_message'
                                  } 
                                }, 
                                isSent: false 
                              }
                            : msg
                        ));
                        setShowCatalogConfig(false);
                        setEditingMessageId(null);
                        setShowAddButtonPanel(false);
                      }
                    }}
                    className="w-full bg-[#00a884] text-[#111b21] rounded-full py-3.5 font-medium hover:bg-[#008f6f] transition-colors text-[15px]"
                  >
                    Activar catálogo en mensaje
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {showSchedulingPanel ? (
            <div className="flex-1 flex flex-col bg-[#0b141a] absolute inset-0 z-[60]">
              {/* Header */}
              <div className="px-4 py-3 flex items-center gap-3 bg-[#0b141a] border-b border-[#1a1a1a] shrink-0">
                <button
                  onClick={() => setShowSchedulingPanel(false)}
                  className="p-1.5 text-white hover:bg-[#202c33] rounded-full transition-colors"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
                <h3 className="text-[17px] font-medium text-white">Revisión</h3>
              </div>

              {/* Content */}
              <div className="flex-1 p-6 flex flex-col items-center bg-[#0b141a]">
                {/* Blue Icon with Paper Plane and Clock */}
                <div className="w-20 h-20 bg-[#253945] rounded-full flex items-center justify-center mb-8 mt-4">
                  <div className="relative">
                    <Send className="w-8 h-8 text-white/90" />
                    <Clock className="w-4 h-4 text-white absolute -bottom-1 -right-1" />
                  </div>
                </div>

                <h2 className="text-[26px] font-semibold text-white text-center mb-4 leading-normal">
                  ¿Cuándo quieres enviar este mensaje?
                </h2>

                <p className="text-[16px] text-[#8696a0] text-center mb-8 px-4 leading-[1.4]">
                  Se enviará tu mensaje automáticamente en la fecha y el horario que selecciones.
                </p>

                {/* Date/Time Selector Card */}
                <div className="w-full border-y border-[#233138] py-8 mb-8">
                  <div
                    onClick={() => {
                      setTempDate(new Date(scheduledDate));
                      setViewMonth(new Date(scheduledDate));
                      setTempHour(scheduledDate.getHours() % 12 || 12);
                      setTempMinute(scheduledDate.getMinutes());
                      setTempIsPM(scheduledDate.getHours() >= 12);
                      setShowDatePicker(true);
                    }}
                    className="flex items-center gap-8 cursor-pointer hover:bg-white/5 p-4 rounded-lg transition-colors group"
                  >
                    <div className="w-12 h-12 flex items-center justify-center text-[#8696a0] group-hover:text-white">
                      <Calendar className="w-7 h-7" />
                    </div>
                    <div className="flex flex-col items-start">
                      <span className="text-[17px] text-white font-medium mb-1">Seleccionar cuándo enviar el mensaje</span>
                      <span className="text-[15px] text-[#8696a0]">{formatScheduledDate(scheduledDate)}</span>
                    </div>
                  </div>
                </div>

                <p className="text-[13px] text-[#8696a0] text-center px-10 leading-[1.6]">
                  Se enviarán los mensajes si tienes fondos disponibles suficientes y este dispositivo está conectado a Internet. <span className="text-[#53bdeb] cursor-pointer hover:underline">Más información</span>
                </p>

                <div className="mt-auto w-full pb-4">
                  <button
                    onClick={() => {
                      const now = new Date();
                      if (scheduledDate < now) {
                        alert("La fecha de programación debe ser en el futuro.");
                        return;
                      }

                      // Obtener nombres de los destinatarios seleccionados
                      const selectedNames = users
                        .filter(u => selectedUserIds.includes(u.id))
                        .map(u => u.name)
                        .join(', ');

                      // Actualizar los timestamps de los mensajes para la difusión
                      // Solo reprogramar los que NO han sido enviados
                      const broadcastMessages = sentMessages.map((msg, index) => {
                        if (msg.isSent) {
                          return msg; // Mantener igual si ya se envió
                        }
                        return {
                          ...msg,
                          timestamp: new Date(scheduledDate.getTime() + index * 1000) // Espaciar un segundo cada uno
                        };
                      });

                      // Crear el "usuario" de difusión
                      const newBroadcast: BotUser = {
                        id: editingBroadcastId || `broadcast_${Date.now()}`,
                        name: selectedNames,
                        email: '',
                        phone: `${selectedUserIds.length} destinatarios`,
                        status: 'Active',
                        kanbanStatus: 'new',
                        tags: ['Difusión'],
                        lastSeen: now,
                        isBotEnabled: false,
                        avatar: '',
                        messages: broadcastMessages,
                        isBroadcast: true,
                        broadcastRecipients: selectedUserIds,
                      };

                      onAddBroadcast(newBroadcast);

                      // ✅ Crear eventos programados en localStorage para cada destinatario
                      const savedEvents = localStorage.getItem('scheduledEvents');
                      let currentEvents = [];
                      if (savedEvents) {
                        try {
                          currentEvents = JSON.parse(savedEvents);
                        } catch (e) {
                          currentEvents = [];
                        }
                      }

                      const newEvents = [];
                      selectedUserIds.forEach(userId => {
                        broadcastMessages.forEach((msg, msgIndex) => {
                          newEvents.push({
                            id: `event_${Date.now()}_${userId}_${msgIndex}`,
                            status: 'pending',
                            userId: userId,
                            schedule: {
                              date: msg.timestamp.toISOString().split('T')[0],
                              time: msg.timestamp.toTimeString().split(' ')[0],
                              timestamp: msg.timestamp.getTime()
                            },
                            content: {
                              text: msg.text,
                              image: msg.type === 'image' ? { url: msg.mediaUrl } : undefined,
                              video: msg.type === 'video' ? { url: msg.mediaUrl } : undefined,
                              audio: msg.type === 'audio' ? { url: msg.mediaUrl } : undefined,
                              document: msg.type === 'document' ? { url: msg.mediaUrl, name: msg.fileName, mime: msg.mediaType } : undefined,
                              poll: msg.poll,
                              button: msg.button, interactive: msg.interactive,
                              isBroadcast: true
                            },
                            createdAt: Date.now()
                          });
                        });
                      });

                      localStorage.setItem('scheduledEvents', JSON.stringify([...currentEvents, ...newEvents]));
                      window.dispatchEvent(new Event('scheduledEventsUpdated'));

                      setShowSchedulingPanel(false);
                    }}
                    className="w-full bg-white text-black rounded-full py-4 font-semibold text-[17px] hover:bg-gray-200 transition-colors"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {showDatePicker && (() => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
            const year = viewMonth.getFullYear();
            const month = viewMonth.getMonth();

            const firstDayOfMonth = new Date(year, month, 1).getDay();
            const startOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
            const daysInMonth = new Date(year, month + 1, 0).getDate();

            const headerDateStr = tempDate.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '');

            return (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <div className="fixed inset-0 bg-black/60" onClick={() => setShowDatePicker(false)} />
                <div className="bg-[#2c2c2c] w-full max-w-[320px] rounded-lg shadow-2xl overflow-hidden relative z-10 animate-in zoom-in duration-200">
                  <div className="bg-[#4a4a4a] p-5">
                    <span className="text-white/70 text-[14px] font-medium block mb-1">{tempDate.getFullYear()}</span>
                    <span className="text-white text-[32px] font-medium leading-none capitalize">{headerDateStr}</span>
                  </div>
                  <div className="p-4 bg-[#2c2c2c]">
                    <div className="flex items-center justify-between mb-6 px-1 pt-2">
                      <button
                        onClick={() => setViewMonth(new Date(year, month - 1, 1))}
                        className="text-white/70 p-1 hover:text-white transition-colors"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <span className="text-white font-medium text-[15px]">{monthNames[month]} de {year}</span>
                      <button
                        onClick={() => setViewMonth(new Date(year, month + 1, 1))}
                        className="text-white/70 p-1 hover:text-white transition-colors"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-7 gap-y-1 mb-4 px-1">
                      {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(day => (
                        <span key={day} className="text-[#8696a0] text-[12px] text-center font-medium pb-1">{day}</span>
                      ))}
                      {Array.from({ length: startOffset }).map((_, i) => (
                        <div key={`empty-${i}`} />
                      ))}
                      {Array.from({ length: daysInMonth }).map((_, i) => {
                        const d = i + 1;
                        const dateObj = new Date(year, month, d);
                        const isSelected = dateObj.toDateString() === tempDate.toDateString();
                        const isPast = dateObj < today;

                        return (
                          <div key={d} className="flex items-center justify-center py-0.5">
                            <button
                              disabled={isPast}
                              onClick={() => setTempDate(dateObj)}
                              className={`w-9 h-9 flex items-center justify-center rounded-full text-[13px] transition-colors
                              ${isSelected ? 'bg-white text-black font-semibold shadow-sm' : isPast ? 'text-white/20 cursor-not-allowed' : 'text-white hover:bg-white/10'}`}
                            >
                              {d}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex justify-end gap-6 pt-4 pb-1 px-1">
                      <button
                        onClick={() => setShowDatePicker(false)}
                        className="text-[#00a884] font-semibold text-[14px] hover:opacity-80 transition-opacity tracking-wide uppercase"
                      >
                        CANCELAR
                      </button>
                      <button
                        onClick={() => {
                          setShowDatePicker(false);
                          setShowTimePicker(true);
                        }}
                        className="text-[#00a884] font-semibold text-[14px] hover:opacity-80 transition-opacity tracking-wide uppercase"
                      >
                        ACEPTAR
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {showTimePicker && (() => {
            const rotation = isEditingMinutes ? tempMinute * 6 : (tempHour % 12) * 30;

            const handleAccept = () => {
              const now = new Date();
              const selectedTime = new Date(tempDate);
              let h = tempHour;
              if (tempIsPM && h < 12) h += 12;
              if (!tempIsPM && h === 12) h = 0;
              selectedTime.setHours(h, tempMinute, 0, 0);

              if (selectedTime < now) {
                alert("La hora seleccionada debe ser en el futuro.");
                return;
              }

              setScheduledDate(selectedTime);
              setShowTimePicker(false);
            };

            const handleClockInteraction = (e: React.PointerEvent) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - rect.left - rect.width / 2;
              const y = e.clientY - rect.top - rect.height / 2;
              
              let angle = Math.atan2(y, x) * (180 / Math.PI) + 90;
              if (angle < 0) angle += 360;
              
              if (isEditingMinutes) {
                const min = Math.round(angle / 6) % 60;
                setTempMinute(min);
              } else {
                let hour = Math.round(angle / 30) % 12;
                if (hour === 0) hour = 12;
                setTempHour(hour);
              }
            };

            const hours = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
            const minutes = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

            return (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <div className="fixed inset-0 bg-black/60" onClick={() => setShowTimePicker(false)} />
                <div className="bg-[#2c2c2c] w-full max-w-[320px] rounded-lg shadow-2xl overflow-hidden relative z-10 animate-in zoom-in duration-200">
                  <div className="bg-[#4a4a4a] p-5 flex items-baseline justify-center gap-1">
                    <div className="flex items-baseline">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={2}
                        value={tempHour === 0 ? '' : tempHour}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^0-9]/g, '');
                          if (val === '') {
                            setTempHour(0);
                          } else {
                            const num = parseInt(val);
                            if (num >= 0 && num <= 12) {
                              setTempHour(num);
                            }
                          }
                        }}
                        onBlur={() => {
                          if (tempHour === 0) setTempHour(12);
                        }}
                        onFocus={() => setIsEditingMinutes(false)}
                        className={`text-[56px] font-medium leading-none bg-transparent border-none text-center w-[75px] outline-none transition-colors ${!isEditingMinutes ? 'text-white' : 'text-white/50'}`}
                        placeholder="00"
                      />
                      <span className="text-white/50 text-[56px] font-medium leading-none mx-1">:</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={2}
                        value={tempMinute.toString().padStart(2, '0')}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^0-9]/g, '');
                          if (val === '') {
                            setTempMinute(0);
                          } else {
                            const num = parseInt(val);
                            if (num >= 0 && num <= 59) {
                              setTempMinute(num);
                            }
                          }
                        }}
                        onFocus={() => setIsEditingMinutes(true)}
                        className={`text-[56px] font-medium leading-none bg-transparent border-none text-center w-[75px] outline-none transition-colors ${isEditingMinutes ? 'text-white' : 'text-white/50'}`}
                      />
                    </div>
                    <div className="flex flex-col text-[14px] font-medium text-white/50 ml-2 mb-1 gap-1">
                      <button
                        onClick={() => setTempIsPM(false)}
                        className={`px-2 py-0.5 rounded ${!tempIsPM ? 'bg-[#00a884] text-[#111b21] font-bold' : 'text-white/50 hover:text-white'} transition-all`}
                      >
                        A. M.
                      </button>
                      <button
                        onClick={() => setTempIsPM(true)}
                        className={`px-2 py-0.5 rounded ${tempIsPM ? 'bg-[#00a884] text-[#111b21] font-bold' : 'text-white/50 hover:text-white'} transition-all`}
                      >
                        P. M.
                      </button>
                    </div>
                  </div>
                  <div className="p-8 bg-[#2c2c2c] flex flex-col items-center select-none">
                    <div 
                      className="w-[220px] h-[220px] rounded-full bg-[#3d3d3d] relative mb-8 flex items-center justify-center shadow-inner cursor-pointer"
                      onPointerDown={(e) => {
                        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                        setIsDraggingClock(true);
                        handleClockInteraction(e);
                      }}
                      onPointerMove={(e) => {
                        if (isDraggingClock) {
                          handleClockInteraction(e);
                        }
                      }}
                      onPointerUp={(e) => {
                        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
                        setIsDraggingClock(false);
                        if (!isEditingMinutes) setIsEditingMinutes(true);
                      }}
                    >
                      {/* Clock Hand */}
                      <div
                        className={`absolute w-[2px] h-[75px] bg-[#00a884] bottom-1/2 left-1/2 -ml-[1px] origin-bottom ${isDraggingClock ? '' : 'transition-transform duration-300 ease-out'}`}
                        style={{ transform: `rotate(${rotation}deg)` }}
                      >
                        <div className="absolute -top-[30px] -left-[14px] w-[30px] h-[30px] rounded-full bg-[#00a884] flex items-center justify-center shadow-lg z-30 ring-4 ring-[#00a884]/20">
                          <span className="text-white text-[13px] font-bold">
                            {isEditingMinutes ? tempMinute.toString().padStart(2, '0') : tempHour}
                          </span>
                        </div>
                      </div>

                      <div className="w-2 h-2 rounded-full bg-[#00a884] z-10" />

                      {(isEditingMinutes ? minutes : hours).map((n, i) => {
                        const isSelected = isEditingMinutes ? tempMinute === n : tempHour === n;
                        return (
                          <div
                            key={n}
                            className={`absolute text-[14px] font-medium transition-colors w-10 h-10 flex items-center justify-center rounded-full pointer-events-none z-20
                              ${isSelected ? 'text-transparent' : 'text-white/70'}`}
                            style={{
                              transform: `rotate(${i * 30}deg) translateY(-85px) rotate(-${i * 30}deg)`
                            }}
                          >
                            {isEditingMinutes ? n.toString().padStart(2, '0') : n}
                          </div>
                        );
                      })}

                      {isEditingMinutes && Array.from({ length: 60 }).map((_, i) => (
                        i % 5 !== 0 && (
                          <div
                            key={i}
                            className={`absolute w-1 h-1 rounded-full z-10 transition-colors pointer-events-none
                              ${tempMinute === i ? 'bg-transparent' : 'bg-white/20'}`}
                            style={{
                              transform: `rotate(${i * 6}deg) translateY(-85px)`
                            }}
                          />
                        )
                      ))}
                    </div>
                    <div className="flex justify-between items-center w-full px-2">
                      <button
                        className={`transition-colors ${isEditingMinutes ? 'text-white' : 'text-[#8696a0] hover:text-white'}`}
                        onClick={() => setIsEditingMinutes(!isEditingMinutes)}
                      >
                        <Clock className="w-6 h-6" />
                      </button>
                      <div className="flex gap-8">
                        <button
                          onClick={() => setShowTimePicker(false)}
                          className="text-[#00a884] font-semibold text-[14px] hover:opacity-80 transition-opacity tracking-wide uppercase"
                        >
                          CANCELAR
                        </button>
                        <button
                          onClick={handleAccept}
                          className="text-[#00a884] font-semibold text-[14px] hover:opacity-80 transition-opacity tracking-wide uppercase"
                        >
                          ACEPTAR
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Chat Header */}
          <div className="px-4 py-3 flex items-center justify-between border-b border-[#1a1a1a] shrink-0 bg-[#04080b]">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              {/* Botón de volver (solo visible en móvil si estamos creando nuevo, o siempre si queremos salir) */}
              <button
                onClick={() => {
                  if (!editingBroadcastId) {
                    setShowMobileChat(false);
                  }
                  // Si quisieras añadir lógica para salir de editingBroadcastId, iría aquí
                }}
                className={`${!editingBroadcastId ? 'md:hidden' : ''} p-1 text-[#8696a0] hover:text-white transition-colors`}
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <img alt="" className="w-10 h-10 rounded-full flex-shrink-0 object-cover" src="/DIFU984.png" />
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-white">
                  {selectedCount} destinatario{selectedCount !== 1 ? 's' : ''}
                </h3>
                {selectedUsers.length > 0 && (
                  <p className="text-xs text-[#8696a0] truncate">
                    {selectedUsers.map(u => u.name).join(', ')}
                  </p>
                )}
              </div>
              {selectedUsers.length > 0 && (
                <div className="flex items-center gap-1 flex-shrink-0">
                  {selectedUsers.slice(0, 5).map(user => (
                    <div key={user.id} className="w-5 h-5 rounded-full overflow-hidden bg-[#2a3942] flex items-center justify-center ring-1 ring-[#0b141a]">
                      {user.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-white text-[10px] font-medium">
                          {user.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button className="p-1 text-[#8696a0] hover:text-white transition-colors">
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>

          {/* Chat Content Area */}
          <div
            ref={chatAreaRef}
            className="flex-1 overflow-y-auto p-4 custom-scrollbar"
            style={{
              backgroundColor: 'rgb(0 0 0 / 76%)',
              backgroundImage: 'url(/D1f0nd0w4ts4pp1.png)',
              backgroundSize: 'auto',
              backgroundPosition: 'left top',
              backgroundRepeat: 'repeat'
            }}
          >
            <div className="relative z-10">
              {/* Overlay */}
              <div className="campaign-chat-overlay absolute inset-0 bg-[#0b141a]/96 pointer-events-none"></div>

              <div className="relative z-10 space-y-4">
                {/* "Hoy" label */}
                <div className="text-center py-2">
                  <span className="text-xs text-[#8696a0] bg-[#182229] px-3 py-1 rounded-full">
                    Hoy
                  </span>
                </div>

                {/* Encrypted message bubble */}
                <div className="w-full flex justify-center">
                  <div className="max-w-[90%]">
                    <div className="bg-[#182229] rounded-lg py-2.5 px-4 shadow-sm">
                      <div className="flex items-center justify-center gap-2">
                        <svg viewBox="0 0 10 12" height="12" width="10" preserveAspectRatio="xMidYMid meet" className="flex-shrink-0" style={{ color: '#e9a948' }}>
                          <title>lock-small</title>
                          <path d="M5.00847986,1.6 C6.38255462,1.6 7.50937014,2.67435859 7.5940156,4.02703389 L7.59911976,4.1906399 L7.599,5.462 L7.75719976,5.46214385 C8.34167974,5.46214385 8.81591972,5.94158383 8.81591972,6.53126381 L8.81591972,9.8834238 C8.81591972,10.4731038 8.34167974,10.9525438 7.75719976,10.9525438 L2.25767996,10.9525438 C1.67527998,10.9525438 1.2,10.4731038 1.2,9.8834238 L1.2,6.53126381 C1.2,5.94158383 1.67423998,5.46214385 2.25767996,5.46214385 L2.416,5.462 L2.41679995,4.1906399 C2.41679995,2.81636129 3.49135449,1.68973395 4.84478101,1.60510326 L5.00847986,1.6 Z M5.00847986,2.84799995 C4.31163824,2.84799995 3.73624912,3.38200845 3.6709675,4.06160439 L3.6647999,4.1906399 L3.663,5.462 L6.35,5.462 L6.35111981,4.1906399 C6.35111981,3.53817142 5.88169076,2.99180999 5.26310845,2.87228506 L5.13749818,2.85416626 L5.00847986,2.84799995 Z" fill="currentColor"></path>
                        </svg>
                        <span className="text-[11px] text-[#e9a948] leading-[16px] text-center font-normal">
                          Los mensajes y las llamadas están cifrados de extremo a extremo. Solo las personas en este chat pueden leerlos, escucharlos o compartirlos. Haz clic para obtener más información.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Broadcast creation button */}
                <div className="w-full flex justify-center">
                  <div className="max-w-[85%]">
                    <button className="w-full bg-[#202c33] hover:bg-[#2a3942] rounded-lg py-2 px-3 text-[11px] text-[#8696a0] transition-colors text-center">
                      Creaste una difusión comercial.
                    </button>
                  </div>
                </div>

                {/* Sent Messages */}
                {sentMessages.map((message) => {
                  const isImage = message.type === 'image' && message.mediaUrl;
                  const isVideo = message.type === 'video' && message.mediaUrl;
                  const isAudio = message.type === 'audio' && message.mediaUrl;
                  const isDocument = message.type === 'document' && message.mediaUrl;

                  return (
                    <div key={message.id} className="flex items-center gap-3 mb-3">
                      <div className="max-w-[75%] relative flex flex-col items-start">
                        <div
                          className="bg-[#191b1c] text-white rounded-lg shadow-sm relative overflow-hidden"
                          style={{
                            borderRadius: '0 7.5px 7.5px 7.5px'
                          }}
                        >
                          <div className="absolute -left-2 bottom-0 w-0 h-0" style={{
                            borderRight: '8px solid #191b1c',
                            borderBottom: '8px solid transparent',
                            borderTop: '8px solid transparent'
                          }}></div>

                          {/* Image Message */}
                          {isImage && (
                            <div>
                              <img
                                src={message.mediaUrl}
                                alt={message.fileName || 'Image'}
                                className="max-w-full h-auto rounded-t-lg"
                              />
                              <div className="relative group min-h-[40px]">
                                {editingTextId === message.id ? (
                                  <div className="p-2 bg-[#0b141a]">
                                    <textarea
                                      autoFocus
                                      value={tempEditText}
                                      onChange={(e) => setTempEditText(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                          e.preventDefault();
                                          handleSaveTextEdit(message.id, tempEditText);
                                        } else if (e.key === 'Escape') {
                                          setEditingTextId(null);
                                        }
                                      }}
                                      className="w-full bg-[#111b21] text-white text-[14.2px] p-2 rounded border border-[#00a884] focus:outline-none min-h-[60px] resize-none"
                                    />
                                    <div className="flex justify-end gap-2 mt-1 px-1">
                                      <button onClick={() => setEditingTextId(null)} className="text-[11px] text-white/50 hover:text-white transition-colors">Cancelar</button>
                                      <button onClick={() => handleSaveTextEdit(message.id, tempEditText)} className="text-[11px] text-[#00a884] font-medium hover:text-[#008f6f] transition-colors">Guardar</button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <div className="p-2 px-3">
                                      {message.text ? (
                                        <EmojiText
                                          text={message.text}
                                          className="text-[14.2px] leading-[19px] break-words whitespace-pre-wrap font-normal text-white"
                                        />
                                      ) : (
                                        <span className="text-[13px] text-white/30 italic">Sin pie de foto...</span>
                                      )}
                                    </div>
                                    <div 
                                      onClick={() => {
                                        setEditingTextId(message.id);
                                        setTempEditText(message.text || '');
                                      }}
                                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer z-10"
                                    >
                                      <div className="bg-black/60 p-2 rounded-full">
                                        <Pencil className="w-5 h-5 text-white" />
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Video Message */}
                          {isVideo && (
                            <div>
                              <video
                                src={message.mediaUrl}
                                controls
                                className="max-w-full h-auto rounded-t-lg"
                              />
                              <div className="relative group min-h-[40px]">
                                {editingTextId === message.id ? (
                                  <div className="p-2 bg-[#0b141a]">
                                    <textarea
                                      autoFocus
                                      value={tempEditText}
                                      onChange={(e) => setTempEditText(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                          e.preventDefault();
                                          handleSaveTextEdit(message.id, tempEditText);
                                        } else if (e.key === 'Escape') {
                                          setEditingTextId(null);
                                        }
                                      }}
                                      className="w-full bg-[#111b21] text-white text-[14.2px] p-2 rounded border border-[#00a884] focus:outline-none min-h-[60px] resize-none"
                                    />
                                    <div className="flex justify-end gap-2 mt-1 px-1">
                                      <button onClick={() => setEditingTextId(null)} className="text-[11px] text-white/50 hover:text-white transition-colors">Cancelar</button>
                                      <button onClick={() => handleSaveTextEdit(message.id, tempEditText)} className="text-[11px] text-[#00a884] font-medium hover:text-[#008f6f] transition-colors">Guardar</button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <div className="p-2 px-3">
                                      {message.text ? (
                                        <EmojiText
                                          text={message.text}
                                          className="text-[14.2px] leading-[19px] break-words whitespace-pre-wrap font-normal text-white"
                                        />
                                      ) : (
                                        <span className="text-[13px] text-white/30 italic">Sin descripción de video...</span>
                                      )}
                                    </div>
                                    <div 
                                      onClick={() => {
                                        setEditingTextId(message.id);
                                        setTempEditText(message.text || '');
                                      }}
                                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer z-10"
                                    >
                                      <div className="bg-black/60 p-2 rounded-full">
                                        <Pencil className="w-5 h-5 text-white" />
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Audio Message */}
                          {isAudio && (
                            <div className="p-3 px-4 flex items-center gap-3">
                              <audio
                                src={message.mediaUrl}
                                controls
                                className="flex-1"
                              />
                            </div>
                          )}

                          {/* Document Message */}
                          {isDocument && (
                            <div className="p-3 px-4 flex items-center gap-3">
                              <FileText className="w-5 h-5 text-white shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-white text-sm font-medium truncate">
                                  {message.fileName || 'Documento'}
                                </p>
                                <p className="text-white/70 text-xs">
                                  {message.mediaType || 'Archivo'}
                                </p>
                              </div>
                              <a
                                href={message.mediaUrl}
                                download={message.fileName}
                                className="text-white/70 hover:text-white"
                              >
                                <Paperclip className="w-4 h-4" />
                              </a>
                            </div>
                          )}

                          {/* Text Message */}
                          {message.type === 'text' && (
                            <>
                              <div className="relative group min-h-[40px]">
                                {editingTextId === message.id ? (
                                  <div className="p-2 bg-[#0b141a]">
                                    <textarea
                                      autoFocus
                                      value={tempEditText}
                                      onChange={(e) => setTempEditText(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                          e.preventDefault();
                                          handleSaveTextEdit(message.id, tempEditText);
                                        } else if (e.key === 'Escape') {
                                          setEditingTextId(null);
                                        }
                                      }}
                                      className="w-full bg-[#111b21] text-white text-[14.2px] p-2 rounded border border-[#00a884] focus:outline-none min-h-[60px] resize-none"
                                    />
                                    <div className="flex justify-end gap-2 mt-1 px-1">
                                      <button onClick={() => setEditingTextId(null)} className="text-[11px] text-white/50 hover:text-white transition-colors">Cancelar</button>
                                      <button onClick={() => handleSaveTextEdit(message.id, tempEditText)} className="text-[11px] text-[#00a884] font-medium hover:text-[#008f6f] transition-colors">Guardar</button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <div className="p-2 px-3">
                                      {message.text ? (
                                        <EmojiText
                                          text={message.text}
                                          className="text-[14.2px] leading-[19px] break-words whitespace-pre-wrap font-normal text-white"
                                        />
                                      ) : (
                                        <span className="text-[13px] text-white/30 italic">Sin texto...</span>
                                      )}
                                    </div>
                                    <div 
                                      onClick={() => {
                                        setEditingTextId(message.id);
                                        setTempEditText(message.text || '');
                                      }}
                                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer z-10"
                                    >
                                      <div className="bg-black/60 p-2 rounded-full">
                                        <Pencil className="w-5 h-5 text-white" />
                                      </div>
                                    </div>
                                  </>
                                )}
                              </div>
                              
                              {/* WhatsApp Interactive / Legacy Buttons */}
                              <div className="flex flex-col border-t border-white/5 mt-0.5">
                                {message.interactive ? (
                                  <>
                                    {/* Quick Reply Buttons */}
                                    {message.interactive.type === 'button' && message.interactive.action.buttons?.map((btn, idx) => (
                                      <div key={idx} className="w-full flex items-center justify-center gap-2.5 py-[11px] border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors cursor-pointer group px-4">
                                        <Reply className="w-[18px] h-[18px] text-[#00a884] opacity-90 group-hover:opacity-100" />
                                        <span className="text-[#00a884] text-[15.5px] font-normal leading-tight">{(btn as any).reply?.title || (btn as any).title}</span>
                                      </div>
                                    ))}

                                    {/* URL Button (CTA) */}
                                    {message.interactive.type === 'cta_url' && (
                                      <div className="w-full flex items-center justify-center gap-2.5 py-[11px] hover:bg-white/5 transition-colors cursor-pointer group px-4">
                                        <ExternalLink className="w-[18px] h-[18px] text-[#00a884] opacity-90 group-hover:opacity-100" />
                                        <span className="text-[#00a884] text-[15.5px] font-normal leading-tight">{message.interactive.action.parameters?.display_text}</span>
                                      </div>
                                    )}

                                    {/* Call Button (CTA) */}
                                    {message.interactive.type === 'cta_call' && (
                                      <div className="w-full flex items-center justify-center gap-2.5 py-[11px] hover:bg-white/5 transition-colors cursor-pointer group px-4">
                                        <Phone className="w-[18px] h-[18px] text-[#00a884] opacity-90 group-hover:opacity-100" />
                                        <span className="text-[#00a884] text-[15.5px] font-normal leading-tight">{message.interactive.action.parameters?.display_text}</span>
                                      </div>
                                    )}

                                    {/* List Menu Button */}
                                    {message.interactive.type === 'list' && (
                                      <div className="w-full flex items-center justify-center gap-2.5 py-[11px] hover:bg-white/5 transition-colors cursor-pointer group px-4">
                                        <FileText className="w-[18px] h-[18px] text-[#00a884] opacity-90 group-hover:opacity-100" />
                                        <span className="text-[#00a884] text-[15.5px] font-normal leading-tight">{message.interactive.action.button}</span>
                                      </div>
                                    )}

                                    {/* Catalog Button */}
                                    {message.interactive.type === 'catalog_message' && (
                                      <div className="w-full flex items-center justify-center gap-2.5 py-[11px] hover:bg-white/5 transition-colors cursor-pointer group px-4">
                                        <Zap className="w-[18px] h-[18px] text-[#00a884] opacity-90 group-hover:opacity-100" />
                                        <span className="text-[#00a884] text-[15.5px] font-normal leading-tight">Ver catálogo</span>
                                      </div>
                                    )}
                                  </>
                                ) : message.button ? (
                                  <div className="w-full flex items-center justify-center gap-2.5 py-[11px] hover:bg-white/5 transition-colors cursor-pointer group px-4">
                                    {message.button.type === 'call' ? (
                                      <Phone className="w-[18px] h-[18px] text-[#00a884] opacity-90 group-hover:opacity-100" />
                                    ) : message.button.type === 'url' ? (
                                      <ExternalLink className="w-[18px] h-[18px] text-[#00a884] opacity-90 group-hover:opacity-100" />
                                    ) : (
                                      <Reply className="w-[18px] h-[18px] text-[#00a884] opacity-90 group-hover:opacity-100" />
                                    )}
                                    <span className="text-[#00a884] text-[15.5px] font-normal leading-tight">{message.button.text}</span>
                                  </div>
                                ) : (
                                  <div className="px-2 py-1.5 flex justify-center border-t border-white/5">
                                    <button
                                      className="bg-transparent hover:bg-white/5 transition-colors cursor-pointer overflow-hidden w-full flex justify-center rounded-sm mx-1 py-1"
                                      onClick={() => {
                                        setEditingMessageId(message.id);
                                        setShowAddButtonPanel(true);
                                      }}
                                    >
                                      <img
                                        src="/Añadir boton.png"
                                        alt="Añadir botón"
                                        className="w-auto h-[34px] object-cover opacity-80 hover:opacity-100 transition-opacity"
                                        style={{ objectPosition: 'center center' }}
                                      />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </>
                          )}
                        </div>

                        <div className="flex justify-start items-center gap-1 mt-0.5 px-1">
                          <span className="text-[11px] text-[#667781] leading-none">{formatTime(message.timestamp)}</span>
                        </div>
                      </div>

                      {/* Botón flotante de Edición y Cronómetro */}
                      <div className="flex flex-col gap-2 shrink-0">
                        {/* Cronómetro de envío - Solo mostrar si la difusión ya existe (está siendo editada) */}
                        {editingBroadcastId && (
                          <BroadcastTimer
                            targetDate={message.timestamp}
                            isSent={message.isSent}
                            onSent={() => {
                              if (!message.isSent) {
                                const updatedMessages = sentMessages.map(m =>
                                  m.id === message.id ? { ...m, isSent: true } : m
                                );
                                setSentMessages(updatedMessages);

                                // Persistir cambio en el usuario de difusión
                                const broadcastUser = users.find(u => u.id === editingBroadcastId);
                                if (broadcastUser) {
                                  onAddBroadcast({
                                    ...broadcastUser,
                                    messages: updatedMessages,
                                    lastSeen: new Date()
                                  });
                                }
                              }
                            }}
                          />
                        )}

                         {(message.button || message.interactive) && (
                           <button
                             onClick={() => {
                               setEditingMessageId(message.id);
                               
                               // Manejar botones heredados (legacy)
                               if (message.button) {
                                 if (message.button.type === 'custom') {
                                   setCustomResponseText(message.button.text);
                                   setShowCustomResponseConfig(true);
                                 } else if (message.button.type === 'call') {
                                   setCallButtonText(message.button.text);
                                   const val = message.button.value || '';
                                   if (val.startsWith('+51')) {
                                     setCallButtonCode('51');
                                     setCallButtonPhone(val.substring(3));
                                   } else if (val.startsWith('tel:')) {
                                      // Manejar formato tel:
                                      setCallButtonPhone(val.replace('tel:', ''));
                                   }
                                   setShowCallButtonConfig(true);
                                 } else if (message.button.type === 'url') {
                                   setWebsiteButtonText(message.button.text);
                                   setWebsiteUrl(message.button.value || '');
                                   setShowWebsiteButtonConfig(true);
                                 }
                               } 
                               // Manejar nuevos botones interactivos (Meta API)
                               else if (message.interactive) {
                                 const inter = message.interactive;
                                 if (inter.type === 'button') {
                                   setQuickReplies(inter.action.buttons.map((b: any) => ({
                                     id: b.reply.id,
                                     title: b.reply.title
                                   })));
                                   setShowQuickReplyConfig(true);
                                 } else if (inter.type === 'cta_url') {
                                   setWebsiteButtonText(inter.action.parameters.display_text);
                                   setWebsiteUrl(inter.action.parameters.url);
                                   setShowWebsiteButtonConfig(true);
                                 } else if (inter.type === 'cta_call') {
                                    setCallButtonText(inter.action.parameters.display_text);
                                    setCallButtonPhone(inter.action.parameters.url.replace('tel:', ''));
                                    setShowCallButtonConfig(true);
                                 } else if (inter.type === 'list') {
                                   setListMenuButtonText(inter.action.button);
                                   setListSections(inter.action.sections || []);
                                   setShowListMenuConfig(true);
                                 }
                               }
                             }}
                             className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-lg hover:bg-gray-100 transition-colors"
                           >
                             <Pencil className="w-5 h-5 text-black" />
                           </button>
                         )}
                       </div>
                     </div>
                   );
                 })}

                {/* Botón Siguiente */}
                {sentMessages.length > 0 && (
                  <div className="flex justify-center pt-4 pb-2">
                    <button
                      onClick={() => setShowSchedulingPanel(true)}
                      className="bg-transparent hover:opacity-80 transition-opacity"
                    >
                      <img
                        src="/Siguiente.png"
                        alt="Siguiente"
                        className="h-20 w-auto"
                      />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Message Input Bar */}
          <div className={`px-4 py-2 bg-[#1a1a1a] shrink-0 flex items-center gap-2 z-10 border-t border-[#1a1a1a] relative ${selectedCount < 2 && !editingBroadcastId ? 'opacity-50 pointer-events-none' : ''}`}>
            <div className="flex-1 bg-[#0d0f0f] rounded-full flex items-center gap-2 px-4 py-2.5 min-h-[49px]">
              <button
                onClick={() => selectedCount >= 2 && setShowEmojiPicker(!showEmojiPicker)}
                disabled={selectedCount < 2}
                className="shrink-0 flex items-center justify-center self-end mb-[6px] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Smile className={`w-5 h-5 transition-colors text-white/70 ${selectedCount >= 2 ? 'cursor-pointer hover:text-[#00ff00]' : ''}`} />
              </button>
              <div className={`flex-1 ${selectedCount < 2 ? 'pointer-events-none' : ''}`}>
                <EmojiInput
                  value={messageText}
                  onChange={(value) => selectedCount >= 2 && setMessageText(value)}
                  onKeyDown={handleKeyPress}
                  placeholder={selectedCount < 2 ? "Selecciona al menos 2 destinatarios" : "Mensaje"}
                  className="flex-1"
                />
              </div>
              <button
                ref={attachmentButtonRef}
                onClick={() => (selectedCount >= 2 || editingBroadcastId) && setShowAttachmentsMenu(!showAttachmentsMenu)}
                disabled={selectedCount < 2 && !editingBroadcastId}
                className="hidden sm:block shrink-0 flex items-center justify-center self-end mb-[6px] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Paperclip className={`w-5 h-5 transition-colors text-white/70 ${(selectedCount >= 2 || editingBroadcastId) ? 'cursor-pointer hover:text-[#00ff00]' : ''}`} />
              </button>
            </div>
            <button
              onClick={() => (selectedCount >= 2 || editingBroadcastId) && setShowAttachmentsMenu(!showAttachmentsMenu)}
              disabled={selectedCount < 2 && !editingBroadcastId}
              className="sm:hidden disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Paperclip className={`w-6 h-6 transition-colors text-white/70 shrink-0 ${(selectedCount >= 2 || editingBroadcastId) ? 'cursor-pointer hover:text-[#00ff00]' : ''}`} />
            </button>
            <button
              onMouseDown={(e) => {
                if ((selectedCount >= 2 || editingBroadcastId) && !messageText.trim() && !showAudioRecorder) {
                  e.preventDefault();
                  setShowAudioRecorder(true);
                }
              }}
              onClick={() => {
                if ((selectedCount >= 2 || editingBroadcastId) && messageText.trim()) {
                  handleSendMessage('text');
                }
              }}
              disabled={selectedCount < 2 && !editingBroadcastId}
              className={`p-3 rounded-full flex items-center justify-center transition-all shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${(selectedCount >= 2 || editingBroadcastId)
                ? messageText.trim()
                  ? 'bg-[#00ff00] text-black shadow-lg hover:bg-[#00e600]'
                  : 'text-white/70 hover:bg-[#0d0f0f]'
                : 'text-white/70'
                }`}
              title={selectedCount < 2 ? 'Selecciona al menos 2 destinatarios' : (messageText.trim() ? 'Enviar' : 'Mantén presionado para grabar')}
            >
              {messageText.trim() ? (
                <Send className="w-6 h-6" />
              ) : (
                <Mic className="w-6 h-6" />
              )}
            </button>

            {/* Selector de emojis */}
            {showEmojiPicker && selectedCount >= 2 && (
              <>
                <div
                  className="fixed inset-0 z-[99998]"
                  onClick={() => setShowEmojiPicker(false)}
                />
                <div
                  className="absolute bottom-full left-4 mb-2 bg-[#233138] border border-[#1a1a1a] rounded-lg shadow-2xl z-[99999] h-[320px] w-[340px] flex flex-col"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Barra de búsqueda de emojis */}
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

                  {/* Tabs de categorías */}
                  <div className="flex items-center gap-0.5 px-1.5 py-1.5 border-b border-[#1a1a1a] overflow-x-auto no-scrollbar">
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
                          className={`shrink-0 p-1.5 rounded transition-colors flex items-center justify-center ${activeEmojiCategory === category.id
                            ? 'bg-[#0d0f0f] text-[#00ff00] border-b-2 border-[#00ff00]'
                            : 'hover:bg-[#0d0f0f] text-white/70'
                            }`}
                          title={category.name}
                        >
                          {getIcon()}
                        </button>
                      );
                    })}
                  </div>

                  {/* Grid de emojis */}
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
                            e.stopPropagation();
                            setMessageText(prev => prev + emoji);
                          }}
                          className="text-lg hover:bg-[#0d0f0f] rounded p-0.5 transition-colors twemoji-button flex items-center justify-center aspect-square min-h-[32px]"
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

            {/* Menú de adjuntos */}
            {showAttachmentsMenu && (() => {
              const activeButton = attachmentButtonRef.current;
              if (!activeButton) return null;

              const rect = activeButton.getBoundingClientRect();
              const menuWidth = 240;
              const menuHeight = 380;
              const spaceRight = window.innerWidth - rect.right;

              let left = rect.right + 8;
              let bottom = window.innerHeight - rect.top + 8;

              if (spaceRight < menuWidth + 16) {
                left = rect.left - menuWidth - 8;
              }

              return (
                <>
                  <div
                    className="fixed inset-0 z-[99998]"
                    onClick={() => setShowAttachmentsMenu(false)}
                  />
                  <div
                    className="fixed bg-[#233138] border border-[#1a1a1a] rounded-lg shadow-2xl z-[99999] w-[240px] overflow-hidden"
                    style={{
                      bottom: `${bottom}px`,
                      left: `${left}px`
                    }}
                  >
                    <ul className="py-1.5 max-h-[calc(100vh-16px)] overflow-y-auto">
                      <li>
                        <button
                          onClick={() => {
                            setShowAttachmentsMenu(false);
                            setShowDocumentPicker(true);
                          }}
                          className="w-full px-3 py-2 text-left text-white/90 hover:bg-[#0d0f0f] flex items-center gap-3 text-sm transition-colors"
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
                          className="w-full px-3 py-2 text-left text-white/90 hover:bg-[#0d0f0f] flex items-center gap-3 text-sm transition-colors"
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
                          className="w-full px-3 py-2 text-left text-white/90 hover:bg-[#0d0f0f] flex items-center gap-3 text-sm transition-colors"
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
                            // Abrir selector de archivos de audio
                            audioFileInputRef.current?.click();
                          }}
                          className="w-full px-3 py-2 text-left text-white/90 hover:bg-[#0d0f0f] flex items-center gap-3 text-sm transition-colors"
                        >
                          <div className="w-5 h-5 flex items-center justify-center text-orange-400 shrink-0">
                            <Headphones className="w-4 h-4" />
                          </div>
                          <span className="whitespace-nowrap">Audio</span>
                        </button>
                      </li>
                    </ul>
                  </div>
                </>
              );
            })()}
            {/* Panel de Añadir Botón - ahora dentro del contenedor de chat */}
            {showAddButtonPanel && (
              <>
                {/* Overlay oscuro - limitado al área de chat */}
                <div
                  className="absolute inset-0 bg-black/50 backdrop-blur-[2px] z-[98]"
                  onClick={() => setShowAddButtonPanel(false)}
                />
                {/* Panel con puntas rectas y ancho exacto del chat */}
                <div
                  className="absolute bottom-0 left-0 right-0 z-[99] bg-[#2c2c2c] flex flex-col items-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Línea horizontal superior (drag handle) */}
                  <div className="w-full flex justify-center pt-3 pb-1">
                    <div className="w-14 h-1 bg-[#8696a0] rounded-full opacity-50" />
                  </div>
                  
                  {/* Texto "Añade un botón" */}
                  <div className="w-full text-center text-white text-[16px] font-semibold py-1">
                    Añade un botón
                  </div>

                  {/* Fila de botones */}
                  <div className="flex items-center justify-around w-full px-4 pb-8 pt-4 overflow-x-auto no-scrollbar gap-4">
                    {/* Botón 1: Respuestas rápidas (Quick Replies) */}
                    <button
                      onClick={() => {
                        setShowQuickReplyConfig(true);
                        setShowAddButtonPanel(false);
                      }}
                      className="bg-transparent hover:opacity-80 transition-opacity flex flex-col items-center min-w-[70px] gap-1"
                    >
                      <img
                        src="/Respuestas personalizadas.png"
                        alt="Botones de respuesta"
                        className="h-10 w-auto object-contain"
                      />
                      <span className="text-[10px] text-white/70 whitespace-nowrap">Botones</span>
                    </button>

                    {/* Botón 2: Llamada telefónica */}
                    <button
                      onClick={() => {
                        setCallButtonPhone('');
                        setCallButtonCode('51');
                        setCallButtonText('');
                        setShowCallButtonConfig(true);
                        setShowAddButtonPanel(false);
                      }}
                      className="bg-transparent hover:opacity-80 transition-opacity flex flex-col items-center min-w-[70px] gap-1"
                    >
                      <img
                        src="/Llamada telefónica.png"
                        alt="Llamada telefónica"
                        className="h-10 w-auto object-contain"
                      />
                      <span className="text-[10px] text-white/70 whitespace-nowrap">Llamar</span>
                    </button>

                    {/* Botón 3: Sitio web (URL) */}
                    <button
                      onClick={() => {
                        setWebsiteUrl('');
                        setWebsiteButtonText('');
                        setShowWebsiteButtonConfig(true);
                        setShowAddButtonPanel(false);
                      }}
                      className="bg-transparent hover:opacity-80 transition-opacity flex flex-col items-center min-w-[70px] gap-1"
                    >
                      <img
                        src="/Sitio web.png"
                        alt="Sitio web"
                        className="h-10 w-auto object-contain"
                      />
                      <span className="text-[10px] text-white/70 whitespace-nowrap">Web/Pago</span>
                    </button>

                    {/* Botón 4: Menú de lista (List Menu) */}
                    <button
                      onClick={() => {
                        setListMenuButtonText('');
                        setListSections([]);
                        setShowListMenuConfig(true);
                        setShowAddButtonPanel(false);
                      }}
                      className="bg-transparent hover:opacity-80 transition-opacity flex flex-col items-center min-w-[70px] gap-1"
                    >
                      <div className="h-10 w-10 flex items-center justify-center bg-[#3a3a3a] rounded-lg">
                        <FileText className="w-5 h-5 text-blue-400" />
                      </div>
                      <span className="text-[10px] text-white/70 whitespace-nowrap">Lista</span>
                    </button>

                    {/* Botón 5: Catálogo */}
                    <button
                      onClick={() => {
                        setShowCatalogConfig(true);
                        setShowAddButtonPanel(false);
                      }}
                      className="bg-transparent hover:opacity-80 transition-opacity flex flex-col items-center min-w-[70px] gap-1"
                    >
                      <div className="h-10 w-10 flex items-center justify-center bg-[#3a3a3a] rounded-lg">
                        <Image className="w-5 h-5 text-purple-400" />
                      </div>
                      <span className="text-[10px] text-white/70 whitespace-nowrap">Catálogo</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div >
      </div >

      {/* Document Picker */}
      {
        showDocumentPicker && (
          <DocumentPicker
            onClose={() => setShowDocumentPicker(false)}
            onSelect={(file) => {
              const url = URL.createObjectURL(file);
              handleSendMessage('document', {
                mediaUrl: url,
                mediaType: file.type,
                fileName: file.name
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
              const imageFiles = files.filter(file => file.type.startsWith('image/'));
              const videoFiles = files.filter(file => file.type.startsWith('video/'));

              if (imageFiles.length > 0) {
                setSelectedImageFiles(imageFiles);
                setSelectedImageFile(imageFiles[0]);
                setShowImageEditor(true);
                setShowMediaPicker(false);
              }

              if (videoFiles.length > 0) {
                if (showVideoPreview && selectedVideoFiles.length > 0) {
                  setSelectedVideoFiles(prev => [...prev, ...videoFiles]);
                } else {
                  setSelectedVideoFiles(videoFiles);
                  setShowVideoPreview(true);
                }
              }

              if (imageFiles.length === 0 && videoFiles.length === 0) {
                setShowMediaPicker(false);
              }
            }}
          />
        )
      }

      {/* Image Editor */}
      {
        showImageEditor && selectedImageFile && (
          <ImageEditor
            image={selectedImageFile}
            onClose={() => {
              setShowImageEditor(false);
              setSelectedImageFile(null);
              setSelectedImageFiles([]);
            }}
            onSend={(editedImages) => {
              editedImages.forEach((img, index) => {
                const url = URL.createObjectURL(img);
                setTimeout(() => {
                  handleSendMessage('image', {
                    mediaUrl: url,
                    mediaType: img.type,
                    fileName: `image_${Date.now()}_${index}.${img.type.split('/')[1]}`
                  });
                }, index * 100);
              });
              setShowImageEditor(false);
              setSelectedImageFile(null);
              setSelectedImageFiles([]);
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
              setSelectedImageFile(file);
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
              handleSendMessage('audio', {
                mediaUrl: url,
                mediaType: file.type,
                fileName: file.name
              });
              setShowAudioRecorder(false);
            }}
          />
        )
      }

      {/* Video Preview */}
      {
        showVideoPreview && selectedVideoFiles.length > 0 && (
          <VideoPreview
            videos={selectedVideoFiles}
            onClose={() => {
              setShowVideoPreview(false);
              setSelectedVideoFiles([]);
            }}
            onSend={(files) => {
              files.forEach((file, index) => {
                const url = URL.createObjectURL(file);
                setTimeout(() => {
                  handleSendMessage('video', {
                    mediaUrl: url,
                    mediaType: file.type,
                    fileName: file.name || `video_${Date.now()}_${index}.mp4`
                  });
                }, index * 100);
              });
              setShowVideoPreview(false);
              setSelectedVideoFiles([]);
            }}
          />
        )
      }

      {/* Hidden audio file input */}
      <input
        ref={audioFileInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={handleAudioFileSelect}
      />



      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 2px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.15);
        }
      `}</style>
    </div >
  );
};
