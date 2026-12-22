/**
 * Webhook Instagram (+ Messenger vía objeto `page`): DMs entran aquí, no en /webhook/whatsapp.
 */
import type { Request, Response, NextFunction } from 'express';
export declare const verifyInstagramWebhook: (req: Request, res: Response) => void;
/** Firma Meta (mismo App Secret que en developers) — solo producción; el body ya viene como JSON. */
export declare const verifyInstagramPostSignature: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const handleInstagramWebhook: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=instagramWebhookController.d.ts.map