/**
 * Credenciales Meta (App ID / Secret) + OAuth Instagram y token manual (Graph API).
 */
import type { Request, Response } from 'express';
export declare const saveMetaCredentials: (req: Request, res: Response) => Promise<void>;
export declare const getMeta: (req: Request, res: Response) => Promise<void>;
export declare const getStatus: (req: Request, res: Response) => Promise<void>;
export declare const saveManualConnection: (req: Request, res: Response) => Promise<void>;
export declare const disconnect: (req: Request, res: Response) => Promise<void>;
export declare const completeOAuthFromCode: (req: Request, res: Response) => Promise<void>;
export declare const startOAuth: (req: Request, res: Response) => Promise<void>;
export declare const oauthCallback: (req: any, res: Response) => Promise<void>;
export declare const linkAccessToken: (accessToken: string, companyId?: string, slotId?: string) => Promise<void>;
export declare const debugConnection: (req: Request, res: Response) => Promise<void>;
export declare const syncInstagramInboxHandler: (req: Request, res: Response) => Promise<void>;
export declare const ensureInstagramWebhooksHandler: (req: Request, res: Response) => Promise<void>;
export declare const instagramUserAvatar: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=instagramOAuthController.d.ts.map