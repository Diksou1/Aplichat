/**
 * Servicio de Bot - Lógica de negocio para respuestas automáticas
 */
import { User } from '../models/User.js';
export declare class BotService {
    /**
     * Verifica si estamos en horario de atención
     */
    static isBusinessHours(slotId?: string): Promise<boolean>;
    /**
     * Procesa un mensaje entrante y decide la acción
     */
    static processIncomingMessage(userId: string, messageText: string, whatsappMessageId: string): Promise<void>;
    /**
     * Envía mensaje de bienvenida
     */
    static sendWelcomeMessage(user: User): Promise<void>;
    /**
     * Envía mensaje de ausencia por horario
     */
    static sendAwayMessage(user: User): Promise<void>;
    /**
     * Activa o desactiva el bot para un usuario
     */
    static toggleBotForUser(userId: string, enabled: boolean): Promise<User>;
}
//# sourceMappingURL=botService.d.ts.map