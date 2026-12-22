import { UserModel } from '../models/User.js';
import { MessageModel } from '../models/Message.js';
import { logger } from '../utils/logger.js';
import { parseSupportedChannel } from '../utils/channels.js';
import { LabelModel } from '../models/Label.js';
import { triggerConversationEndEvents } from '../services/schedulerService.js';
import { syncKanbanLabel } from '../services/kanbanLabelService.js';
import { invalidateConversationsCache } from './conversationsController.js';
const isUUID = (str) => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(str);
};
/**
 * Actualiza un usuario
 */
export const updateUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const slotId = req.slotId || 'slot-1';
        const { name, phone, status, kanbanStatus, tags, isBotEnabled, isBlocked, avatar, avatar_url, channel } = req.body;
        const resolvedChannel = parseSupportedChannel(channel);
        let user = isUUID(userId) ? await UserModel.findById(userId) : await UserModel.findByPhone(userId, resolvedChannel || 'whatsapp', slotId);
        const updateData = {};
        if (name !== undefined)
            updateData.name = name;
        if (status !== undefined)
            updateData.status = status;
        if (kanbanStatus !== undefined)
            updateData.kanban_status = kanbanStatus;
        if (tags !== undefined)
            updateData.tags = tags;
        if (resolvedChannel)
            updateData.channel = resolvedChannel;
        if (isBotEnabled !== undefined) {
            if (isBotEnabled && user?.is_blocked) {
                updateData.is_bot_enabled = false;
            }
            else if (isBotEnabled) {
                updateData.is_bot_enabled = true;
                updateData.bot_paused_at = null;
            }
            else {
                updateData.is_bot_enabled = false;
                updateData.bot_paused_at = new Date();
            }
        }
        if (isBlocked !== undefined) {
            updateData.is_blocked = isBlocked;
            if (isBlocked) {
                updateData.is_bot_enabled = false;
                updateData.bot_paused_at = null;
                updateData.blocked_at = new Date();
            }
            else {
                updateData.blocked_at = null;
            }
        }
        if (avatar !== undefined || avatar_url !== undefined)
            updateData.avatar_url = avatar || avatar_url;
        if (user) {
            user = await UserModel.update(user.id, updateData);
            if (isBlocked === true && user?.blocked_at) {
                try {
                    const removed = await MessageModel.softDeleteFromUserSince(user.id, new Date(user.blocked_at));
                    logger.info('Mensajes ocultados tras bloqueo', { userId: user.id, removed });
                }
                catch (purgeErr) {
                    logger.warn('No se pudieron ocultar mensajes post-bloqueo', purgeErr);
                }
            }
            if (kanbanStatus !== undefined)
                await syncKanbanLabel(user.id, kanbanStatus);
            if (kanbanStatus === 'closed' || updateData.kanban_status === 'closed')
                triggerConversationEndEvents(user);
            const companyId = req.user?.company_id || user.company_id || 'default';
            invalidateConversationsCache(companyId, slotId, user.channel);
        }
        else {
            const phoneToUse = phone || userId;
            user = await UserModel.create({
                phone: phoneToUse,
                channel: resolvedChannel || 'whatsapp',
                name: name || phoneToUse,
                status: status || 'Lead',
                kanban_status: kanbanStatus || 'new',
                tags: tags || [],
                avatar_url: avatar || avatar_url || null,
                is_bot_enabled: isBotEnabled !== undefined ? isBotEnabled : true,
                slot_id: slotId
            });
        }
        if (!user) {
            res.status(500).json({ error: 'No se pudo crear o actualizar el usuario' });
            return;
        }
        const labels = await LabelModel.findByUserId(user.id);
        res.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                channel: user.channel,
                status: user.status,
                kanbanStatus: user.kanban_status,
                tags: user.tags,
                labels: labels,
                isBotEnabled: user.is_bot_enabled,
                botPausedAt: user.bot_paused_at,
                isBlocked: user.is_blocked,
                lastSeen: user.last_seen,
                avatar: user.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.phone)}&background=00a884&color=fff`,
            },
        });
    }
    catch (error) {
        logger.error('Error al actualizar usuario', error);
        res.status(500).json({ error: 'Error al actualizar usuario' });
    }
};
/**
 * Lista contactos bloqueados del slot actual.
 */
export const getBlockedUsers = async (req, res) => {
    try {
        const slotId = req.slotId || 'slot-1';
        const companyId = req.user?.company_id;
        const users = await UserModel.findBlocked({ slotId, companyId });
        res.json({
            users: users.map(user => ({
                id: user.id,
                name: user.name,
                phone: user.phone,
                channel: user.channel,
                isBlocked: user.is_blocked,
                lastSeen: user.last_seen,
                avatar: user.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.phone)}&background=ef4444&color=fff`,
            })),
        });
    }
    catch (error) {
        logger.error('Error al listar usuarios bloqueados', error);
        res.status(500).json({ error: 'Error al listar usuarios bloqueados' });
    }
};
/**
 * Obtiene un usuario por ID o Teléfono
 */
export const getUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const resolvedChannel = parseSupportedChannel(req.query.channel);
        let user = isUUID(userId) ? await UserModel.findById(userId) : await UserModel.findByPhone(userId, resolvedChannel || 'whatsapp', req.slotId || 'slot-1');
        if (!user) {
            res.status(404).json({ error: 'Usuario no encontrado' });
            return;
        }
        const labels = await LabelModel.findByUserId(user.id);
        res.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                channel: user.channel,
                status: user.status,
                kanbanStatus: user.kanban_status,
                tags: user.tags,
                labels: labels,
                isBotEnabled: user.is_bot_enabled,
                botPausedAt: user.bot_paused_at,
                isBlocked: user.is_blocked,
                lastSeen: user.last_seen,
                avatar: user.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.phone)}&background=00a884&color=fff`,
            },
        });
    }
    catch (error) {
        logger.error('Error al obtener usuario', error);
        res.status(500).json({ error: 'Error al obtener usuario' });
    }
};
/**
 * Elimina un usuario por ID o Teléfono
 */
export const deleteUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const resolvedChannel = parseSupportedChannel(req.query.channel);
        let user = isUUID(userId) ? await UserModel.findById(userId) : await UserModel.findByPhone(userId, resolvedChannel || 'whatsapp');
        if (!user) {
            res.status(404).json({ error: 'Usuario no encontrado' });
            return;
        }
        await UserModel.delete(user.id);
        res.json({ success: true, message: 'Usuario eliminado con éxito' });
    }
    catch (error) {
        logger.error('Error al eliminar usuario', error);
        res.status(500).json({ error: 'Error al eliminar usuario' });
    }
};
//# sourceMappingURL=usersController.js.map