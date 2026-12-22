/**
 * Controlador para envío de mensajes
 */
import { Request, Response } from 'express';
export declare function sendMetaTextMessage(recipientId: string, text: string, channel: 'instagram' | 'messenger', companyId?: string, slotId?: string): Promise<string>;
export declare function sendMetaStructuredMessage(recipientId: string, structuredMessage: Record<string, unknown>, channel: 'instagram' | 'messenger', companyId?: string, slotId?: string): Promise<string>;
export declare function sendTelegramTextMessage(chatId: string, text: string, replyMarkup?: any, companyId?: string, slotId?: string): Promise<string>;
export declare const sendMessage: (req: Request, res: Response) => Promise<void>;
/**
 * Envía un mensaje multimedia
 */
export declare const sendMedia: (req: Request, res: Response) => Promise<void>;
/**
 * Sube un archivo al servidor sin enviarlo
 */
export declare const deleteMessage: (req: Request, res: Response) => Promise<void>;
export declare const uploadFile: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=messagesController.d.ts.map