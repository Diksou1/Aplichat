import { logger } from '../utils/logger.js';
import { readSocialPublishStore, writeSocialPublishStore, tryPublishSocialPost, listSocialPublishPostsForClient, retrySocialPublishPostById, deleteSocialPublishPostById, getSocialPublishPostStats as fetchSocialPublishPostStats, syncInstagramPostStatusesFromApi, } from '../services/socialPublishService.js';
import { getEngagementPanel, createCommentReplyRule, updateCommentReplyRule, deleteCommentReplyRule, reorderGlobalCommentReplyRules, getAutoReplyPanel, setMasterAutoReplyEnabled, GLOBAL_POST_ID, scanUnrepliedComments, } from '../services/socialCommentReplyService.js';
const ALLOWED_CHANNELS = new Set(['instagram', 'messenger', 'tiktok']);
function normalizeChannel(value) {
    const ch = String(value || '').toLowerCase().trim();
    return ALLOWED_CHANNELS.has(ch) ? ch : null;
}
function isMetaTokenErrorMessage(msg) {
    const s = String(msg || '').toLowerCase();
    return (s.includes('access token') ||
        s.includes('session has expired') ||
        s.includes('token expir') ||
        s.includes('oauth') ||
        s.includes('reconecta') ||
        s.includes('no conectado') ||
        s.includes('not connected'));
}
function respondSocialApiError(res, error, channel, logLabel) {
    const msg = error?.message || 'Error';
    if (isMetaTokenErrorMessage(msg)) {
        const label = channel === 'messenger' ? 'Messenger' : 'Instagram';
        res.status(401).json({
            success: false,
            needsReconnect: true,
            channel: channel || undefined,
            error: `Token de ${label} expirado. Ve a Ajustes → Integraciones → ${label} y reconecta.`,
        });
        return;
    }
    logger.error(logLabel, error);
    res.status(500).json({ success: false, error: msg });
}
export const listSocialPublishPosts = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user || {};
        const slotId = slot_id || req.slotId || 'slot-1';
        const channel = normalizeChannel(req.query.channel);
        if (!company_id)
            return res.status(400).json({ success: false, error: 'Empresa no identificada' });
        if (!channel)
            return res.status(400).json({ success: false, error: 'Canal inválido' });
        const posts = await listSocialPublishPostsForClient(company_id, slotId, channel);
        res.json({ success: true, posts });
    }
    catch (error) {
        logger.error('listSocialPublishPosts:', error);
        res.status(500).json({ success: false, error: error.message || 'Error al listar publicaciones' });
    }
};
export const createSocialPublishPost = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user || {};
        const slotId = slot_id || req.slotId || 'slot-1';
        const channel = normalizeChannel(req.body?.channel);
        if (!company_id)
            return res.status(400).json({ success: false, error: 'Empresa no identificada' });
        if (!channel)
            return res.status(400).json({ success: false, error: 'Canal inválido' });
        const mediaUrl = String(req.body?.mediaUrl || '').trim();
        const scheduledAt = String(req.body?.scheduledAt || '').trim();
        if (!mediaUrl)
            return res.status(400).json({ success: false, error: 'Falta mediaUrl' });
        if (!scheduledAt)
            return res.status(400).json({ success: false, error: 'Falta scheduledAt' });
        let post = {
            id: `sp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            channel: channel,
            postType: (['reel', 'image', 'video', 'post'].includes(req.body?.postType)
                ? req.body.postType
                : 'post'),
            caption: String(req.body?.caption || '').trim(),
            mediaName: String(req.body?.mediaName || 'archivo').trim(),
            mediaUrl,
            scheduledAt,
            status: 'scheduled',
            createdAt: new Date().toISOString(),
        };
        post = await tryPublishSocialPost(company_id, slotId, post);
        const store = await readSocialPublishStore(company_id, slotId);
        store[channel] = [post, ...(store[channel] || [])];
        await writeSocialPublishStore(company_id, slotId, store);
        res.json({
            success: true,
            post,
            published: post.status === 'published',
            message: post.status === 'published'
                ? 'Publicado en Instagram'
                : post.status === 'failed'
                    ? post.publishError || 'No se pudo publicar'
                    : 'Programado — se publicará automáticamente en la fecha indicada',
        });
    }
    catch (error) {
        logger.error('createSocialPublishPost:', error);
        res.status(500).json({ success: false, error: error.message || 'Error al guardar publicación' });
    }
};
export const retrySocialPublishPost = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user || {};
        const slotId = slot_id || req.slotId || 'slot-1';
        const channel = normalizeChannel(req.query.channel);
        const id = String(req.params.id || '').trim();
        if (!company_id)
            return res.status(400).json({ success: false, error: 'Empresa no identificada' });
        if (!channel || !id)
            return res.status(400).json({ success: false, error: 'Parámetros inválidos' });
        const post = await retrySocialPublishPostById(company_id, slotId, channel, id);
        if (!post)
            return res.status(404).json({ success: false, error: 'Publicación no encontrada' });
        res.json({
            success: true,
            post,
            published: post.status === 'published',
            message: post.status === 'published'
                ? 'Publicado en Instagram'
                : post.status === 'failed'
                    ? post.publishError || 'No se pudo publicar'
                    : 'Reintento en curso',
        });
    }
    catch (error) {
        logger.error('retrySocialPublishPost:', error);
        res.status(500).json({ success: false, error: error.message || 'Error al reintentar publicación' });
    }
};
export const deleteSocialPublishPost = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user || {};
        const slotId = slot_id || req.slotId || 'slot-1';
        const channel = normalizeChannel(req.query.channel);
        const id = String(req.params.id || '').trim();
        if (!company_id)
            return res.status(400).json({ success: false, error: 'Empresa no identificada' });
        if (!channel || !id)
            return res.status(400).json({ success: false, error: 'Parámetros inválidos' });
        const deleted = await deleteSocialPublishPostById(company_id, slotId, channel, id);
        if (!deleted) {
            return res.status(404).json({ success: false, error: 'Publicación no encontrada' });
        }
        res.json({ success: true });
    }
    catch (error) {
        logger.error('deleteSocialPublishPost:', error);
        res.status(500).json({ success: false, error: error.message || 'Error al eliminar publicación' });
    }
};
export const getSocialPublishPostStats = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user || {};
        const slotId = slot_id || req.slotId || 'slot-1';
        const channel = normalizeChannel(req.query.channel);
        const id = String(req.params.id || '').trim();
        if (!company_id)
            return res.status(400).json({ success: false, error: 'Empresa no identificada' });
        if (!id || (channel !== 'instagram' && channel !== 'messenger')) {
            return res.status(400).json({
                success: false,
                error: 'Estadísticas disponibles para Instagram y Facebook',
            });
        }
        const stats = await fetchSocialPublishPostStats(company_id, slotId, channel, id);
        if (!stats) {
            return res.status(404).json({ success: false, error: 'Publicación no encontrada o no publicada' });
        }
        res.json({ success: true, stats });
    }
    catch (error) {
        respondSocialApiError(res, error, normalizeChannel(req.query.channel) || null, 'getSocialPublishPostStats');
    }
};
export const getSocialPublishEngagement = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user || {};
        const slotId = slot_id || req.slotId || 'slot-1';
        const channel = normalizeChannel(req.query.channel);
        const id = String(req.params.id || '').trim();
        if (!company_id)
            return res.status(400).json({ success: false, error: 'Empresa no identificada' });
        if (!id || (channel !== 'instagram' && channel !== 'messenger')) {
            return res.status(400).json({
                success: false,
                error: 'Panel disponible para Instagram y Facebook',
            });
        }
        if (channel === 'instagram') {
            try {
                await syncInstagramPostStatusesFromApi(company_id, slotId);
            }
            catch (e) {
                logger.warn('getSocialPublishEngagement: sync IG', { error: e?.message || e });
            }
        }
        const panel = await getEngagementPanel(company_id, slotId, channel, id);
        if (!panel) {
            return res.status(404).json({ success: false, error: 'Publicación no encontrada o no publicada' });
        }
        // Respaldo: al abrir Comentarios, intenta responder pendientes ya listados.
        void scanUnrepliedComments(company_id, slotId, channel, id).catch((e) => logger.warn('getSocialPublishEngagement: scan', { error: e?.message || e }));
        res.json({ success: true, ...panel });
    }
    catch (error) {
        respondSocialApiError(res, error, normalizeChannel(req.query.channel) || null, 'getSocialPublishEngagement');
    }
};
export const createSocialCommentReplyRule = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user || {};
        const slotId = slot_id || req.slotId || 'slot-1';
        const channel = normalizeChannel(req.body?.channel || req.query.channel);
        const postId = String(req.params.id || req.body?.postId || '').trim();
        if (!company_id)
            return res.status(400).json({ success: false, error: 'Empresa no identificada' });
        if (!postId || (channel !== 'instagram' && channel !== 'messenger')) {
            return res.status(400).json({ success: false, error: 'Parámetros inválidos' });
        }
        const rule = await createCommentReplyRule(company_id, slotId, {
            channel: channel,
            postId,
            trigger: String(req.body?.trigger || ''),
            replyMessage: String(req.body?.replyMessage || ''),
            matchType: req.body?.matchType === 'any' ? 'any' : 'keywords',
            mentionUser: req.body?.mentionUser !== false,
        });
        res.json({ success: true, rule });
    }
    catch (error) {
        logger.error('createSocialCommentReplyRule:', error);
        res.status(400).json({ success: false, error: error.message || 'No se pudo crear la regla' });
    }
};
export const updateSocialCommentReplyRule = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user || {};
        const slotId = slot_id || req.slotId || 'slot-1';
        const ruleId = String(req.params.ruleId || '').trim();
        if (!company_id)
            return res.status(400).json({ success: false, error: 'Empresa no identificada' });
        if (!ruleId)
            return res.status(400).json({ success: false, error: 'Regla no indicada' });
        const rule = await updateCommentReplyRule(company_id, slotId, ruleId, {
            trigger: req.body?.trigger,
            replyMessage: req.body?.replyMessage,
            enabled: req.body?.enabled,
            matchType: req.body?.matchType === 'any' ? 'any' : req.body?.matchType === 'keywords' ? 'keywords' : undefined,
            mentionUser: req.body?.mentionUser !== undefined ? req.body.mentionUser !== false : undefined,
        });
        if (!rule)
            return res.status(404).json({ success: false, error: 'Regla no encontrada' });
        res.json({ success: true, rule });
    }
    catch (error) {
        logger.error('updateSocialCommentReplyRule:', error);
        res.status(400).json({ success: false, error: error.message || 'No se pudo actualizar la regla' });
    }
};
export const deleteSocialCommentReplyRule = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user || {};
        const slotId = slot_id || req.slotId || 'slot-1';
        const ruleId = String(req.params.ruleId || '').trim();
        if (!company_id)
            return res.status(400).json({ success: false, error: 'Empresa no identificada' });
        if (!ruleId)
            return res.status(400).json({ success: false, error: 'Regla no indicada' });
        const deleted = await deleteCommentReplyRule(company_id, slotId, ruleId);
        if (!deleted)
            return res.status(404).json({ success: false, error: 'Regla no encontrada' });
        res.json({ success: true });
    }
    catch (error) {
        logger.error('deleteSocialCommentReplyRule:', error);
        res.status(500).json({ success: false, error: error.message || 'No se pudo eliminar la regla' });
    }
};
export const getSocialAutoReplies = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user || {};
        const slotId = slot_id || req.slotId || 'slot-1';
        const channel = normalizeChannel(req.query.channel);
        if (!company_id)
            return res.status(400).json({ success: false, error: 'Empresa no identificada' });
        if (channel !== 'instagram' && channel !== 'messenger') {
            return res.status(400).json({ success: false, error: 'Canal inválido' });
        }
        const panel = await getAutoReplyPanel(company_id, slotId, channel);
        res.json({ success: true, ...panel });
    }
    catch (error) {
        logger.error('getSocialAutoReplies:', error);
        res.status(500).json({ success: false, error: error.message || 'Error al cargar respuestas automáticas' });
    }
};
export const createSocialAutoReply = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user || {};
        const slotId = slot_id || req.slotId || 'slot-1';
        const channel = normalizeChannel(req.body?.channel || req.query.channel);
        if (!company_id)
            return res.status(400).json({ success: false, error: 'Empresa no identificada' });
        if (channel !== 'instagram' && channel !== 'messenger') {
            return res.status(400).json({ success: false, error: 'Canal inválido' });
        }
        const rule = await createCommentReplyRule(company_id, slotId, {
            channel: channel,
            postId: GLOBAL_POST_ID,
            trigger: String(req.body?.trigger || ''),
            replyMessage: String(req.body?.replyMessage || ''),
            matchType: req.body?.matchType === 'any' ? 'any' : 'keywords',
            mentionUser: req.body?.mentionUser !== false,
        });
        const scanReplied = await scanUnrepliedComments(company_id, slotId, channel);
        res.json({ success: true, rule, scanReplied });
    }
    catch (error) {
        logger.error('createSocialAutoReply:', error);
        res.status(400).json({ success: false, error: error.message || 'No se pudo crear la regla' });
    }
};
export const reorderSocialAutoReplies = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user || {};
        const slotId = slot_id || req.slotId || 'slot-1';
        const channel = normalizeChannel(req.body?.channel || req.query.channel);
        if (!company_id)
            return res.status(400).json({ success: false, error: 'Empresa no identificada' });
        if (channel !== 'instagram' && channel !== 'messenger') {
            return res.status(400).json({ success: false, error: 'Canal inválido' });
        }
        const ruleIds = Array.isArray(req.body?.ruleIds)
            ? req.body.ruleIds.map((id) => String(id || '').trim()).filter(Boolean)
            : [];
        const rules = await reorderGlobalCommentReplyRules(company_id, slotId, channel, ruleIds);
        res.json({ success: true, rules });
    }
    catch (error) {
        logger.error('reorderSocialAutoReplies:', error);
        res.status(400).json({ success: false, error: error.message || 'No se pudo reordenar' });
    }
};
export const setSocialAutoRepliesMaster = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user || {};
        const slotId = slot_id || req.slotId || 'slot-1';
        const channel = normalizeChannel(req.body?.channel || req.query.channel);
        if (!company_id)
            return res.status(400).json({ success: false, error: 'Empresa no identificada' });
        if (channel !== 'instagram' && channel !== 'messenger') {
            return res.status(400).json({ success: false, error: 'Canal inválido' });
        }
        const enabled = req.body?.enabled !== false && req.body?.enabled !== 'false' && req.body?.enabled !== 0;
        const masterEnabled = await setMasterAutoReplyEnabled(company_id, slotId, channel, Boolean(enabled));
        let scanReplied = 0;
        if (masterEnabled) {
            scanReplied = await scanUnrepliedComments(company_id, slotId, channel);
        }
        res.json({ success: true, masterEnabled, scanReplied });
    }
    catch (error) {
        logger.error('setSocialAutoRepliesMaster:', error);
        res.status(400).json({ success: false, error: error.message || 'No se pudo actualizar el interruptor' });
    }
};
//# sourceMappingURL=socialPublishController.js.map