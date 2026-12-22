import { syncGmailInbox } from '../services/gmailService.js';
import { invalidateConversationsCache } from './conversationsController.js';
import { logger } from '../utils/logger.js';
export const syncGmailInboxHandler = async (req, res) => {
    try {
        const companyId = String(req.user?.company_id || '').trim();
        const slotId = String(req.slotId || 'slot-1');
        if (!companyId) {
            res.status(401).json({ error: 'Sin empresa' });
            return;
        }
        const force = String(req.query.force || req.body?.force || '') === 'true' || req.body?.force === true;
        const result = await syncGmailInbox(companyId, slotId, { force, maxResults: 50 });
        if (result.imported > 0) {
            invalidateConversationsCache(companyId, slotId, 'email');
        }
        res.json({ success: true, ...result });
    }
    catch (e) {
        logger.error('syncGmailInboxHandler', e);
        res.status(500).json({ error: e?.message || 'Error al sincronizar Gmail' });
    }
};
//# sourceMappingURL=gmailSyncController.js.map