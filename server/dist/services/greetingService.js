import { MessageModel } from '../models/Message.js';
import { SettingsModel } from '../models/Settings.js';
import { getWhatsAppService } from './whatsappService.js';
import { replaceBotVariables } from '../utils/variableReplacer.js';
import { isGreetingMessage } from '../utils/greetingIntent.js';
import { logger } from '../utils/logger.js';
/**
 * Responde a saludos con el mensaje de bienvenida configurado.
 * @returns true si se envió respuesta
 */
export async function sendGreetingReply(user, messageText, slotId = 'slot-1') {
    if (!isGreetingMessage(messageText))
        return false;
    const channel = String(user.channel || 'whatsapp').toLowerCase();
    if (channel !== 'whatsapp')
        return false;
    const companyId = user.company_id;
    let replyText = await SettingsModel.getWelcomeMessage(companyId, slotId);
    replyText = await replaceBotVariables(replyText, user, channel);
    const whatsappService = await getWhatsAppService(companyId, slotId);
    const messageId = await whatsappService.sendTextMessage(user.phone, replyText);
    await MessageModel.create({
        user_id: user.id,
        whatsapp_message_id: messageId,
        sender: 'bot',
        type: 'text',
        text: replyText,
        status: 'sent',
        timestamp: new Date(),
        company_id: companyId,
        slot_id: slotId,
    });
    logger.info('GREETING: saludo respondido', { userId: user.id });
    return true;
}
//# sourceMappingURL=greetingService.js.map