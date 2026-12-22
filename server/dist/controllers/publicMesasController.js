import { getPublicMesasData } from '../services/publicMesasService.js';
import { logger } from '../utils/logger.js';
/** Mesas en vivo (sin login) — para página pública apli-menu */
export async function getPublicMesas(req, res) {
    try {
        const { companyId } = req.params;
        const slotId = String(req.query.slot || 'slot-1');
        const locationId = String(req.query.location || '');
        if (!companyId || !/^[0-9a-f-]{36}$/i.test(companyId)) {
            return res.status(400).json({ success: false, error: 'ID de empresa inválido' });
        }
        const data = await getPublicMesasData(companyId, slotId, locationId);
        if (!data) {
            return res.status(404).json({ success: false, error: 'Empresa no encontrada' });
        }
        res.json({ success: true, data });
    }
    catch (error) {
        logger.error('Error al obtener mesas públicas', error);
        res.status(500).json({ success: false, error: error.message || 'Error interno' });
    }
}
//# sourceMappingURL=publicMesasController.js.map