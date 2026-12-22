import { UserModel } from '../models/User.js';
import { MessageModel } from '../models/Message.js';
import { sendGmailOutbound } from '../services/gmailService.js';
import { logger } from '../utils/logger.js';
import { invalidateConversationsCache, invalidateMessagesCache } from './conversationsController.js';
function companyAndSlot(req) {
    const companyId = req.user?.company_id ||
        (typeof req.headers['x-company-id'] === 'string' ? req.headers['x-company-id'] : undefined);
    const slotId = String(req.slotId || req.headers['x-slot-id'] || 'slot-1');
    return { companyId, slotId };
}
function normalizeEmail(raw) {
    return String(raw || '')
        .trim()
        .toLowerCase()
        .replace(/^email:/i, '');
}
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
export const composeGmailMessage = async (req, res) => {
    try {
        const { companyId, slotId } = companyAndSlot(req);
        if (!companyId) {
            res.status(401).json({ error: 'No autenticado' });
            return;
        }
        const toEmail = normalizeEmail(String(req.body?.toEmail || req.body?.to || ''));
        const subject = String(req.body?.subject || '').trim().slice(0, 250);
        const bodyText = String(req.body?.bodyText || req.body?.text || '').trim();
        const bodyHtml = String(req.body?.bodyHtml || '').trim() || undefined;
        const nameHint = String(req.body?.name || '').trim().slice(0, 120) || undefined;
        const userIdHint = String(req.body?.userId || '').trim() || undefined;
        if (!isValidEmail(toEmail)) {
            res.status(400).json({ error: 'Destinatario inválido. Usa un correo válido.' });
            return;
        }
        if (!bodyText && !bodyHtml) {
            res.status(400).json({ error: 'Escribe el mensaje del correo.' });
            return;
        }
        const plain = bodyText ||
            String(bodyHtml || '')
                .replace(/<[^>]+>/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        if (!plain) {
            res.status(400).json({ error: 'Escribe el mensaje del correo.' });
            return;
        }
        const sent = await sendGmailOutbound({
            toEmail,
            subject: subject || '(sin asunto)',
            bodyText: plain,
            bodyHtml,
        }, companyId, slotId);
        let user = null;
        if (userIdHint) {
            try {
                user = await UserModel.findById(userIdHint);
            }
            catch {
                user = null;
            }
        }
        if (!user) {
            user = await UserModel.findByPhone(toEmail, 'email', slotId);
        }
        if (!user) {
            user = await UserModel.create({
                phone: toEmail,
                channel: 'email',
                name: nameHint || toEmail.split('@')[0],
                email: toEmail,
                company_id: companyId,
                slot_id: slotId,
                is_bot_enabled: false,
            });
        }
        const message = await MessageModel.create({
            user_id: user.id,
            whatsapp_message_id: sent.gmailMessageId,
            sender: 'human',
            type: 'text',
            text: plain,
            status: 'sent',
            timestamp: new Date(),
            company_id: companyId,
            slot_id: slotId,
            button: {
                type: 'gmail',
                value: sent.gmailMessageId,
                emailSubject: subject || '(sin asunto)',
                ...(sent.threadId ? { emailThreadId: sent.threadId, threadId: sent.threadId } : {}),
                compose: true,
            },
        });
        await UserModel.updateLastSeen(user.id);
        invalidateConversationsCache(companyId, slotId, 'email');
        invalidateMessagesCache(user.id, slotId, 'email');
        res.json({
            success: true,
            gmailMessageId: sent.gmailMessageId,
            threadId: sent.threadId || null,
            userId: user.id,
            message: {
                id: message.id,
                text: message.text,
                timestamp: message.timestamp,
            },
        });
    }
    catch (err) {
        logger.error('Error al redactar/enviar Gmail', err);
        const msg = String(err?.message || 'Error al enviar correo');
        res.status(500).json({ error: msg.includes('token') || msg.includes('Gmail') ? msg : 'Error al enviar correo' });
    }
};
//# sourceMappingURL=gmailComposeController.js.map