/**
 * Sirve adjuntos de imagen de Gmail bajo demanda (espejo): sin guardar bytes en BD.
 * Solo responde si existe un mensaje sincronizado con whatsapp_message_id = gmail:{messageId}.
 */
import axios from 'axios';
import { query } from '../config/database.js';
import { refreshAccessTokenIfNeeded } from '../services/gmailService.js';
import { logger } from '../utils/logger.js';
import { collectOrderedImageParts } from '../utils/gmailMirrorParts.js';
const GMAIL_API_MESSAGES = 'https://gmail.googleapis.com/gmail/v1/users/me/messages';
function decodeAttachmentData(b64url) {
    const s = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
    const pad = s.length % 4;
    const fixed = pad ? s + '='.repeat(4 - pad) : s;
    return Buffer.from(fixed, 'base64');
}
function safeMime(m) {
    const x = String(m || '').toLowerCase().trim();
    if (x.startsWith('image/') && x.length < 80 && !/[\r\n;]/.test(x))
        return x;
    return 'application/octet-stream';
}
/** GET /api/gmail/mirror/attachment/:messageId/:attachmentId?mime=image%2Fpng */
export async function getGmailMirrorAttachment(req, res) {
    try {
        const messageId = String(req.params.messageId || req.params.gmailMessageId || '').trim();
        const attachmentId = String(req.params.attachmentId || '').trim();
        if (!messageId || !attachmentId || messageId.length > 128 || attachmentId.length > 512) {
            return res.status(400).json({ error: 'invalid_params' });
        }
        if (!/^[a-zA-Z0-9_-]+$/.test(messageId)) {
            return res.status(400).json({ error: 'invalid_message_id' });
        }
        const waKey = `gmail:${messageId}`;
        const exists = await query('SELECT 1 FROM messages WHERE whatsapp_message_id = $1 LIMIT 1', [waKey]);
        if (!exists.rows?.length) {
            return res.status(404).json({ error: 'message_not_in_crm' });
        }
        const optionalKey = process.env.GMAIL_MIRROR_KEY;
        if (optionalKey && String(req.query.key || '') !== optionalKey) {
            return res.status(403).json({ error: 'forbidden' });
        }
        const accessToken = await refreshAccessTokenIfNeeded();
        const url = `${GMAIL_API_MESSAGES}/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachmentId)}`;
        const r = await axios.get(url, {
            headers: { Authorization: `Bearer ${accessToken}` },
            timeout: 20000,
            responseType: 'json',
        });
        const raw = r.data?.data;
        if (!raw) {
            return res.status(404).json({ error: 'attachment_empty' });
        }
        const buf = decodeAttachmentData(raw);
        const mime = safeMime(req.query.mime);
        res.setHeader('Content-Type', mime);
        res.setHeader('Cache-Control', 'private, max-age=3600');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        return res.status(200).send(buf);
    }
    catch (e) {
        const status = e?.response?.status;
        logger.warn('gmail mirror attachment failed', { status, err: e?.message });
        if (status === 404)
            return res.status(404).json({ error: 'gmail_not_found' });
        return res.status(502).json({ error: 'gmail_fetch_failed' });
    }
}
async function fetchFullGmailMessage(accessToken, messageId) {
    const url = `${GMAIL_API_MESSAGES}/${encodeURIComponent(messageId)}`;
    const r = await axios.get(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: { format: 'full' },
        timeout: 25000,
    });
    return r.data || {};
}
function assertMirrorAllowed(req, messageId) {
    const optionalKey = process.env.GMAIL_MIRROR_KEY;
    if (optionalKey && String(req.query.key || '') !== optionalKey) {
        return { ok: false, status: 403 };
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(messageId) || messageId.length > 128) {
        return { ok: false, status: 400 };
    }
    return { ok: true };
}
/**
 * GET /api/gmail/mirror/image/:messageId/:index
 * Índice 0..n-1 según orden HTML (cid) cuando aplica; si no, orden MIME.
 */
export async function getGmailMirrorImageByIndex(req, res) {
    try {
        const messageId = String(req.params.messageId || req.params.gmailMessageId || '').trim();
        const index = Number.parseInt(String(req.params.index ?? ''), 10);
        const gate = assertMirrorAllowed(req, messageId);
        if (!gate.ok)
            return res.status(gate.status).json({ error: 'forbidden_or_bad_id' });
        const waKey = `gmail:${messageId}`;
        const exists = await query('SELECT 1 FROM messages WHERE whatsapp_message_id = $1 LIMIT 1', [waKey]);
        if (!exists.rows?.length)
            return res.status(404).json({ error: 'message_not_in_crm' });
        if (!Number.isFinite(index) || index < 0 || index > 64) {
            return res.status(400).json({ error: 'bad_index' });
        }
        const accessToken = await refreshAccessTokenIfNeeded();
        const msg = await fetchFullGmailMessage(accessToken, messageId);
        const payload = msg?.payload;
        if (!payload)
            return res.status(404).json({ error: 'no_payload' });
        const parts = collectOrderedImageParts(payload);
        if (index >= parts.length)
            return res.status(404).json({ error: 'image_index_out_of_range' });
        const p = parts[index];
        let buf;
        if (p.inlineData) {
            buf = decodeAttachmentData(p.inlineData);
        }
        else if (p.attachmentId) {
            const url = `${GMAIL_API_MESSAGES}/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(p.attachmentId)}`;
            const r = await axios.get(url, {
                headers: { Authorization: `Bearer ${accessToken}` },
                timeout: 20000,
                responseType: 'json',
            });
            const raw = r.data?.data;
            if (!raw)
                return res.status(404).json({ error: 'attachment_empty' });
            buf = decodeAttachmentData(raw);
        }
        else {
            return res.status(404).json({ error: 'attachment_empty' });
        }
        const mime = safeMime(p.mimeType);
        res.setHeader('Content-Type', mime);
        res.setHeader('Cache-Control', 'private, max-age=3600');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        return res.status(200).send(buf);
    }
    catch (e) {
        const status = e?.response?.status;
        logger.warn('gmail mirror image by index failed', { status, err: e?.message });
        if (status === 404)
            return res.status(404).json({ error: 'gmail_not_found' });
        return res.status(502).json({ error: 'gmail_fetch_failed' });
    }
}
/** Alias para rutas api.ts */
export const getGmailMirrorImage = getGmailMirrorImageByIndex;
