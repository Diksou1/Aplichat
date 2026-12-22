/**
 * Representación de un mensaje almacenado en la tabla `messages`.
 */
export interface Message {
    id: string;
    user_id: string;
    whatsapp_message_id?: string;
    sender: 'human' | 'bot' | 'user';
    type?: string;
    text?: string;
    media_url?: string;
    mime_type?: string;
    file_name?: string;
    status?: string;
    timestamp?: Date;
    is_deleted?: boolean;
    interactive?: any;
    button?: any;
    contact?: any;
    payment_format?: any;
    file_size?: number;
    file_hash?: string;
    company_id?: string | null;
    slot_id: string;
}
export declare class MessageModel {
    static create(data: Partial<Message>, opts?: {
        skipSideEffects?: boolean;
    }): Promise<Message>;
    static findById(id: string): Promise<Message | null>;
    /** Busca por ID de mensaje de WhatsApp (p. ej. para citas / respuestas a botones). */
    static findByWhatsAppMessageId(whatsappMessageId: string, slotId?: string): Promise<Message | null>;
    static findByUserId(userId: string, slotId?: string, limit?: number, offset?: number): Promise<Message[]>;
    static getLastMessage(userId: string, slotId?: string): Promise<Message | null>;
    /**
     * Últimos N mensajes por usuario (para bandeja Gmail: un contacto = varios hilos/asuntos).
     * Devuelve Map userId → mensajes ordenados ASC por timestamp.
     */
    static findRecentByUserIds(userIds: string[], slotId?: string, perUserLimit?: number): Promise<Map<string, Message[]>>;
    static countByUserId(userId: string, slotId?: string): Promise<number>;
    static isFirstMessage(userId: string, slotId?: string): Promise<boolean>;
    static updateStatus(whatsappMessageId: string, status: string, slotId?: string): Promise<Message | null>;
    /** Borrado físico del registro. */
    static deleteById(id: string): Promise<void>;
    /** Marca el mensaje como eliminado (soft‑delete). */
    static markDeleted(id: string): Promise<void>;
    /** Elimina el archivo multimedia asociado (si existe) y luego marca el registro como eliminado. */
    static deleteMessageAndFile(id: string): Promise<void>;
    /** Borra físicamente todos los mensajes de un usuario (para vaciar conversación). */
    static deleteByUserId(userId: string, slotId?: string): Promise<void>;
    /**
     * Oculta mensajes desde `since` (inclusive) para un contacto bloqueado.
     * No borra el historial anterior al bloqueo.
     */
    static softDeleteFromUserSince(userId: string, since: Date): Promise<number>;
}
//# sourceMappingURL=Message.d.ts.map