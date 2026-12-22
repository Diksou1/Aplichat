import fs from 'fs';
import path from 'path';
import { UserModel } from '../models/User.js';
import { MessageModel } from '../models/Message.js';
import { SettingsModel } from '../models/Settings.js';
import { getWhatsAppService } from '../services/whatsappService.js';
import { sendReplyInThread } from '../services/gmailService.js';
import { twilioService } from '../services/twilioService.js';
import { logger } from '../utils/logger.js';
import FormData from 'form-data';
import axios from 'axios';
import { parseSupportedChannel, SEND_TEXT_CHANNELS } from '../utils/channels.js';
import { replaceBotVariables } from '../utils/variableReplacer.js';
import { uploadFileToStorage, getSignedUrl } from '../services/storageService.js';
import { getMetaPageAccessToken } from '../services/instagramMessagingService.js';
import { sendTikTokBusinessMessage } from '../services/tiktokService.js';
const isUUID = (str) => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(str);
};
function contactEmailForUser(user) {
    if (user.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) {
        return user.email;
    }
    const p = (user.phone || '').replace(/^email:/i, '').trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p))
        return p;
    return null;
}
const GRAPH = 'https://graph.facebook.com/v21.0';
function getApiPublicBase(req) {
    const force = String(process.env.API_PUBLIC_URL || '').trim();
    if (force)
        return force.replace(/\/$/, '');
    const candidates = [
        String(process.env.WEBHOOK_URL || '').trim(),
        String(process.env.INSTAGRAM_REDIRECT_URI || '').trim(),
    ].filter(Boolean);
    for (const raw of candidates) {
        try {
            const u = new URL(raw);
            if (/^https?:$/i.test(u.protocol)) {
                return `${u.protocol}//${u.host}`;
            }
        }
        catch {
            // ignore invalid candidate
        }
    }
    const proto = req.protocol || 'http';
    const host = req.get('host') || `localhost:${process.env.PORT || 8080}`;
    return `${proto}://${host}`;
}
function isLikelyPublicHttpUrl(raw) {
    try {
        const u = new URL(raw);
        if (!/^https?:$/i.test(u.protocol))
            return false;
        const h = u.hostname.toLowerCase();
        if (h === 'localhost' || h === '127.0.0.1' || h === '::1')
            return false;
        return true;
    }
    catch {
        return false;
    }
}
/** Texto visible en CRM cuando solo llega attachment (generic / button). */
function previewTextFromMessengerTemplate(tpl) {
    if (!tpl || typeof tpl !== 'object')
        return '';
    const root = tpl;
    const msg = root.message;
    if (!msg)
        return '';
    if (typeof msg.text === 'string' && msg.text.trim())
        return msg.text.trim();
    const att = msg.attachment;
    const payload = att?.payload;
    if (!payload)
        return '';
    const tt = String(payload.template_type || '').toLowerCase();
    if (tt === 'button' && typeof payload.text === 'string' && payload.text.trim())
        return payload.text.trim();
    if (tt === 'generic' && Array.isArray(payload.elements) && payload.elements[0]) {
        const el = payload.elements[0];
        if (typeof el.title === 'string' && el.title.trim())
            return el.title.trim();
    }
    return '';
}
function rewriteMetaTemplateImageUrls(template, publicBase) {
    const base = String(publicBase || '').replace(/\/$/, '');
    if (!base)
        return template;
    const walk = (value) => {
        if (Array.isArray(value))
            return value.map((item) => walk(item));
        if (!value || typeof value !== 'object')
            return value;
        const input = value;
        const out = {};
        for (const [k, v] of Object.entries(input)) {
            if (k === 'image_url' && typeof v === 'string') {
                const urlStr = v.trim();
                if (urlStr.startsWith('/'))
                    out[k] = `${base}${urlStr}`;
                else
                    out[k] = v;
            }
            else {
                out[k] = walk(v);
            }
        }
        return out;
    };
    return walk(template);
}
function normalizeMessengerTemplateForSend(template) {
    const raw = (template && typeof template === 'object' ? template : {});
    const msg = raw?.message && typeof raw.message === 'object' ? raw.message : null;
    const attachment = msg?.attachment && typeof msg.attachment === 'object' ? msg.attachment : null;
    const payload = attachment?.payload && typeof attachment.payload === 'object' ? attachment.payload : null;
    const templateType = String(payload?.template_type || '').toLowerCase();
    if (templateType === 'button') {
        const text = String(payload?.text || msg?.text || '').trim() || 'Elige una opción';
        const buttons = Array.isArray(payload?.buttons) ? payload.buttons : [];
        const onlyPostbacks = buttons.length > 0 && buttons.every((b) => String(b?.type || '').toLowerCase() === 'postback');
        if (onlyPostbacks) {
            const quickReplies = buttons
                .map((b, idx) => {
                const title = String(b?.title || '').trim().slice(0, 20);
                const p = String(b?.payload || '').trim() || `BTN_${idx + 1}_${title.replace(/\s+/g, '_').toUpperCase().slice(0, 30)}`;
                if (!title)
                    return null;
                return { content_type: 'text', title, payload: p };
            })
                .filter(Boolean)
                .slice(0, 13);
            if (quickReplies.length > 0) {
                return {
                    messaging_type: String(raw?.messaging_type || 'RESPONSE'),
                    message: {
                        text,
                        quick_replies: quickReplies,
                    },
                };
            }
        }
    }
    if (templateType === 'list') {
        const elements = Array.isArray(payload?.elements) ? payload.elements : [];
        const quickReplies = elements
            .map((el, idx) => {
            const title = String(el?.title || '').trim().slice(0, 20);
            const p = String(el?.payload || '').trim() ||
                `LIST_${idx + 1}_${title.replace(/\s+/g, '_').toUpperCase().slice(0, 30)}`;
            if (!title)
                return null;
            return { content_type: 'text', title, payload: p };
        })
            .filter(Boolean)
            .slice(0, 13);
        const listTitle = String(msg?.text || '').trim() ||
            String(payload?.title || '').trim() ||
            'Elige una opción';
        return {
            messaging_type: String(raw?.messaging_type || 'RESPONSE'),
            message: {
                text: listTitle,
                quick_replies: quickReplies,
            },
        };
    }
    // Generic template: Meta exige ≥1 botón por element (#194 too few elements).
    if (templateType === 'generic') {
        const elements = Array.isArray(payload?.elements) ? payload.elements : [];
        const fixedElements = elements
            .map((el, idx) => {
            const title = String(el?.title || '').trim();
            if (!title)
                return null;
            const rawButtons = Array.isArray(el?.buttons) ? el.buttons : [];
            const buttons = rawButtons
                .map((b) => {
                const type = String(b?.type || '').toLowerCase();
                const btnTitle = String(b?.title || '').trim().slice(0, 20);
                if (!btnTitle)
                    return null;
                if (type === 'web_url') {
                    const url = String(b?.url || '').trim();
                    if (!url)
                        return null;
                    return { type: 'web_url', title: btnTitle, url };
                }
                if (type === 'phone_number') {
                    const phone = String(b?.payload || b?.phone_number || '').trim();
                    if (!phone)
                        return null;
                    return { type: 'phone_number', title: btnTitle, payload: phone };
                }
                const p = String(b?.payload || '').trim() ||
                    `CARD_${idx + 1}_${btnTitle.replace(/\s+/g, '_').toUpperCase().slice(0, 30)}`;
                return { type: 'postback', title: btnTitle, payload: p };
            })
                .filter(Boolean)
                .slice(0, 3);
            if (buttons.length === 0) {
                buttons.push({
                    type: 'postback',
                    title: (String(el?.buttonTitle || title).trim() || 'Seleccionar').slice(0, 20),
                    payload: `CARD_${idx + 1}_${title.replace(/\s+/g, '_').toUpperCase().slice(0, 40)}`,
                });
            }
            const out = { title: title.slice(0, 80), buttons };
            const subtitle = String(el?.subtitle || '').trim();
            const imageUrl = String(el?.image_url || '').trim();
            if (subtitle)
                out.subtitle = subtitle.slice(0, 80);
            if (imageUrl)
                out.image_url = imageUrl;
            return out;
        })
            .filter(Boolean)
            .slice(0, 10);
        if (fixedElements.length === 0) {
            return buildMetaFallbackTextMessage(raw);
        }
        return {
            messaging_type: String(raw?.messaging_type || 'RESPONSE'),
            message: {
                attachment: {
                    type: 'template',
                    payload: {
                        template_type: 'generic',
                        elements: fixedElements,
                    },
                },
            },
        };
    }
    return raw;
}
function buildMetaFallbackTextMessage(template) {
    const raw = (template && typeof template === 'object' ? template : {});
    const msg = raw?.message && typeof raw.message === 'object' ? raw.message : null;
    const attachment = msg?.attachment && typeof msg.attachment === 'object' ? msg.attachment : null;
    const payload = attachment?.payload && typeof attachment.payload === 'object' ? attachment.payload : null;
    const baseText = String(msg?.text || '').trim() ||
        String(payload?.title || '').trim() ||
        'Crear Botón';
    return {
        messaging_type: String(raw?.messaging_type || 'RESPONSE'),
        message: { text: baseText },
    };
}
async function getMetaPageCredentials(channel, companyId, slotId = 'slot-1') {
    if (!companyId) {
        throw new Error(`Meta no está configurado para ${channel}: falta company_id`);
    }
    const creds = await getMetaPageAccessToken(channel, companyId, slotId);
    if (!creds) {
        throw new Error(`Meta no está configurado para ${channel}: no se pudo resolver page token`);
    }
    return creds;
}
export async function sendMetaTextMessage(recipientId, text, channel, companyId, slotId = 'slot-1') {
    const { pageId, pageToken } = await getMetaPageCredentials(channel, companyId, slotId);
    const payload = {
        recipient: { id: recipientId },
        messaging_type: 'RESPONSE',
        message: { text },
    };
    const resp = await axios.post(`${GRAPH}/${encodeURIComponent(pageId)}/messages`, payload, { params: { access_token: pageToken }, validateStatus: () => true });
    const body = resp.data;
    if (resp.status < 200 || resp.status >= 300 || !body?.message_id) {
        throw new Error(body?.error?.message || `Meta HTTP ${resp.status}`);
    }
    return body.message_id;
}
export async function sendMetaStructuredMessage(recipientId, structuredMessage, channel, companyId, slotId = 'slot-1') {
    const { pageId, pageToken } = await getMetaPageCredentials(channel, companyId, slotId);
    const payload = {
        recipient: { id: recipientId },
        ...(structuredMessage || {}),
    };
    const resp = await axios.post(`${GRAPH}/${encodeURIComponent(pageId)}/messages`, payload, { params: { access_token: pageToken }, validateStatus: () => true });
    const body = resp.data;
    if (resp.status < 200 || resp.status >= 300 || !body?.message_id) {
        throw new Error(body?.error?.message || `Meta HTTP ${resp.status}`);
    }
    return body.message_id;
}
async function sendMetaMediaMessage(args) {
    const { pageId, pageToken } = await getMetaPageCredentials(args.channel, args.companyId, args.slotId || 'slot-1');
    const mediaType = args.type === 'document' ? 'file' : args.type;
    const payload = {
        recipient: { id: args.recipientId },
        messaging_type: 'RESPONSE',
        message: {
            attachment: {
                type: mediaType,
                payload: { url: args.mediaUrl, is_reusable: true },
            },
            ...(args.caption && args.type !== 'audio' ? { text: args.caption } : {}),
        },
    };
    const resp = await axios.post(`${GRAPH}/${encodeURIComponent(pageId)}/messages`, payload, { params: { access_token: pageToken }, validateStatus: () => true });
    const body = resp.data;
    if (resp.status < 200 || resp.status >= 300 || !body?.message_id) {
        throw new Error(body?.error?.message || `Meta HTTP ${resp.status}`);
    }
    return body.message_id;
}
export async function sendTelegramTextMessage(chatId, text, replyMarkup, companyId, slotId = 'slot-1') {
    const botToken = String((await SettingsModel.get('telegram_bot_token', companyId, slotId)) || '').trim();
    if (!botToken) {
        throw new Error('Telegram no está configurado: falta bot token');
    }
    const payload = {
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
        ...(replyMarkup ? { reply_markup: replyMarkup } : {})
    };
    const r = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const body = (await r.json());
    if (!r.ok || !body.ok) {
        throw new Error(body.description || `Telegram HTTP ${r.status}`);
    }
    const mid = body.result?.message_id;
    if (!mid)
        throw new Error('Telegram no devolvió message_id');
    return `tg-${mid}`;
}
async function sendTelegramMediaMessage(args) {
    const slotIdToUse = args.slotId || 'slot-1';
    const botToken = String((await SettingsModel.get('telegram_bot_token', args.companyId, slotIdToUse)) || '').trim();
    if (!botToken)
        throw new Error('Telegram no está configurado: falta bot token');
    const api = `https://api.telegram.org/bot${botToken}`;
    const map = {
        image: { endpoint: 'sendPhoto', field: 'photo' },
        video: { endpoint: 'sendVideo', field: 'video' },
        audio: { endpoint: 'sendAudio', field: 'audio' },
        document: { endpoint: 'sendDocument', field: 'document' },
    };
    const m = map[args.type];
    if (!m)
        throw new Error(`Tipo no soportado en Telegram: ${args.type}`);
    const form = new FormData();
    form.append('chat_id', args.chatId);
    if (args.caption)
        form.append('caption', args.caption);
    form.append('disable_web_page_preview', 'true');
    form.append(m.field, fs.createReadStream(args.filePath), {
        filename: args.fileName,
        contentType: args.mimeType,
    });
    const resp = await axios.post(`${api}/${m.endpoint}`, form, {
        headers: form.getHeaders(),
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
        timeout: 120000,
        validateStatus: () => true,
    });
    const body = resp.data;
    if (resp.status < 200 || resp.status >= 300 || !body?.ok) {
        throw new Error(body?.description || `Telegram HTTP ${resp.status}`);
    }
    const mid = body.result?.message_id;
    if (!mid)
        throw new Error('Telegram no devolvió message_id');
    return `tg-${mid}`;
}
/**
 * Envía un mensaje a un usuario (intervención humana)
 */
function resolveCompanyId(req, fallbackUserCompanyId) {
    const fromJwt = String(req.user?.company_id || '').trim();
    const fromHeader = String(req.headers['x-company-id'] || '').trim();
    const fromUser = String(fallbackUserCompanyId || '').trim();
    return fromJwt || fromHeader || fromUser || undefined;
}
export const sendMessage = async (req, res) => {
    try {
        const { userId, text, interactive, button, template, messengerTemplate, components, languageCode, contact } = req.body;
        const slotId = req.slotId || 'slot-1';
        let companyId = resolveCompanyId(req);
        const messengerTemplateFromPoll = req.body?.poll?.messengerTemplate?.payload;
        const effectiveMessengerTemplate = (messengerTemplate && typeof messengerTemplate === 'object' ? messengerTemplate : null) ||
            (messengerTemplateFromPoll && typeof messengerTemplateFromPoll === 'object' ? messengerTemplateFromPoll : null);
        const channel = parseSupportedChannel(req.body?.channel);
        if (!channel) {
            res.status(400).json({ error: 'Canal inválido o faltante en /messages/send' });
            return;
        }
        if (!SEND_TEXT_CHANNELS.includes(channel)) {
            res.status(400).json({ error: `Canal '${channel}' no habilitado para envío de texto` });
            return;
        }
        if (!userId || (!text && !interactive && !button && !template && !effectiveMessengerTemplate && !contact)) {
            res.status(400).json({ error: 'userId y (text o interactivo o template o contact) son requeridos' });
            return;
        }
        let user = null;
        if (isUUID(userId)) {
            user = await UserModel.findById(userId);
        }
        else {
            user = await UserModel.findByPhone(userId, channel, slotId);
        }
        if (!user) {
            res.status(404).json({ error: 'Usuario no encontrado' });
            return;
        }
        companyId = resolveCompanyId(req, user.company_id);
        const processedText = await replaceBotVariables(text || '', user, channel);
        const gmailReplyToMessageId = req.body.gmailReplyToMessageId;
        if (gmailReplyToMessageId && text) {
            try {
                const gmailCompanyId = String(companyId || user.company_id || req.user?.company_id || '').trim();
                const gmailResult = await sendReplyInThread({
                    gmailMessageId: gmailReplyToMessageId,
                    bodyText: text,
                    bodyHtml: req.body.emailBodyHtml,
                    fallbackSubject: req.body.emailSubject || '',
                    toEmailFallback: contactEmailForUser(user),
                }, gmailCompanyId || undefined, slotId);
                const replySubj = String(req.body.emailSubject || '').trim();
                const threadId = String(gmailResult.threadId || '').trim();
                const message = await MessageModel.create({
                    user_id: user.id,
                    whatsapp_message_id: gmailResult.gmailMessageId,
                    sender: 'human',
                    type: 'text',
                    text,
                    status: 'sent',
                    timestamp: new Date(),
                    company_id: gmailCompanyId || user.company_id || req.user?.company_id,
                    slot_id: slotId,
                    button: {
                        type: 'gmail',
                        value: gmailResult.gmailMessageId,
                        ...(replySubj ? { emailSubject: replySubj } : {}),
                        ...(threadId ? { emailThreadId: threadId, threadId } : {}),
                    },
                });
                await UserModel.updateLastSeen(user.id);
                res.json({
                    success: true,
                    message: {
                        id: message.id,
                        sender: message.sender,
                        text: message.text,
                        timestamp: message.timestamp,
                        button: message.button,
                        whatsappMessageId: message.whatsapp_message_id,
                    },
                });
                return;
            }
            catch (gmailErr) {
                logger.error('Error al enviar respuesta Gmail', gmailErr);
                res.status(500).json({ error: 'Error al enviar correo' });
                return;
            }
        }
        if (channel === 'telegram') {
            const chatId = String(user.phone || '').trim();
            const providerMessageId = await sendTelegramTextMessage(chatId, processedText, undefined, companyId, slotId);
            const message = await MessageModel.create({
                user_id: user.id,
                whatsapp_message_id: providerMessageId,
                sender: 'human',
                text: processedText,
                type: 'text',
                status: 'sent',
                timestamp: new Date(),
                company_id: user.company_id || req.user?.company_id,
                slot_id: slotId,
            });
            await UserModel.updateLastSeen(user.id);
            res.json({ success: true, message: { id: message.id, sender: message.sender, text: message.text, timestamp: message.timestamp } });
            return;
        }
        if (channel === 'instagram' || channel === 'messenger') {
            const recipientId = String(user.phone || '').trim();
            let providerMessageId = '';
            let storedButton = null;
            let storedText = processedText;
            let storedType = 'text';
            if (effectiveMessengerTemplate) {
                const metaPayload = normalizeMessengerTemplateForSend(rewriteMetaTemplateImageUrls(effectiveMessengerTemplate, getApiPublicBase(req)));
                const intro = String(processedText || '').trim();
                const msgObj = (metaPayload?.message || {});
                const att = (msgObj.attachment || null);
                const payload = (att?.payload || null);
                const embeddedText = String(msgObj.text || payload?.text || '').trim();
                // Generic no lleva message.text: enviar intro aparte para texto + tarjeta en Messenger.
                // Button template ya incluye el texto; no duplicar.
                if (intro && att && intro !== embeddedText) {
                    await sendMetaTextMessage(recipientId, intro, channel, companyId, slotId);
                }
                providerMessageId = await sendMetaStructuredMessage(recipientId, metaPayload, channel, companyId, slotId);
                storedButton = { type: 'messenger_template', value: JSON.stringify(metaPayload) };
                storedText = intro || previewTextFromMessengerTemplate(metaPayload) || 'Mensaje con botones';
                storedType = 'template';
            }
            else {
                providerMessageId = await sendMetaTextMessage(recipientId, processedText, channel, companyId, slotId);
            }
            const message = await MessageModel.create({
                user_id: user.id,
                whatsapp_message_id: providerMessageId,
                sender: 'human',
                text: storedText,
                type: storedType,
                button: storedButton,
                status: 'sent',
                timestamp: new Date(),
                company_id: companyId || user.company_id || null,
                slot_id: slotId,
            });
            await UserModel.updateLastSeen(user.id);
            res.json({
                success: true,
                message: {
                    id: message.id,
                    sender: message.sender,
                    text: message.text,
                    type: message.type,
                    button: message.button,
                    timestamp: message.timestamp,
                },
            });
            return;
        }
        if (channel === 'tiktok') {
            const conversationId = String(user.phone || '').trim();
            const companyIdTt = user.company_id || req.user?.company_id;
            if (!companyIdTt || !conversationId) {
                res.status(400).json({ error: 'Conversación TikTok inválida' });
                return;
            }
            const providerMessageId = await sendTikTokBusinessMessage({
                companyId: companyIdTt,
                slotId,
                conversationId,
                text: processedText,
            });
            const message = await MessageModel.create({
                user_id: user.id,
                whatsapp_message_id: providerMessageId,
                sender: 'human',
                text: processedText,
                type: 'text',
                status: 'sent',
                timestamp: new Date(),
                company_id: companyIdTt,
                slot_id: slotId,
            });
            await UserModel.updateLastSeen(user.id);
            res.json({ success: true, message: { id: message.id, sender: message.sender, text: message.text, timestamp: message.timestamp } });
            return;
        }
        if (channel === 'sms') {
            const smsCompanyId = companyId || user.company_id || req.user?.company_id;
            const { sid } = await twilioService.sendSMS(user.phone, processedText, smsCompanyId, slotId);
            const message = await MessageModel.create({
                user_id: user.id,
                whatsapp_message_id: sid,
                sender: 'human',
                text: processedText,
                type: 'text',
                status: 'sent',
                timestamp: new Date(),
                company_id: smsCompanyId || null,
                slot_id: slotId,
            });
            await UserModel.updateLastSeen(user.id);
            res.json({ success: true, message: { id: message.id, sender: message.sender, text: message.text, timestamp: message.timestamp } });
            return;
        }
        if (channel === 'whatsapp') {
            const whatsappService = await getWhatsAppService(companyId, slotId);
            let whatsappMessageId;
            if (interactive) {
                whatsappMessageId = await whatsappService.sendInteractiveMessage(user.phone, interactive);
            }
            else if (template) {
                whatsappMessageId = await whatsappService.sendTemplateMessage(user.phone, template, languageCode || 'es', components || []);
            }
            else if (contact) {
                const metaContact = {
                    name: {
                        first_name: contact.name || '',
                        formatted_name: contact.name || 'Contacto',
                    },
                    phones: [{
                            phone: (contact.phone || '').replace(/[^0-9+]/g, ''),
                            type: "WORK"
                        }]
                };
                whatsappMessageId = await whatsappService.sendContactsMessage(user.phone, [metaContact]);
            }
            else {
                whatsappMessageId = await whatsappService.sendTextMessage(user.phone, processedText);
            }
            const message = await MessageModel.create({
                user_id: user.id,
                whatsapp_message_id: whatsappMessageId,
                sender: 'human',
                text: processedText || (interactive?.body?.text) || template || (contact ? `Contacto: ${contact.name}` : 'Mensaje de WhatsApp'),
                type: template ? 'template' : (interactive ? 'interactive' : (contact ? 'contact' : 'text')),
                status: 'sent',
                timestamp: new Date(),
                company_id: user.company_id || req.user?.company_id,
                slot_id: slotId,
                contact: contact,
            });
            await UserModel.updateLastSeen(user.id);
            res.json({ success: true, message: { id: message.id, sender: message.sender, text: message.text, timestamp: message.timestamp } });
            return;
        }
        res.status(400).json({ error: 'Canal no soportado' });
    }
    catch (error) {
        logger.error('Error en sendMessage', error);
        res.status(500).json({ error: 'Error al enviar mensaje', message: error.message });
    }
};
/**
 * Envía un mensaje multimedia
 */
export const sendMedia = async (req, res) => {
    try {
        const { userId, type, caption } = req.body;
        const slotId = req.slotId || 'slot-1';
        let companyId = resolveCompanyId(req);
        const channel = parseSupportedChannel(req.body?.channel);
        const file = req.file;
        if (!userId || !type || !file || !channel) {
            res.status(400).json({ error: 'Faltan parámetros' });
            return;
        }
        let user = isUUID(userId) ? await UserModel.findById(userId) : await UserModel.findByPhone(userId, channel, slotId);
        if (!user) {
            res.status(404).json({ error: 'Usuario no encontrado' });
            return;
        }
        companyId = resolveCompanyId(req, user.company_id);
        if (channel === 'telegram') {
            const providerMessageId = await sendTelegramMediaMessage({
                chatId: user.phone,
                type: type,
                filePath: file.path,
                fileName: file.originalname || 'file',
                mimeType: file.mimetype,
                caption,
                companyId,
                slotId
            });
            const message = await MessageModel.create({
                user_id: user.id,
                whatsapp_message_id: providerMessageId,
                sender: 'human',
                type: type,
                text: caption || type,
                media_url: `/uploads/${path.basename(file.path)}`,
                status: 'sent',
                timestamp: new Date(),
                company_id: user.company_id || req.user?.company_id,
                slot_id: req.slotId || 'slot-1',
            });
            await UserModel.updateLastSeen(user.id);
            res.json({ success: true, message: { id: message.id, text: message.text, mediaUrl: message.media_url } });
            return;
        }
        if (channel === 'instagram' || channel === 'messenger') {
            const absUrl = `${getApiPublicBase(req)}/uploads/${path.basename(file.path)}`;
            const providerMessageId = await sendMetaMediaMessage({
                recipientId: user.phone,
                type: type === 'voice' ? 'audio' : type,
                mediaUrl: absUrl,
                caption,
                channel: channel,
                companyId,
                slotId,
            });
            const message = await MessageModel.create({
                user_id: user.id,
                whatsapp_message_id: providerMessageId,
                sender: 'human',
                type: type,
                text: caption || type,
                media_url: `/uploads/${path.basename(file.path)}`,
                status: 'sent',
                timestamp: new Date(),
                company_id: companyId || user.company_id || null,
                slot_id: req.slotId || 'slot-1',
            });
            await UserModel.updateLastSeen(user.id);
            res.json({ success: true, message: { id: message.id, text: message.text, mediaUrl: message.media_url } });
            return;
        }
        if (channel === 'whatsapp') {
            const whatsappService = await getWhatsAppService(companyId, slotId);
            const mediaId = await whatsappService.uploadMedia(file.path, type, file.mimetype);
            const { destination: mediaPath } = await uploadFileToStorage({ path: file.path, originalname: file.originalname, mimetype: file.mimetype }, type, slotId);
            const whatsappMessageId = await whatsappService.sendMediaMessage(user.phone, type, mediaId, caption);
            const message = await MessageModel.create({
                user_id: user.id,
                whatsapp_message_id: whatsappMessageId,
                sender: 'human',
                type: type,
                text: caption || type,
                media_url: mediaPath,
                status: 'sent',
                timestamp: new Date(),
                company_id: user.company_id || req.user?.company_id,
                slot_id: slotId,
            });
            await UserModel.updateLastSeen(user.id);
            res.json({ success: true, message: { id: message.id, text: message.text, mediaUrl: await getSignedUrl(message.media_url) } });
            return;
        }
        res.status(400).json({ error: 'Canal no soportado para multimedia' });
    }
    catch (error) {
        logger.error('Error en sendMedia', error);
        res.status(500).json({ error: 'Error al enviar multimedia', message: error.message });
    }
    finally {
        if (req.file)
            try {
                fs.unlinkSync(req.file.path);
            }
            catch { }
    }
};
/**
 * Sube un archivo al servidor sin enviarlo
 */
export const deleteMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const companyId = req.user?.company_id;
        const msg = await MessageModel.findById(messageId);
        if (!msg) {
            res.status(404).json({ error: 'Mensaje no encontrado' });
            return;
        }
        if (companyId && msg.company_id && msg.company_id !== companyId) {
            res.status(403).json({ error: 'No autorizado' });
            return;
        }
        await MessageModel.deleteMessageAndFile(messageId);
        res.json({ success: true });
    }
    catch (error) {
        logger.error('Error al eliminar mensaje', error);
        res.status(500).json({ error: 'Error al eliminar mensaje' });
    }
};
export const uploadFile = async (req, res) => {
    const file = req.file;
    try {
        if (!file)
            return res.status(400).json({ error: 'No hay archivo' });
        let type = 'document';
        if (file.mimetype.startsWith('image/'))
            type = 'image';
        const slotId = req.slotId || 'slot-1';
        const { destination: mediaPath } = await uploadFileToStorage({ path: file.path, originalname: file.originalname, mimetype: file.mimetype }, type, slotId);
        res.json({ success: true, url: await getSignedUrl(mediaPath), media_path: mediaPath });
        try {
            fs.unlinkSync(file.path);
        }
        catch { }
    }
    catch (error) {
        logger.error('Error en uploadFile', {
            error: error.message,
            stack: error.stack,
            file: file ? { name: file.originalname, size: file.size, path: file.path } : 'no-file'
        });
        res.status(500).json({
            error: 'Error en el servidor al procesar la subida',
            details: error.message,
            stack: process.env.NODE_ENV === 'production' ? undefined : error.stack
        });
    }
};
//# sourceMappingURL=messagesController.js.map