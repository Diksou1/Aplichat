import { User } from '../models/User.js';
/** ¿Flujo del bot pausado para toda una red (WhatsApp, IG, etc.)? */
export declare function isChannelBotFlowPaused(companyId: string | undefined | null, slotId: string | undefined | null, channel: string | undefined | null): Promise<boolean>;
export declare function getChannelBotFlowPauseState(companyId: string, slotId: string, channel: string): Promise<{
    paused: boolean;
    channel: string;
}>;
/**
 * Pausa o reanuda el flujo del bot para TODOS los chats de una red (canal).
 * Detiene el reenvío CRM → ERP (PIX) en esa red.
 */
export declare function setChannelBotFlowPaused(params: {
    companyId: string;
    slotId?: string;
    channel: string;
    paused: boolean;
}): Promise<{
    paused: boolean;
    channel: string;
    usersUpdated: number;
}>;
/** Reanuda bots cuya pausa manual ya superó 1 hora. */
export declare function resumeExpiredBotPauses(filters: {
    channel: string;
    slotId: string;
    companyId?: string;
}): Promise<number>;
/** Tras mensaje entrante: reanudar si expiró la pausa o limpiar pausas legacy sin timestamp. */
export declare function ensureBotReadyForConversation(user: User): Promise<User>;
//# sourceMappingURL=botPauseService.d.ts.map