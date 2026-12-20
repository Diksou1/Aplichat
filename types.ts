
export type UserStatus = 'Lead' | 'Customer' | 'Active' | 'Churned';
export type KanbanStatus = 
  | 'new' 
  | 'new_client'
  | 'client'
  | 'old_client'
  | 'new_order' 
  | 'pending_payment' 
  | 'paid' 
  | 'debtor' 
  | 'finished_order' 
  | 'closed'
  | 'moderate'
  | 'urgent'
  | 'critical'
  | 'low_qty'
  | 'med_qty'
  | 'high_qty';

export type MessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'sticker'
  | 'contact'
  | 'poll'
  | 'payment'
  | 'template';

export interface PollOption {
  id: string;
  text: string;
  votes?: number;
  /** Payload enviado al webhook (Instagram Quick Replies). Si no se especifica, se usa text en UPPER_CASE. */
  payload?: string;
}

export interface Poll {
  id: string;
  question: string;
  options: PollOption[];
  allowMultipleAnswers: boolean;
  scheduledFor?: Date; // Para programaci?n
  sendWhen: 'now' | 'conversation_end' | 'scheduled'; // Cu?ndo enviar
  isActive?: boolean; // Si la encuesta est? activa
  createdAt?: Date; // Fecha de creaci?n
  /** Configuraci?n de botones para Messenger (Quick Replies/Templates). */
  messengerTemplate?: {
    kind: 'quick_replies' | 'button_template' | 'generic_template' | 'list_template';
    payload: Record<string, unknown>;
  };
  /** Canal usado al crear el botón (historial). */
  channel?: 'messenger' | 'whatsapp' | 'instagram' | 'telegram';
  /** Mensaje interactivo WhatsApp Cloud API (reply / list / CTA). */
  whatsappInteractive?: WhatsAppInteractive;
  /** Plantilla Instagram (quick replies o link tracking). */
  instagramTemplate?: InstagramTemplate;
  /** Plantilla Telegram (Inline Keyboard, Reply Keyboard, Request Contact, etc.) */
  telegramTemplate?: TelegramTemplate;
}

export interface WhatsAppListRow {
  id: string;
  title: string;
  description?: string;
}

export interface WhatsAppListSection {
  title: string;
  rows: WhatsAppListRow[];
}

export interface WhatsAppInteractive {
  type: 'button' | 'cta_url' | 'cta_call' | 'list' | 'catalog_message';
  header?: {
    type: 'text' | 'image' | 'video' | 'document';
    text?: string;
    mediaUrl?: string;
    image?: { link?: string; id?: string };
    video?: { link?: string; id?: string };
    document?: { link?: string; id?: string };
  };
  body: {
    text: string;
  };
  footer?: {
    text: string;
  };
  action: {
    buttons?: Array<{
      type: 'reply';
      reply: {
        id: string;
        title: string;
      };
    }>;
    name?: 'cta_url' | 'cta_call' | 'catalog_message';
    parameters?: {
      display_text?: string;
      url?: string;
      phone_number?: string;
      thumbnail_product_retailer_id?: string;
    };
    button?: string; // For list menu
    sections?: WhatsAppListSection[]; // For list menu
  };
}

/** Plantilla de botones para Instagram DMs. */
export interface InstagramTemplate {
  /** quick_replies = botones de respuesta rápida con payload. link = texto con URL de tracking. */
  kind: 'quick_replies' | 'link';
  /** Texto principal del mensaje. */
  text: string;
  /** Botones de quick reply (máx 13). */
  quickReplies?: Array<{ title: string; payload: string }>;
  /** Botones de enlace (tracking URL). */
  links?: Array<{ title: string; url: string }>;
}

/** Plantilla de botones para Telegram. */
export interface TelegramTemplate {
  /** inline = botones debajo del mensaje. keyboard = botones que reemplazan teclado. */
  kind: 'inline' | 'keyboard';
  /** Texto principal del mensaje. */
  text: string;
  /** Botones para Inline Keyboard (matriz NxM). */
  inlineKeyboard?: Array<Array<{ text: string; callback_data?: string; url?: string }>>;
  /** Botones para Reply Keyboard (matriz NxM). */
  keyboard?: Array<Array<{ text: string; request_contact?: boolean; request_location?: boolean }>>;
  /** Opciones extras para el teclado normal. */
  resize_keyboard?: boolean;
  one_time_keyboard?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'bot' | 'human' | 'user';
  type: MessageType;
  text?: string;
  timestamp: Date;
  // Contenido multimedia
  mediaUrl?: string;
  mediaType?: string;
  fileName?: string;
  // Contacto
  contact?: {
    name: string;
    phone: string;
    email?: string;
  };
  // Encuesta
  poll?: Poll;
  // Formato de pago
  paymentFormat?: PaymentFormat;
  // Botones de acci?n / metadatos Gmail
  button?: {
    text?: string;
    type?: 'custom' | 'call' | 'url' | 'gmail_sent' | string;
    value?: string;
    emailSubject?: string;
    /** HTML del cuerpo en modo correo (persistido para mostrar formato en el chat) */
    emailHtml?: string;
    emailThreadId?: string;
    threadId?: string;
    emailFrom?: string;
    emailFromName?: string;
    emailMirrorImageCount?: number;
    emailMirrorImages?: { attachmentId: string; mimeType: string }[];
    emailRemoteImageUrls?: string[];
  };
  interactive?: WhatsAppInteractive;
  isBroadcast?: boolean;
  isSent?: boolean;
  status?: 'sent' | 'delivered' | 'read' | 'failed';
  isDeleted?: boolean;
  /** ID del mensaje en el proveedor (p. ej. Gmail message id en API) */
  whatsappMessageId?: string;
}

// Formato de pago para eventos
export interface PaymentFormat {
  enabled: boolean;
  media?: {
    type: 'image' | 'gif';
    url: string;
    mime?: string;
  };
  data: {
    name: string;
    bank: string;
    cci?: string;
    accountNumber?: string;
    url?: string;
    mode?: 'text' | 'url';
    /** banca = transferencia; yape/plin/otros = texto; custom = URL con bot?n CTA. */
    linkType?: 'banca' | 'yape' | 'plin' | 'otros' | 'custom';
    phoneNumber?: string;
    /** Solo plataforma OTROS: instrucciones libres. */
    otherDetails?: string;
    /** Botones personalizados. */
    customButtons?: Array<{ id: string; title: string; url: string; }>;
  };
}

// Evento programado
export interface ScheduledEvent {
  id: string;
  status: 'pending' | 'processing' | 'sent' | 'failed' | 'cancelled';
  userId?: string; // Usuario al que se enviar? el evento (chatId)
  schedule: {
    name?: string; // Nombre del evento
    date: string; // YYYY-MM-DD
    time: string; // HH:mm:ss
    timestamp: number; // Timestamp completo (VERDAD ABSOLUTA)
    repeat?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
    sendWhen?: 'now' | 'conversation_end' | 'scheduled'; // Cu?ndo enviar
    repeatConfig?: {
      type: 'count' | 'infinite';
      count?: number; // Repeticiones restantes (para tipo count)
      total?: number; // Total original
    };
    isPaused?: boolean; // Estado de pausa
  };
  content: {
    text?: string;
    texts?: string[];
    images?: Array<{
      url: string;
      name?: string;
      mime?: string;
      message?: string; // Mensaje con emoji para cada imagen
    }>;
    videos?: Array<{
      url: string;
      name?: string;
      mime?: string;
      message?: string; // Mensaje con emoji para cada video
    }>;
    audios?: Array<{
      url: string;
      name?: string;
      mime?: string;
      message?: string; // Mensaje con emoji para cada audio
    }>;
    documents?: Array<{
      url: string;
      name: string;
      mime: string;
      size?: number;
      message?: string; // Mensaje con emoji para cada documento
    }>;
    // Mantener compatibilidad hacia atr?s (legacy)
    image?: {
      url: string;
      name?: string;
      mime?: string;
    };
    video?: {
      url: string;
      name?: string;
      mime?: string;
    };
    audio?: {
      url: string;
      name?: string;
      mime?: string;
    };
    document?: {
      url: string;
      name: string;
      mime: string;
      size?: number;
    };
    paymentFormat?: PaymentFormat;
    button?: {
      text: string;
      type: 'custom' | 'call' | 'url';
      value?: string;
    };
    interactive?: WhatsAppInteractive;
    poll?: Poll;
    isBroadcast?: boolean;
    /** Red con la que se cre? el fijado (whatsapp, messenger, instagram, ?). */
    channel?: string;
  };
  createdAt: number;
  sentAt?: number; // Timestamp cuando se envi?
  error?: string; // Mensaje de error si fall?
  retries?: number; // N?mero de reintentos
  lockedUntil?: number; // Timestamp hasta cuando est? bloqueado (anti-duplicado)
}

export interface BotUser {
  id: string;
  name: string;
  channel?: string;
  email: string;
  phone: string;
  status: UserStatus;
  kanbanStatus: KanbanStatus;
  tags: string[];
  lastSeen: Date;
  isBotEnabled: boolean;
  botPausedAt?: string | Date | null;
  isBlocked?: boolean;
  avatar: string;
  messages: ChatMessage[];
  isBroadcast?: boolean;
  broadcastRecipients?: string[]; // IDs of users in the broadcast list
}

export interface CRMStats {
  totalUsers: number;
  activeChats: number;
  botResolutionRate: number;
  newLeadsToday: number;
  totalDebtors?: number;
  totalAlerts?: number;
  interactivityData: Array<{ name: string; interactions: number }>;
  leadData: Array<{ name: string; leads: number }>;
}

export interface Label {
  id: string;
  name: string;
  color: string;
  created_at?: string;
  updated_at?: string;
}

export interface BotUser {
  id: string;
  name: string;
  channel?: string;
  email: string;
  phone: string;
  status: UserStatus;
  kanbanStatus: KanbanStatus;
  tags: string[];
  labels?: Label[]; // Etiquetas asignadas (entidades completas)
  lastSeen: Date;
  isBotEnabled: boolean;
  botPausedAt?: string | Date | null;
  isBlocked?: boolean;
  avatar: string;
  messages: ChatMessage[];
  isBroadcast?: boolean;
  broadcastRecipients?: string[]; // IDs of users in the broadcast list
}
