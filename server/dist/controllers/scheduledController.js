import { ScheduledEventModel } from '../models/ScheduledEvent.js';
import { logger } from '../utils/logger.js';
export const getScheduledEvents = async (req, res) => {
    try {
        const events = await ScheduledEventModel.findAll();
        const formatted = events.map(e => ({
            id: e.id,
            userId: e.user_id,
            status: e.status,
            schedule: typeof e.schedule === 'string' ? JSON.parse(e.schedule) : e.schedule,
            content: typeof e.content === 'string' ? JSON.parse(e.content) : e.content,
            createdAt: e.created_at
        }));
        res.json({ events: formatted });
    }
    catch (error) {
        logger.error('Error al obtener eventos programados', error);
        res.status(500).json({ error: 'Error al obtener eventos' });
    }
};
export const createScheduledEvent = async (req, res) => {
    try {
        const event = req.body;
        await ScheduledEventModel.create({
            id: event.id,
            user_id: event.userId,
            status: event.status || 'pending',
            schedule: event.schedule,
            content: event.content
        });
        res.status(201).json({ success: true });
    }
    catch (error) {
        logger.error('Error al crear evento programado', error);
        res.status(500).json({ error: 'Error al crear evento' });
    }
};
export const updateScheduledEvent = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, schedule } = req.body;
        await ScheduledEventModel.update(id, { status, schedule });
        res.json({ success: true });
    }
    catch (error) {
        logger.error('Error al actualizar evento programado', error);
        res.status(500).json({ error: 'Error al actualizar evento' });
    }
};
export const deleteScheduledEvent = async (req, res) => {
    try {
        const { id } = req.params;
        await ScheduledEventModel.deleteById(id);
        res.json({ success: true });
    }
    catch (error) {
        logger.error('Error al eliminar evento programado', error);
        res.status(500).json({ error: 'Error al eliminar evento' });
    }
};
export const deleteAllScheduledEvents = async (req, res) => {
    try {
        await ScheduledEventModel.deleteAll();
        res.json({ success: true });
    }
    catch (error) {
        logger.error('Error al eliminar todos los eventos programados', error);
        res.status(500).json({ error: 'Error al eliminar eventos' });
    }
};
//# sourceMappingURL=scheduledController.js.map