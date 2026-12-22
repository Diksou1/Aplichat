/**
 * Middleware para verificar la firma de los webhooks de Meta
 * Meta envía un hash SHA256 en el header X-Hub-Signature-256
 */
import { Request, Response, NextFunction } from 'express';
/**
 * Verifica la firma del webhook de Meta
 * Meta usa HMAC SHA256 con el App Secret
 */
export declare const verifyWebhookSignature: (req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=webhookVerify.d.ts.map