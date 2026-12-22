/**
 * Servicio de Bot - Lógica de negocio para respuestas automáticas
 */
import { UserModel } from '../models/User.js';
import { MessageModel } from '../models/Message.js';
import { SettingsModel } from '../models/Settings.js';
import { getWhatsAppService } from './whatsappService.js';
import { logger } from '../utils/logger.js';
import { replaceBotVariables } from '../utils/variableReplacer.js';
import { AiBotService } from './aiBotService.js';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { query } from '../config/database.js';
import sharp from 'sharp';
export class BotService {
    /**
     * Verifica si estamos en horario de atención
     */
    static async isBusinessHours(slotId = 'slot-1') {
        try {
            const hours = await SettingsModel.getBusinessHours(undefined, slotId);
            const now = new Date();
            const timezone = hours.timezone || 'America/Lima';
            const nowInTimezone = new Date(now.toLocaleString('en-US', { timeZone: timezone }));
            const currentHour = nowInTimezone.getHours();
            const currentMinute = nowInTimezone.getMinutes();
            const currentDay = nowInTimezone.getDay();
            const dayOfWeek = currentDay === 0 ? 7 : currentDay;
            if (!hours.days.includes(dayOfWeek))
                return false;
            const [startHour, startMinute] = hours.start.split(':').map(Number);
            const [endHour, endMinute] = hours.end.split(':').map(Number);
            const startTime = startHour * 60 + startMinute;
            const endTime = endHour * 60 + endMinute;
            const currentTime = currentHour * 60 + currentMinute;
            return currentTime >= startTime && currentTime <= endTime;
        }
        catch (error) {
            logger.error('Error al verificar horario de negocio', error);
            return true;
        }
    }
    /**
     * Procesa un mensaje entrante y decide la acción
     */
    static async processIncomingMessage(userId, messageText, whatsappMessageId) {
        try {
            const user = await UserModel.findById(userId);
            if (!user)
                return void logger.error('Usuario no encontrado', { userId });
            // Verificar si el bot está habilitado
            if (!user.is_bot_enabled)
                return;
            const slotId = user.slot_id || 'slot-1';
            try {
                const { isChannelBotFlowPaused } = await import('./botPauseService.js');
                if (await isChannelBotFlowPaused(user.company_id, slotId, user.channel)) {
                    logger.info('BotService: flujo de canal pausado, no se responde', {
                        userId,
                        channel: user.channel,
                    });
                    return;
                }
            }
            catch {
                /* ignore */
            }
            // Intentar manejar con IA primero (solo productos/precios/stock)
            const result = await AiBotService.handleMessage(messageText);
            if (result) {
                const { answer, send_image_of } = result;
                const whatsappService = await getWhatsAppService(user.company_id, slotId);
                let messageId;
                if (send_image_of) {
                    // Buscar el producto en la BD para obtener la imagen
                    const prodRes = await query('SELECT images FROM products WHERE name = $1 LIMIT 1', [send_image_of]);
                    const product = prodRes.rows[0];
                    const firstImage = product?.images?.[0];
                    if (firstImage && (firstImage.preview || firstImage.url)) {
                        try {
                            let mediaId;
                            const imgUrlOrBase64 = firstImage.preview || firstImage.url;
                            if (imgUrlOrBase64.startsWith('data:image')) {
                                // Es Base64, procesar con sharp para asegurar formato compatible (JPEG)
                                const base64Data = imgUrlOrBase64.split(';base64,').pop();
                                const buffer = Buffer.from(base64Data, 'base64');
                                // Convertir a JPEG ya que Meta no acepta webp para mensajes de imagen (solo stickers)
                                const jpegBuffer = await sharp(buffer)
                                    .jpeg({ quality: 80 })
                                    .toBuffer();
                                const tempPath = path.join(os.tmpdir(), `product_${Date.now()}.jpg`);
                                fs.writeFileSync(tempPath, jpegBuffer);
                                mediaId = await whatsappService.uploadMedia(tempPath, 'image', 'image/jpeg');
                                // Borrar temp
                                try {
                                    fs.unlinkSync(tempPath);
                                }
                                catch { }
                            }
                            else if (imgUrlOrBase64.startsWith('http')) {
                                mediaId = imgUrlOrBase64; // Es URL pública
                            }
                            if (mediaId) {
                                messageId = await whatsappService.sendMediaMessage(user.phone, 'image', mediaId, answer);
                            }
                        }
                        catch (err) {
                            logger.error('Error enviando imagen de producto, cayendo a texto:', err);
                        }
                    }
                }
                // Si no se envió imagen (o falló), enviar texto plano
                if (!messageId) {
                    messageId = await whatsappService.sendTextMessage(user.phone, answer);
                }
                await MessageModel.create({
                    user_id: user.id,
                    whatsapp_message_id: messageId,
                    sender: 'bot',
                    text: answer,
                    status: 'sent',
                    timestamp: new Date(),
                    slot_id: slotId
                });
                return; // La IA ya contestó, salimos.
            }
        }
        catch (error) {
            logger.error('Error al procesar mensaje entrante', { userId, error });
        }
    }
    /**
     * Envía mensaje de bienvenida
     */
    static async sendWelcomeMessage(user) {
        try {
            const slotId = user.slot_id || 'slot-1';
            const welcomeText = await SettingsModel.getWelcomeMessage(undefined, slotId);
            const processedText = await replaceBotVariables(welcomeText, user, user.channel);
            logger.info('Enviando mensaje de bienvenida', { userId: user.id, phone: user.phone });
            const whatsappService = await getWhatsAppService(user.company_id, slotId);
            const messageId = await whatsappService.sendTextMessage(user.phone, processedText);
            await MessageModel.create({
                user_id: user.id,
                whatsapp_message_id: messageId,
                sender: 'bot',
                text: processedText,
                status: 'sent',
                slot_id: user.slot_id || 'slot-1'
            });
        }
        catch (error) {
            logger.error('Error al enviar mensaje de bienvenida', { userId: user.id, error });
        }
    }
    /**
     * Envía mensaje de ausencia por horario
     */
    static async sendAwayMessage(user) {
        try {
            const slotId = user.slot_id || 'slot-1';
            const awayText = await SettingsModel.getAwayMessage(undefined, slotId);
            const processedText = await replaceBotVariables(awayText, user, user.channel);
            logger.info('Enviando mensaje de ausencia', { userId: user.id, phone: user.phone });
            const whatsappService = await getWhatsAppService(user.company_id, slotId);
            const messageId = await whatsappService.sendTextMessage(user.phone, processedText);
            await MessageModel.create({
                user_id: user.id,
                whatsapp_message_id: messageId,
                sender: 'bot',
                text: processedText,
                status: 'sent',
                slot_id: user.slot_id || 'slot-1'
            });
        }
        catch (error) {
            logger.error('Error al enviar mensaje de ausencia', { userId: user.id, error });
        }
    }
    /**
     * Activa o desactiva el bot para un usuario
     */
    static async toggleBotForUser(userId, enabled) {
        return await UserModel.update(userId, { is_bot_enabled: enabled });
    }
}
//# sourceMappingURL=botService.js.map