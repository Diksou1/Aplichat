import { logger } from '../utils/logger.js';
import { UserModel } from '../models/User.js';
import { MessageModel } from '../models/Message.js';
import { processCrmBrain } from '../services/crmBrainService.js';
import { getWhatsAppService } from '../services/whatsappService.js';
import { sendMetaTextMessage, sendTelegramTextMessage } from './messagesController.js';
import { twilioService } from '../services/twilioService.js';
let lastAiEvent = null;
export const updateLastAiEvent = (payload) => {
    const isUserMessage = payload?.data?.sender === 'user' || payload?.sender === 'user';
    lastAiEvent = {
        ...payload,
        _received_at: new Date().toISOString(),
        _status: isUserMessage ? 'USER_MESSAGE_CAPTURED' : 'SYSTEM_EVENT_CAPTURED'
    };
    return lastAiEvent;
};
export const getLastAiEvent = (req, res) => {
    res.json(lastAiEvent || { message: 'Esperando señal del CRM...' });
};
export const testWebhookPath = (req, res) => {
    res.json({ status: 'online', endpoint: '/api/webhooks/bot-crm', message: 'El CRM está listo para recibir mensajes.' });
};
export const handleAiAutomationWebhook = async (req, res) => {
    const requestId = Math.random().toString(36).substring(7);
    try {
        const payload = req.body;
        logger.info(`[AI_WEBHOOK_${requestId}] Payload recibido:`, JSON.stringify(payload));
        updateLastAiEvent(payload);
        const { action, userId, signal, response } = payload;
        if (action === 'signal' || signal || response) {
            if (userId) {
                logger.info(`[AI_WEBHOOK_${requestId}] Procesando para userId: ${userId}`);
                // Registrar en el brain (visuales)
                try {
                    await processCrmBrain(userId, signal || payload.query || 'response_signal', 'bot');
                }
                catch (brainErr) {
                    logger.error(`[AI_WEBHOOK_${requestId}] Error en processCrmBrain:`, brainErr);
                }
                if (response) {
                    logger.info(`[AI_WEBHOOK_${requestId}] Detectada respuesta para enviar: "${response.substring(0, 50)}..."`);
                    const user = await UserModel.findById(userId);
                    if (!user) {
                        logger.error(`[AI_WEBHOOK_${requestId}] USUARIO NO ENCONTRADO en BD: ${userId}`);
                        return res.status(404).json({ error: 'Usuario no encontrado' });
                    }
                    // Si PIX manda "Pagar en Yape: https://…url kilométrica…", no reenviar texto:
                    // usar tarjeta local imagen+botón con redirect corto.
                    let outboundText = String(response || '');
                    const payDump = outboundText;
                    const looksLikeLongPayUrl = /Pagar en\s+/i.test(payDump) &&
                        (/github\.io\/sistema-cobros/i.test(payDump) ||
                            /sistema-cobros/i.test(payDump) ||
                            payDump.length > 400 ||
                            /\?d=[A-Za-z0-9_-]{80,}/.test(payDump));
                    if (looksLikeLongPayUrl && user.company_id) {
                        try {
                            const { listErpMetPagos } = await import('../services/erpMetPagoService.js');
                            const { sendCobrosPaymentMethodCard } = await import('../services/cobrosPaymentService.js');
                            const slotId = user.slot_id || 'slot-1';
                            const { methods } = await listErpMetPagos(user.company_id, slotId, { force: true });
                            const lower = payDump.toLowerCase();
                            const method = methods.find((m) => lower.includes(String(m.method || '').toLowerCase()) && m.method) ||
                                methods.find((m) => lower.includes(String(m.entityName || '').toLowerCase()) && m.entityName) ||
                                methods.find((m) => /yape/i.test(payDump) && /yape/i.test(String(m.method || m.entityName || ''))) ||
                                methods[0];
                            if (method) {
                                const ok = await sendCobrosPaymentMethodCard(user, method.id, slotId);
                                if (ok) {
                                    logger.info(`[AI_WEBHOOK_${requestId}] Respuesta pago larga → tarjeta cobros ${method.id}`);
                                    return res.json({ success: true, convertedToCobrosCard: true, metPagoId: method.id });
                                }
                            }
                        }
                        catch (convErr) {
                            logger.warn(`[AI_WEBHOOK_${requestId}] No se pudo convertir pago a tarjeta`, {
                                message: convErr?.message,
                            });
                        }
                        // Nunca enviar ni guardar el monstruo en el CRM: solo etiqueta corta.
                        const labelMatch = payDump.match(/Pagar\s+en\s+[^\n:]+/i);
                        outboundText = (labelMatch?.[0] || 'Pagar').trim();
                        logger.warn(`[AI_WEBHOOK_${requestId}] Dump de pago truncado a texto corto para CRM/canal`);
                    }
                    let providerMessageId = '';
                    const channel = (user.channel || 'whatsapp').toLowerCase();
                    const recipientId = String(user.phone || '').trim();
                    logger.info(`[AI_WEBHOOK_${requestId}] Enviando a ${recipientId} via ${channel} (User: ${user.id})`);
                    try {
                        if (channel === 'whatsapp') {
                            const whatsappService = await getWhatsAppService(user.company_id, user.slot_id || 'slot-1');
                            providerMessageId = await whatsappService.sendTextMessage(recipientId, outboundText);
                            logger.info(`[AI_WEBHOOK_${requestId}] WhatsApp enviado. ID: ${providerMessageId}`);
                        }
                        else if (channel === 'instagram' || channel === 'messenger') {
                            providerMessageId = await sendMetaTextMessage(recipientId, outboundText, channel, user.company_id, user.slot_id);
                            logger.info(`[AI_WEBHOOK_${requestId}] Meta enviado. ID: ${providerMessageId}`);
                        }
                        else if (channel === 'telegram') {
                            providerMessageId = await sendTelegramTextMessage(recipientId, outboundText, undefined, user.company_id, user.slot_id);
                            logger.info(`[AI_WEBHOOK_${requestId}] Telegram enviado. ID: ${providerMessageId}`);
                        }
                        else if (channel === 'sms') {
                            const { sid } = await twilioService.sendSMS(recipientId, outboundText, user.company_id, user.slot_id || 'slot-1');
                            providerMessageId = sid;
                            logger.info(`[AI_WEBHOOK_${requestId}] SMS enviado. SID: ${providerMessageId}`);
                        }
                        else {
                            logger.warn(`[AI_WEBHOOK_${requestId}] Canal no soportado: ${channel}`);
                        }
                        if (providerMessageId) {
                            await MessageModel.create({
                                user_id: user.id,
                                whatsapp_message_id: providerMessageId,
                                sender: 'bot',
                                text: outboundText,
                                status: 'sent',
                                company_id: user.company_id,
                                slot_id: user.slot_id
                            });
                            logger.info(`[AI_WEBHOOK_${requestId}] Registro de mensaje creado en BD`);
                        }
                    }
                    catch (sendError) {
                        logger.error(`[AI_WEBHOOK_${requestId}] ERROR FATAL AL ENVIAR:`, {
                            message: sendError.message,
                            stack: sendError.stack,
                            data: sendError.response?.data
                        });
                        // No retornamos error al ERP para que no reintente infinitamente si es un error de Meta
                    }
                }
            }
            else {
                logger.warn(`[AI_WEBHOOK_${requestId}] Payload sin userId`);
            }
        }
        else {
            logger.warn(`[AI_WEBHOOK_${requestId}] Payload no reconocido como señal o respuesta`);
        }
        return res.status(200).json({
            success: true,
            message: 'Capturado',
            requestId,
            received: lastAiEvent._received_at
        });
    }
    catch (error) {
        logger.error(`[AI_WEBHOOK_${requestId}] Error interno:`, error);
        return res.status(500).json({ error: 'Error interno', requestId });
    }
};
//# sourceMappingURL=aiAutomationController.js.map