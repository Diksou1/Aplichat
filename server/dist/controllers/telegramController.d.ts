import type { Request, Response } from 'express';
export declare const getTelegramStatus: (req: Request, res: Response) => Promise<void>;
export declare const connectTelegram: (req: Request, res: Response) => Promise<void>;
export declare const disconnectTelegram: (req: Request, res: Response) => Promise<void>;
export declare const telegramBotAvatar: (req: Request, res: Response) => Promise<void>;
export declare const telegramWebhook: (req: Request, res: Response) => Promise<void>;
export declare const telegramUserAvatar: (req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=telegramController.d.ts.map