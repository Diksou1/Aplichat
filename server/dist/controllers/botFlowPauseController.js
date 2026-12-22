import { logger } from '../utils/logger.js';
import { getChannelBotFlowPauseState, setChannelBotFlowPaused, } from '../services/botPauseService.js';
import { invalidateConversationsCache } from './conversationsController.js';
import { parseSupportedChannel } from '../utils/channels.js';
function resolveCompanyId(req) {
    const fromAuth = req.user?.company_id;
    const fromHeader = req.get('x-company-id');
    return String(fromAuth || fromHeader || '').trim();
}
function resolveSlotId(req) {
    return String(req.slotId || req.get('x-slot-id') || 'slot-1').trim() || 'slot-1';
}
export async function getBotFlowPause(req, res) {
    try {
        const companyId = resolveCompanyId(req);
        if (!companyId) {
            res.status(401).json({ error: 'companyId requerido' });
            return;
        }
        const channel = parseSupportedChannel(String(req.query.channel || req.body?.channel || 'whatsapp')) || 'whatsapp';
        const state = await getChannelBotFlowPauseState(companyId, resolveSlotId(req), channel);
        res.json({ ok: true, ...state });
    }
    catch (err) {
        logger.error('getBotFlowPause', err);
        res.status(500).json({ error: err?.message || 'Error' });
    }
}
export async function setBotFlowPause(req, res) {
    try {
        const companyId = resolveCompanyId(req);
        if (!companyId) {
            res.status(401).json({ error: 'companyId requerido' });
            return;
        }
        const slotId = resolveSlotId(req);
        const channel = parseSupportedChannel(String(req.body?.channel || req.query.channel || 'whatsapp')) || 'whatsapp';
        const paused = req.body?.paused === true || req.body?.paused === 'true' || req.body?.paused === 1;
        const result = await setChannelBotFlowPaused({ companyId, slotId, channel, paused });
        invalidateConversationsCache(companyId, slotId, channel);
        res.json({ ok: true, ...result });
    }
    catch (err) {
        logger.error('setBotFlowPause', err);
        res.status(500).json({ error: err?.message || 'Error' });
    }
}
