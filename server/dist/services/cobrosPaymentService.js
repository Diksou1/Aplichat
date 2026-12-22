import { MessageModel } from '../models/Message.js';
import { logger } from '../utils/logger.js';
import { getWhatsAppService } from './whatsappService.js';
import { listErpMetPagos } from './erpMetPagoService.js';
import { normalizeWhatsAppCtaUrl } from '../utils/ctaUrl.js';
import { sendMetaStructuredMessage, sendMetaTextMessage, sendTelegramTextMessage, } from '../controllers/messagesController.js';
export const COBROS_PAY_PREFIX = 'COBROS_PAY|';
/** Meta web_url / botón suele fallar por encima de ~500 caracteres. */
const META_WEB_URL_SAFE_MAX = 480;
function apiPublicBase() {
    return String(process.env.API_PUBLIC_URL ||
        'https://iconos-crm-backend-678007643078.southamerica-east1.run.app').replace(/\/$/, '');
}
export function isCobrosPayPayload(text) {
    return !!text && text.trim().toUpperCase().startsWith(COBROS_PAY_PREFIX);
}
export function parseCobrosPayPayload(text) {
    if (!isCobrosPayPayload(text))
        return null;
    const id = text.trim().slice(COBROS_PAY_PREFIX.length).trim();
    return id || null;
}
function buttonTitle(method) {
    const label = (method.entityName || method.method || method.id || 'Pago').trim();
    return label.slice(0, 20);
}
function payUrlRaw(method) {
    return normalizeWhatsAppCtaUrl(String(method.shortUrl || method.longUrl || '').trim());
}
/** URL corta pública → redirige a la bolsa real (evita fallos de template en IG). */
export function buildCobrosPayShortLink(companyId, metPagoId, slotId = 'slot-1') {
    const base = apiPublicBase();
    const q = slotId && slotId !== 'slot-1' ? `?slotId=${encodeURIComponent(slotId)}` : '';
    return `${base}/api/public/pay/${encodeURIComponent(companyId)}/${encodeURIComponent(metPagoId)}${q}`;
}
/**
 * URL segura para botones Meta/WhatsApp.
 * Si shortUrl/longUrl es corta, se usa tal cual; si no, redirect corto.
 */
export function metaSafePayUrl(companyId, method, slotId = 'slot-1') {
    const raw = payUrlRaw(method);
    if (!raw)
        return '';
    if (raw.length <= META_WEB_URL_SAFE_MAX)
        return raw;
    return buildCobrosPayShortLink(companyId, method.id, slotId);
}
function payUrl(method) {
    return payUrlRaw(method);
}
async function saveBotMessage(args) {
    await MessageModel.create({
        user_id: args.user.id,
        whatsapp_message_id: args.messageId,
        sender: 'bot',
        type: args.type,
        text: args.text,
        media_url: args.mediaUrl,
        interactive: args.interactive,
        button: args.button,
        status: 'sent',
        timestamp: new Date(),
        company_id: args.user.company_id,
        slot_id: args.slotId,
    });
}
/** Envía botones para elegir método de pago (máx. 3). */
export async function sendCobrosPaymentChooser(user, slotId = 'slot-1') {
    const companyId = user.company_id;
    if (!companyId)
        return false;
    const { methods } = await listErpMetPagos(companyId, slotId, { force: true });
    const usable = methods.filter((m) => payUrl(m)).slice(0, 3);
    if (!usable.length) {
        logger.warn('COBROS PAY: sin métodos con URL', { userId: user.id, companyId });
        return false;
    }
    const channel = String(user.channel || 'whatsapp').toLowerCase();
    const recipientId = String(user.phone || '').trim();
    if (!recipientId)
        return false;
    const bodyText = '¿Cómo deseas pagar? Elige una opción:';
    try {
        if (channel === 'messenger') {
            const messengerTemplate = {
                messaging_type: 'RESPONSE',
                message: {
                    attachment: {
                        type: 'template',
                        payload: {
                            template_type: 'button',
                            text: bodyText,
                            buttons: usable.map((m) => ({
                                type: 'postback',
                                title: buttonTitle(m),
                                payload: `${COBROS_PAY_PREFIX}${m.id}`,
                            })),
                        },
                    },
                },
            };
            const mid = await sendMetaStructuredMessage(recipientId, messengerTemplate, 'messenger', companyId, slotId);
            await saveBotMessage({
                user,
                messageId: mid,
                type: 'template',
                text: bodyText,
                button: messengerTemplate,
                slotId,
            });
            return true;
        }
        if (channel === 'whatsapp') {
            const interactive = {
                type: 'button',
                body: { text: bodyText },
                action: {
                    buttons: usable.map((m) => ({
                        type: 'reply',
                        reply: {
                            id: `${COBROS_PAY_PREFIX}${m.id}`,
                            title: buttonTitle(m),
                        },
                    })),
                },
            };
            const wa = await getWhatsAppService(companyId, slotId);
            const mid = await wa.sendInteractiveMessage(recipientId, interactive);
            await saveBotMessage({
                user,
                messageId: mid,
                type: 'interactive',
                text: bodyText,
                interactive,
                slotId,
            });
            return true;
        }
        if (channel === 'instagram') {
            // IG: quick replies (postback-like) — título corto
            const message = {
                messaging_type: 'RESPONSE',
                message: {
                    text: bodyText,
                    quick_replies: usable.map((m) => ({
                        content_type: 'text',
                        title: buttonTitle(m),
                        payload: `${COBROS_PAY_PREFIX}${m.id}`,
                    })),
                },
            };
            const mid = await sendMetaStructuredMessage(recipientId, message, 'instagram', companyId, slotId);
            await saveBotMessage({
                user,
                messageId: mid,
                type: 'template',
                text: bodyText,
                button: message,
                slotId,
            });
            return true;
        }
        if (channel === 'telegram') {
            const replyMarkup = {
                inline_keyboard: usable.map((m) => [
                    { text: buttonTitle(m), callback_data: `${COBROS_PAY_PREFIX}${m.id}` },
                ]),
            };
            const mid = await sendTelegramTextMessage(recipientId, bodyText, replyMarkup, companyId, slotId);
            await saveBotMessage({
                user,
                messageId: mid,
                type: 'text',
                text: bodyText,
                button: replyMarkup,
                slotId,
            });
            return true;
        }
        // Fallback texto
        const lines = usable.map((m) => `• ${buttonTitle(m)}`).join('\n');
        const text = `${bodyText}\n\n${lines}`;
        if (channel === 'sms')
            return false;
        const mid = await sendMetaTextMessage(recipientId, text, channel === 'instagram' ? 'instagram' : 'messenger', companyId, slotId);
        await saveBotMessage({ user, messageId: mid, type: 'text', text, slotId });
        return true;
    }
    catch (err) {
        logger.error('COBROS PAY: error al enviar chooser', {
            userId: user.id,
            channel,
            message: err?.message,
        });
        return false;
    }
}
/** Tras elegir Yape/BCP: imagen del método + botón URL de la bolsa. */
export async function sendCobrosPaymentMethodCard(user, metPagoId, slotId = 'slot-1') {
    const companyId = user.company_id;
    if (!companyId)
        return false;
    const { methods } = await listErpMetPagos(companyId, slotId, { force: true });
    const method = methods.find((m) => m.id.toLowerCase() === metPagoId.toLowerCase()) ||
        methods.find((m) => m.entityName.toLowerCase() === metPagoId.toLowerCase() ||
            String(m.method || '').toLowerCase() === metPagoId.toLowerCase());
    if (!method) {
        logger.warn('COBROS PAY: método no encontrado', { userId: user.id, metPagoId });
        return false;
    }
    const urlRaw = payUrl(method);
    if (!urlRaw) {
        logger.warn('COBROS PAY: método sin URL', { userId: user.id, metPagoId: method.id });
        return false;
    }
    const channel = String(user.channel || 'whatsapp').toLowerCase();
    const recipientId = String(user.phone || '').trim();
    if (!recipientId)
        return false;
    // Instagram/Messenger: siempre redirect corto (URLs de bolsa suelen ser kilométricas
    // y Meta rechaza web_url → cae a texto plano con el monstruo).
    const url = channel === 'instagram' || channel === 'messenger'
        ? buildCobrosPayShortLink(companyId, method.id, slotId)
        : metaSafePayUrl(companyId, method, slotId);
    const usedShortLink = url.includes('/api/public/pay/');
    if (usedShortLink && urlRaw.length > META_WEB_URL_SAFE_MAX) {
        logger.info('COBROS PAY: usando redirect corto por URL larga', {
            userId: user.id,
            metPagoId: method.id,
            channel,
            rawLen: urlRaw.length,
            shortLen: url.length,
        });
    }
    const title = buttonTitle(method);
    const payBtnTitle = `Pagar en ${title}`.slice(0, 20);
    const avatarUrl = String(method.avatarUrl || '').trim();
    const crmPreview = `Pagar en ${title}`;
    try {
        if (channel === 'messenger') {
            let messengerTemplate;
            if (avatarUrl.startsWith('http')) {
                messengerTemplate = {
                    messaging_type: 'RESPONSE',
                    message: {
                        attachment: {
                            type: 'template',
                            payload: {
                                template_type: 'generic',
                                elements: [
                                    {
                                        title: `Pagar con ${title}`,
                                        subtitle: 'Haz clic para pagar',
                                        image_url: avatarUrl,
                                        buttons: [{ type: 'web_url', title: payBtnTitle, url }],
                                    },
                                ],
                            },
                        },
                    },
                };
            }
            else {
                // Sin foto: imagen omitida → botón + texto (mismo patrón que pagos programados)
                messengerTemplate = {
                    messaging_type: 'RESPONSE',
                    message: {
                        attachment: {
                            type: 'template',
                            payload: {
                                template_type: 'button',
                                text: 'Haz clic para pagar',
                                buttons: [{ type: 'web_url', title: payBtnTitle, url }],
                            },
                        },
                    },
                };
            }
            const mid = await sendMetaStructuredMessage(recipientId, messengerTemplate, 'messenger', companyId, slotId);
            await saveBotMessage({
                user,
                messageId: mid,
                type: 'template',
                text: crmPreview,
                mediaUrl: avatarUrl || undefined,
                button: messengerTemplate,
                slotId,
            });
            return true;
        }
        if (channel === 'whatsapp') {
            const wa = await getWhatsAppService(companyId, slotId);
            if (avatarUrl.startsWith('http')) {
                try {
                    const imgId = await wa.sendMediaMessage(recipientId, 'image', avatarUrl, `Pagar con ${title}`);
                    await saveBotMessage({
                        user,
                        messageId: imgId,
                        type: 'image',
                        text: `Pagar con ${title}`,
                        mediaUrl: avatarUrl,
                        slotId,
                    });
                }
                catch (err) {
                    logger.warn('COBROS PAY: WA imagen falló', { err });
                }
            }
            const interactive = {
                type: 'cta_url',
                body: { text: 'Haz clic para pagar' },
                action: {
                    name: 'cta_url',
                    parameters: {
                        display_text: payBtnTitle,
                        url,
                    },
                },
            };
            const mid = await wa.sendInteractiveMessage(recipientId, interactive);
            await saveBotMessage({
                user,
                messageId: mid,
                type: 'interactive',
                text: crmPreview,
                interactive,
                slotId,
            });
            return true;
        }
        if (channel === 'instagram') {
            // Siempre URL corta en el botón
            const shortUrl = buildCobrosPayShortLink(companyId, method.id, slotId);
            const tryGeneric = async (withImage) => {
                const genericTpl = {
                    messaging_type: 'RESPONSE',
                    message: {
                        attachment: {
                            type: 'template',
                            payload: {
                                template_type: 'generic',
                                elements: [
                                    {
                                        title: `Pagar con ${title}`.slice(0, 80),
                                        subtitle: 'Toca el botón para pagar',
                                        ...(withImage && avatarUrl.startsWith('http') ? { image_url: avatarUrl } : {}),
                                        buttons: [{ type: 'web_url', title: payBtnTitle, url: shortUrl }],
                                    },
                                ],
                            },
                        },
                    },
                };
                const mid = await sendMetaStructuredMessage(recipientId, genericTpl, 'instagram', companyId, slotId);
                await saveBotMessage({
                    user,
                    messageId: mid,
                    type: 'template',
                    text: crmPreview,
                    mediaUrl: withImage && avatarUrl.startsWith('http') ? avatarUrl : undefined,
                    button: genericTpl,
                    slotId,
                });
                return mid;
            };
            try {
                await tryGeneric(true);
                return true;
            }
            catch (err1) {
                logger.warn('COBROS PAY: IG generic+imagen falló', { message: err1?.message, shortUrl });
            }
            try {
                await tryGeneric(false);
                return true;
            }
            catch (err2) {
                logger.warn('COBROS PAY: IG generic sin imagen falló', { message: err2?.message, shortUrl });
            }
            if (avatarUrl.startsWith('http')) {
                try {
                    const imageTpl = {
                        messaging_type: 'RESPONSE',
                        message: {
                            attachment: {
                                type: 'image',
                                payload: { url: avatarUrl, is_reusable: true },
                            },
                        },
                    };
                    const imgId = await sendMetaStructuredMessage(recipientId, imageTpl, 'instagram', companyId, slotId);
                    await saveBotMessage({
                        user,
                        messageId: imgId,
                        type: 'image',
                        text: `Pagar con ${title}`,
                        mediaUrl: avatarUrl,
                        slotId,
                    });
                }
                catch (imgErr) {
                    logger.warn('COBROS PAY: IG imagen falló', { message: imgErr?.message });
                }
            }
            // Último recurso: texto con SOLO el link corto (nunca la URL monstruo)
            const text = `Pagar en ${title}:\n${shortUrl}`;
            const mid = await sendMetaTextMessage(recipientId, text, 'instagram', companyId, slotId);
            await saveBotMessage({ user, messageId: mid, type: 'text', text, slotId });
            return true;
        }
        if (channel === 'telegram') {
            const replyMarkup = {
                inline_keyboard: [[{ text: payBtnTitle, url }]],
            };
            const text = avatarUrl
                ? `Pagar con ${title}:`
                : `Haz clic para pagar en ${title}:`;
            const mid = await sendTelegramTextMessage(recipientId, text, replyMarkup, companyId, slotId);
            await saveBotMessage({
                user,
                messageId: mid,
                type: 'text',
                text: crmPreview,
                button: replyMarkup,
                slotId,
            });
            return true;
        }
        return false;
    }
    catch (err) {
        logger.error('COBROS PAY: error al enviar tarjeta de pago', {
            userId: user.id,
            metPagoId: method.id,
            channel,
            message: err?.message,
        });
        return false;
    }
}
/** Procesa payload COBROS_PAY|Met-pagoN (postback / button_reply / texto). */
export async function handleCobrosPaySelection(user, rawPayload, slotId) {
    const metPagoId = parseCobrosPayPayload(rawPayload);
    if (!metPagoId)
        return false;
    return sendCobrosPaymentMethodCard(user, metPagoId, slotId || user.slot_id || 'slot-1');
}
//# sourceMappingURL=cobrosPaymentService.js.map