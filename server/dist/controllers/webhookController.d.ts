/**
 * Controlador para manejar webhooks de WhatsApp (Meta)
 */
import { Request, Response } from 'express';
/**
 * Verificación del webhook (GET)
 */
export declare const verifyWebhook: (req: Request, res: Response) => void;
/**
 * Procesamiento de webhooks (POST)
 */
export declare const handleWebhook: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=webhookController.d.ts.map