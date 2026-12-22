import { MessageModel } from '../models/Message.js';
import { SettingsModel } from '../models/Settings.js';
import { getWhatsAppService } from './whatsappService.js';
import { getSignedUrl } from './storageService.js';
import { logger } from '../utils/logger.js';
import { isCatalogIntentMessage, getPublicCatalogUrl } from '../utils/catalogIntent.js';
import { normalizeWhatsAppCtaUrl } from '../utils/ctaUrl.js';
import { sendMetaStructuredMessage, sendTelegramTextMessage, } from '../controllers/messagesController.js';
async function resolveStoredImageUrl(stored) {
    if (!stored?.trim())
        return '';
    const s = stored.trim();
    if (s.startsWith('http://') || s.startsWith('https://'))
        return s;
    if (s.startsWith('/')) {
        const base = String(process.env.API_PUBLIC_URL || '').replace(/\/$/, '');
        return base ? `${base}${s}` : '';
    }
    try {
        return await getSignedUrl(s);
    }
    catch {
        return '';
    }
}
/** Foto de la tienda: prioriza banner/fondo, luego icono del catálogo. */
export async function getStoreBrandImageUrl(companyId, slotId) {
    const background = (await SettingsModel.get('catalog_brand_background_url', companyId, slotId)) || '';
    const icon = (await SettingsModel.get('catalog_brand_icon_url', companyId, slotId)) || '';
    const bgUrl = await resolveStoredImageUrl(background);
    if (bgUrl.startsWith('http'))
        return bgUrl;
    const iconUrl = await resolveStoredImageUrl(icon);
    if (iconUrl.startsWith('http'))
        return iconUrl;
    return '';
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
async function sendWhatsAppCatalog(user, companyId, slotId, brandName, catalogUrl, storeImageUrl) {
    const bodyText = `¡Perfecto! Aquí puedes ver ${brandName} y hacer tu pedido:`;
    const ctaBodyText = `Toca el botón para abrir ${brandName}:`;
    const interactive = {
        type: 'cta_url',
        body: { text: ctaBodyText },
        action: {
            name: 'cta_url',
            parameters: {
                display_text: 'Ver catálogo',
                url: catalogUrl,
            },
        },
    };
    const whatsappService = await getWhatsAppService(companyId, slotId);
    if (storeImageUrl) {
        try {
            const imageMessageId = await whatsappService.sendMediaMessage(user.phone, 'image', storeImageUrl, bodyText);
            await saveBotMessage({
                user,
                messageId: imageMessageId,
                type: 'image',
                text: bodyText,
                mediaUrl: storeImageUrl,
                slotId,
            });
        }
        catch (err) {
            logger.warn('CATALOG LINK: WhatsApp imagen falló', { userId: user.id, err });
        }
    }
    let messageId;
    let savedText = storeImageUrl ? `${bodyText}\n\n${ctaBodyText}` : bodyText;
    try {
        messageId = await whatsappService.sendInteractiveMessage(user.phone, interactive);
        savedText = `${savedText}\n\n🔗 ${catalogUrl}`;
    }
    catch (err) {
        logger.warn('CATALOG LINK: WhatsApp CTA falló, texto', { userId: user.id, err });
        savedText = `${savedText}\n\n${catalogUrl}`;
        messageId = await whatsappService.sendTextMessage(user.phone, savedText);
    }
    await saveBotMessage({
        user,
        messageId,
        type: 'interactive',
        text: savedText,
        interactive,
        slotId,
    });
    return true;
}
/** Messenger: tarjeta generic (imagen + botón URL), igual lógica formal que pagos. */
async function sendMessengerCatalog(user, companyId, slotId, brandName, catalogUrl, storeImageUrl) {
    const title = String(brandName || 'Catálogo').slice(0, 80);
    const buttonTitle = 'Ver catálogo'.slice(0, 20);
    let messengerTemplate;
    if (storeImageUrl) {
        messengerTemplate = {
            messaging_type: 'RESPONSE',
            message: {
                attachment: {
                    type: 'template',
                    payload: {
                        template_type: 'generic',
                        elements: [
                            {
                                title,
                                subtitle: 'Toca el botón para ver productos y pedir',
                                image_url: storeImageUrl,
                                buttons: [{ type: 'web_url', title: buttonTitle, url: catalogUrl }],
                            },
                        ],
                    },
                },
            },
        };
    }
    else {
        messengerTemplate = {
            messaging_type: 'RESPONSE',
            message: {
                attachment: {
                    type: 'template',
                    payload: {
                        template_type: 'button',
                        text: `¡Claro! Abre el catálogo de ${title}:`,
                        buttons: [{ type: 'web_url', title: buttonTitle, url: catalogUrl }],
                    },
                },
            },
        };
    }
    const messageId = await sendMetaStructuredMessage(user.phone, messengerTemplate, 'messenger', companyId, slotId);
    await saveBotMessage({
        user,
        messageId,
        type: 'template',
        text: `Catálogo: ${catalogUrl}`,
        mediaUrl: storeImageUrl || undefined,
        button: messengerTemplate,
        slotId,
    });
    return true;
}
/**
 * Instagram: intenta tarjeta generic; si Meta no lo permite, imagen + texto con URL.
 */
async function sendInstagramCatalog(user, companyId, slotId, brandName, catalogUrl, storeImageUrl) {
    const intro = `¡Claro! Aquí tienes el catálogo de ${brandName}:`;
    try {
        const genericTpl = {
            messaging_type: 'RESPONSE',
            message: {
                attachment: {
                    type: 'template',
                    payload: {
                        template_type: 'generic',
                        elements: [
                            {
                                title: String(brandName).slice(0, 80),
                                subtitle: 'Abre el catálogo y elige tus productos',
                                ...(storeImageUrl ? { image_url: storeImageUrl } : {}),
                                buttons: [{ type: 'web_url', title: 'Ver catálogo', url: catalogUrl }],
                            },
                        ],
                    },
                },
            },
        };
        const messageId = await sendMetaStructuredMessage(user.phone, genericTpl, 'instagram', companyId, slotId);
        await saveBotMessage({
            user,
            messageId,
            type: 'template',
            text: `Catálogo: ${catalogUrl}`,
            button: genericTpl,
            slotId,
        });
        return true;
    }
    catch (err) {
        logger.warn('CATALOG LINK: Instagram generic no disponible, fallback imagen+URL', {
            userId: user.id,
            err,
        });
    }
    if (storeImageUrl) {
        try {
            const imageTpl = {
                messaging_type: 'RESPONSE',
                message: {
                    attachment: {
                        type: 'image',
                        payload: { url: storeImageUrl, is_reusable: true },
                    },
                },
            };
            const imageId = await sendMetaStructuredMessage(user.phone, imageTpl, 'instagram', companyId, slotId);
            await saveBotMessage({
                user,
                messageId: imageId,
                type: 'image',
                text: intro,
                mediaUrl: storeImageUrl,
                slotId,
            });
        }
        catch (imgErr) {
            logger.warn('CATALOG LINK: Instagram imagen falló', { userId: user.id, err: imgErr });
        }
    }
    const text = `${intro}\n\n🔗 ${catalogUrl}\n\nÁbrelo, elige tus productos y cuando hagas el pedido te ayudo con el cobro.`;
    const { sendMetaTextMessage } = await import('../controllers/messagesController.js');
    const messageId = await sendMetaTextMessage(user.phone, text, 'instagram', companyId, slotId);
    await saveBotMessage({ user, messageId, type: 'text', text, slotId });
    return true;
}
async function sendTelegramCatalog(user, companyId, slotId, brandName, catalogUrl) {
    const text = `¡Claro! Aquí tienes el catálogo de *${brandName}*:`;
    const replyMarkup = {
        inline_keyboard: [[{ text: 'Ver catálogo', url: catalogUrl }]],
    };
    const messageId = await sendTelegramTextMessage(user.phone, text, replyMarkup, companyId, slotId);
    await saveBotMessage({
        user,
        messageId,
        type: 'text',
        text: `${text}\n${catalogUrl}`,
        button: replyMarkup,
        slotId,
    });
    return true;
}
/**
 * Si el mensaje expresa intención de ver catálogo, envía imagen + botón URL
 * (WhatsApp CTA, Messenger generic/button, Telegram inline, Instagram best-effort).
 */
export async function sendCatalogLinkForIntent(user, messageText, slotId = 'slot-1') {
    if (!isCatalogIntentMessage(messageText))
        return false;
    const companyId = user.company_id;
    if (!companyId) {
        logger.warn('CATALOG LINK: usuario sin company_id', { userId: user.id });
        return false;
    }
    const catalogUrl = normalizeWhatsAppCtaUrl(getPublicCatalogUrl(companyId));
    if (!catalogUrl.startsWith('http')) {
        logger.warn('CATALOG LINK: URL inválida', { companyId, catalogUrl });
        return false;
    }
    const brandName = (await SettingsModel.get('catalog_brand_name', companyId, slotId)) ||
        'nuestro catálogo';
    const storeImageUrl = await getStoreBrandImageUrl(companyId, slotId);
    const channel = String(user.channel || 'whatsapp').toLowerCase();
    try {
        let ok = false;
        if (channel === 'whatsapp') {
            ok = await sendWhatsAppCatalog(user, companyId, slotId, brandName, catalogUrl, storeImageUrl);
        }
        else if (channel === 'messenger') {
            ok = await sendMessengerCatalog(user, companyId, slotId, brandName, catalogUrl, storeImageUrl);
        }
        else if (channel === 'instagram') {
            ok = await sendInstagramCatalog(user, companyId, slotId, brandName, catalogUrl, storeImageUrl);
        }
        else if (channel === 'telegram') {
            ok = await sendTelegramCatalog(user, companyId, slotId, brandName, catalogUrl);
        }
        else {
            logger.warn('CATALOG LINK: canal no soportado', { channel, userId: user.id });
            return false;
        }
        if (ok) {
            logger.info('CATALOG LINK: catálogo enviado (imagen+botón)', {
                userId: user.id,
                companyId,
                channel,
                catalogUrl,
                withImage: !!storeImageUrl,
            });
        }
        return ok;
    }
    catch (err) {
        logger.error('CATALOG LINK: error al enviar', {
            userId: user.id,
            channel,
            message: err?.message,
            data: err?.response?.data,
        });
        return false;
    }
}
//# sourceMappingURL=catalogLinkService.js.map