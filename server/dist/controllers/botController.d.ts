/**
 * Controlador para información del Bot
 */
import { Request, Response } from 'express';
/** Tras conectar/desconectar o cambiar credenciales, forzar lectura fresca. */
export declare function invalidateBotProfileCache(channel?: 'whatsapp' | 'email' | 'instagram' | 'messenger' | 'telegram' | 'sms' | 'tiktok' | 'all', slotId?: string, companyId?: string): void;
/**
 * Perfil según canal: WhatsApp (Meta) o Email (Gmail API getProfile).
 */
export declare const getBotProfile: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=botController.d.ts.map