import { getGmailMessageMetadata as getGmailMessageMetadataService } from '../services/gmailService.js';
import { logger } from '../utils/logger.js';
export const getGmailMessageMetadata = async (req, res) => {
    try {
        const { messageId } = req.params;
        if (!messageId) {
            res.status(400).json({ error: 'messageId requerido' });
            return;
        }
        const companyId = String(req.user?.company_id || '').trim() || undefined;
        const slotId = String(req.slotId || 'slot-1');
        const meta = await getGmailMessageMetadataService(messageId, companyId, slotId);
        res.json({
            internalDateMs: meta.internalDateMs,
            subject: meta.subject || '',
            threadId: meta.threadId || '',
        });
    }
    catch (e) {
        const msg = e?.response?.data?.error?.message || e?.message || String(e);
        logger.warn('gmail metadata', { messageId: req.params.messageId, msg });
        res.status(502).json({ error: msg });
    }
};
//# sourceMappingURL=gmailMetadataController.js.map