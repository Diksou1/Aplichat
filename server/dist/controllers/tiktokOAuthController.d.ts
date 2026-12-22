/**
 * OAuth TikTok (Login Kit) + status / disconnect / credenciales de app.
 */
import type { Request, Response } from 'express';
export declare const getTikTokMeta: (req: Request, res: Response) => Promise<void>;
export declare const saveTikTokAppCredentials: (req: Request, res: Response) => Promise<void>;
export declare const getTikTokStatus: (req: Request, res: Response) => Promise<void>;
/** GET /tiktok/oauth/login — inicia OAuth (requiere JWT). */
export declare const startTikTokOAuth: (req: Request, res: Response) => Promise<void>;
/** GET /tiktok/oauth/callback — público (TikTok redirige aquí). */
export declare const tiktokOAuthCallback: (req: Request, res: Response) => Promise<void>;
export declare const disconnectTikTok: (req: Request, res: Response) => Promise<void>;
/** Sincroniza conversaciones TikTok Business Messaging (o explica por qué Login Kit no trae DMs). */
export declare const syncTikTokInboxHandler: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=tiktokOAuthController.d.ts.map