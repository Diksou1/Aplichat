import { Request, Response } from 'express';
/** Invalida el cache de status para una empresa/slot (llamar al conectar/desconectar). */
export declare function invalidateIntegStatusCache(companyId: string, slotId?: string): void;
export declare const getIntegrationsStatus: (req: Request, res: Response) => Promise<void>;
export declare const connectWhatsApp: (req: Request, res: Response) => Promise<void>;
export declare const getWhatsAppConfig: (req: Request, res: Response) => Promise<void>;
export declare const saveWhatsAppConfig: (req: Request, res: Response) => Promise<void>;
export declare const embeddedSignupWhatsApp: (req: Request, res: Response) => Promise<void>;
export declare const getGmailConfig: (req: Request, res: Response) => Promise<void>;
export declare const saveGmailConfig: (req: Request, res: Response) => Promise<void>;
export declare const getTwilioConfig: (req: Request, res: Response) => Promise<void>;
export declare const saveTwilioConfig: (req: Request, res: Response) => Promise<void>;
export declare const testTwilioConfig: (req: Request, res: Response) => Promise<void>;
export declare const disconnectWhatsApp: (req: Request, res: Response) => Promise<void>;
export declare const getErpConfig: (req: Request, res: Response) => Promise<void>;
export declare const saveErpConfig: (req: Request, res: Response) => Promise<void>;
/** Estado del método de pago (Bolsa de Cobros) — verifica Met-pago* en el ERP. */
export declare const getPaymentMethodStatus: (req: Request, res: Response) => Promise<void>;
export declare const setPaymentMethodStatus: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=integrationsController.d.ts.map