import { Request, Response } from 'express';
/** Invalida el caché de conversaciones para un tenant/slot/canal (llamar al recibir webhook). */
export declare function invalidateConversationsCache(companyId: string, slotId: string, channel?: string): void;
/** Invalida el caché de mensajes para un usuario específico. */
export declare function invalidateMessagesCache(userId: string, slotId: string, channel: string): void;
/**
 * Obtiene todas las conversaciones (usuarios con resumen)
 */
export declare const getConversations: (req: Request, res: Response) => Promise<void>;
/**
 * Obtiene los mensajes de una conversación específica
 */
export declare const getConversationMessages: (req: Request, res: Response) => Promise<void>;
/**
 * Elimina todos los mensajes de una conversación
 */
export declare const clearConversationMessages: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=conversationsController.d.ts.map