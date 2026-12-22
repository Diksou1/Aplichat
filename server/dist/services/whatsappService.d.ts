interface MessageStatus {
    id: string;
    status: 'sent' | 'delivered' | 'read' | 'failed';
    timestamp: string;
    recipient_id: string;
}
declare class WhatsAppService {
    private client;
    private phoneNumberId;
    constructor();
    /**
     * Envía un mensaje de texto a un número de WhatsApp
     * @param to Número de teléfono (formato: 51987654321)
     * @param text Texto del mensaje
     * @returns ID del mensaje enviado
     */
    sendTextMessage(to: string, text: string): Promise<string>;
    /**
     * Obtiene información de un número de teléfono
     * @param phoneNumber Número de teléfono
     * @returns Información del contacto
     */
    getPhoneNumberInfo(phoneNumber: string): Promise<any>;
    /**
     * Verifica el estado de un mensaje
     * @param messageId ID del mensaje
     * @returns Estado del mensaje
     */
    getMessageStatus(messageId: string): Promise<MessageStatus | null>;
    /**
     * Marca un mensaje como leído (opcional, para futuras implementaciones)
     * @param messageId ID del mensaje
     */
    markAsRead(messageId: string): Promise<void>;
    /**
     * Envía un mensaje multimedia (imagen, video, audio, documento)
     * @param to Número de teléfono
     * @param type Tipo de media
     * @param mediaIdOrUrl ID de media en Meta o URL directa
     * @param caption Pie de foto/video (opcional)
     */
    sendMediaMessage(to: string, type: 'image' | 'video' | 'audio' | 'document', mediaIdOrUrl: string, caption?: string): Promise<string>;
    /**
     * Sube un archivo a Meta para obtener un media_id
     * @param filePath Ruta local del archivo
     * @param type Tipo de media según Meta (audio, image, video, document, sticker)
     * @param mimeType MIME type real del archivo
     */
    uploadMedia(filePath: string, type: 'audio' | 'document' | 'image' | 'video' | 'sticker' | 'voice', mimeType: string): Promise<string>;
    /**
     * Descarga un archivo multimedia desde Meta
     * @param mediaId ID de media
     * @param fileName Nombre sugerido para el archivo
     */
    downloadMedia(mediaId: string, fileName: string): Promise<string>;
    /**
     * Envía un mensaje interactivo (botones, listas, catálogo)
     * @param to Número de teléfono
     * @param interactive Objeto interactivo según Meta API
     */
    sendInteractiveMessage(to: string, interactive: any): Promise<string>;
    /**
     * Obtiene detalles del número de teléfono (nombre verificado, etc)
     */
    getPhoneNumberDetails(): Promise<any>;
    /**
     * Obtiene el perfil de negocio de WhatsApp
     */
    getBusinessProfile(): Promise<any>;
    /**
     * Envía un mensaje basado en una plantilla (Template) de WhatsApp
     * Útil para iniciar conversaciones fuera de la ventana de 24 horas.
     * @param to Número de teléfono
     * @param templateName Nombre de la plantilla (ej: 'hello_world')
     * @param languageCode Código de idioma (ej: 'en_US' o 'es')
     * @param components Componentes variables (opcional)
     */
    sendTemplateMessage(to: string, templateName: string, languageCode?: string, components?: any[]): Promise<string>;
}
export declare const whatsappService: WhatsAppService;
/** Instancia WhatsApp con credenciales del tenant (Settings/ENV). */
export declare function getWhatsAppService(companyId?: string | null, slotId?: string): Promise<WhatsAppService>;
export {};
//# sourceMappingURL=whatsappService.d.ts.map