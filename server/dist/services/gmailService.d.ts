/** Parte MIME de Gmail (payload o hijo); el Subject a veces no está en la raíz en multipart. */
type GmailPayloadPart = {
    headers?: {
        name?: string;
        value?: string;
    }[];
    parts?: GmailPayloadPart[];
};
export interface SendReplyParams {
    gmailMessageId: string;
    bodyText: string;
    /** HTML del cuerpo (editor enriquecido). Si viene, se envía multipart/alternative con texto plano + HTML. */
    bodyHtml?: string;
    /** Asunto mostrado en el CRM (cabecera del hilo) */
    fallbackSubject: string;
    /** Destinatario si no se puede leer From del mensaje original */
    toEmailFallback: string | null;
}
export interface SendReplyResult {
    gmailMessageId: string;
    threadId: string;
}
/**
 * Responde en el mismo hilo de Gmail usando users.messages.send.
 */
export declare function sendReplyInThread(params: SendReplyParams, companyId?: string, slotId?: string): Promise<SendReplyResult>;
export interface SendOutboundParams {
    toEmail: string;
    subject: string;
    bodyText: string;
    bodyHtml?: string;
}
/**
 * Envía un correo nuevo (no reply) vía Gmail API — recordatorios / campañas.
 */
export declare function sendGmailOutbound(params: SendOutboundParams, companyId?: string, slotId?: string): Promise<SendReplyResult>;
/**
 * Fecha/hora real del mensaje en Gmail (epoch ms), campo internalDate de la API.
 * @see https://developers.google.com/gmail/api/reference/rest/v1/users.messages
 */
export declare function getGmailMessageInternalDateMs(gmailMessageId: string, companyId?: string, slotId?: string): Promise<number | null>;
export declare function getGmailMessageMetadata(gmailMessageId: string, companyId?: string, slotId?: string): Promise<{
    internalDateMs: number | null;
    subject: string;
    threadId: string;
}>;
/**
 * Dirección de la cuenta autorizada (Gmail API users.getProfile).
 * @see https://developers.google.com/gmail/api/reference/rest/v1/users/getProfile
 */
export declare function getGmailAccountEmailAddress(companyId?: string, slotId?: string): Promise<string | null>;
/** True si hay refresh_token guardado para la empresa/slot. */
export declare function hasGmailRefreshToken(companyId?: string, slotId?: string): Promise<boolean>;
/** Alias usado por gmailMirrorController (token global / slot-1). */
export declare function refreshAccessTokenIfNeeded(companyId?: string, slotId?: string): Promise<string>;
export declare function fetchGmailMessagePayload(gmailMessageId: string, companyId?: string, slotId?: string): Promise<GmailPayloadPart>;
export declare function fetchGmailAttachmentBytes(gmailMessageId: string, attachmentId: string, companyId?: string, slotId?: string): Promise<Buffer>;
/**
 * Importa mensajes recientes de INBOX de Gmail al CRM (users/messages channel=email).
 * Sin esto, OAuth "conectado" no muestra correos en Recibidos.
 */
export declare function syncGmailInbox(companyId: string, slotId?: string, opts?: {
    force?: boolean;
    maxResults?: number;
}): Promise<{
    imported: number;
    scanned: number;
}>;
export {};
//# sourceMappingURL=gmailService.d.ts.map