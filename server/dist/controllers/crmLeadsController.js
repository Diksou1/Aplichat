import { query } from '../config/database.js';
import { UserModel } from '../models/User.js';
import { logger } from '../utils/logger.js';
import { invalidateConversationsCache } from './conversationsController.js';
function mapEstadoToKanban(estado) {
    switch (estado) {
        case 'Descartado':
            return 'closed';
        case 'Calificado':
            return 'paid';
        case 'Nuevo':
            return 'new';
        default:
            return 'interested';
    }
}
function mapKanbanToEstado(kanbanStatus, isBlocked) {
    if (isBlocked || kanbanStatus === 'closed')
        return 'Descartado';
    if (kanbanStatus === 'new')
        return 'Nuevo';
    if (['paid', 'client', 'new_client', 'old_client'].includes(String(kanbanStatus || ''))) {
        return 'Calificado';
    }
    return 'Contactado';
}
function mapUserToLead(user) {
    const tags = Array.isArray(user.tags) ? user.tags : [];
    return {
        id: user.id,
        crmUserId: user.id,
        nombre: user.name || user.phone,
        email: user.email || '',
        telefono: user.phone,
        empresa: tags[0] || '-',
        estado: mapKanbanToEstado(user.kanban_status, user.is_blocked),
        channel: user.channel,
        origen: user.channel || 'WhatsApp',
        avatar: user.avatar_url,
        lastSeen: user.last_seen,
    };
}
async function resolveCompanyId(req) {
    const jwtCompanyId = req.user?.company_id;
    const erpHeader = String(req.headers['x-erp-company-id'] || '').trim();
    if (erpHeader) {
        const byErp = await query(`SELECT id::text AS id
       FROM companies
       WHERE COALESCE(iconos_company_id::text, '') = $1
          OR id::text = $1
       LIMIT 1`, [erpHeader]);
        if (byErp.rows[0]?.id)
            return byErp.rows[0].id;
    }
    return jwtCompanyId ? String(jwtCompanyId) : null;
}
export const listCrmLeads = async (req, res) => {
    try {
        const slotId = req.slotId || 'slot-1';
        const companyId = await resolveCompanyId(req);
        const erpHeader = String(req.headers['x-erp-company-id'] || '').trim();
        if (!companyId && !erpHeader) {
            res.status(400).json({ error: 'Empresa no identificada' });
            return;
        }
        let result;
        if (erpHeader) {
            // Puede haber varias empresas CRM vinculadas al mismo ID de Apli Gestión
            result = await query(`SELECT u.id, u.phone, u.name, u.email, u.channel, u.kanban_status, u.is_blocked,
                u.avatar_url, u.last_seen, u.status, u.tags
         FROM users u
         INNER JOIN companies c ON u.company_id::text = c.id::text
         WHERE u.slot_id = $2
           AND (COALESCE(c.iconos_company_id::text, '') = $1 OR c.id::text = $1)
         ORDER BY u.last_seen DESC NULLS LAST, u.created_at DESC`, [erpHeader, slotId]);
        }
        else {
            result = await query(`SELECT id, phone, name, email, channel, kanban_status, is_blocked, avatar_url, last_seen, status, tags
         FROM users
         WHERE company_id::text = $1 AND slot_id = $2
         ORDER BY last_seen DESC NULLS LAST, created_at DESC`, [companyId, slotId]);
        }
        const leads = result.rows.map(mapUserToLead);
        const activos = leads.filter((l) => l.estado !== 'Descartado').length;
        const resolvedCompanyId = companyId || erpHeader;
        res.json({
            leads,
            stats: {
                total: leads.length,
                activos,
                inactivos: leads.length - activos,
            },
            companyId: resolvedCompanyId,
        });
    }
    catch (error) {
        logger.error('Error al listar leads CRM', error);
        res.status(500).json({ error: 'Error al cargar leads del CRM' });
    }
};
export const createCrmLead = async (req, res) => {
    try {
        const slotId = req.slotId || 'slot-1';
        const companyId = await resolveCompanyId(req);
        if (!companyId) {
            res.status(400).json({ error: 'Empresa no identificada' });
            return;
        }
        const { nombre, email, telefono, origen, interes, estado } = req.body || {};
        if (!nombre?.trim()) {
            res.status(400).json({ error: 'El nombre es obligatorio' });
            return;
        }
        const phone = String(telefono || '').trim() || `lead-${Date.now()}`;
        const channel = String(origen || 'whatsapp').toLowerCase().includes('mail')
            ? 'email'
            : String(origen || 'whatsapp').toLowerCase().includes('insta')
                ? 'instagram'
                : 'whatsapp';
        const user = await UserModel.create({
            phone,
            name: String(nombre).trim(),
            email: email || undefined,
            channel,
            company_id: companyId,
            slot_id: slotId,
            is_bot_enabled: true,
        });
        const updateData = { kanban_status: mapEstadoToKanban(estado) };
        if (interes)
            updateData.tags = [String(interes)];
        const saved = await UserModel.update(user.id, updateData);
        invalidateConversationsCache(companyId, slotId, channel);
        res.status(201).json({ lead: mapUserToLead(saved) });
    }
    catch (error) {
        logger.error('Error al crear lead CRM', error);
        res.status(500).json({ error: 'Error al crear lead' });
    }
};
export const updateCrmLead = async (req, res) => {
    try {
        const slotId = req.slotId || 'slot-1';
        const companyId = await resolveCompanyId(req);
        const { leadId } = req.params;
        const { nombre, email, telefono, origen, interes, estado } = req.body || {};
        const existing = await UserModel.findById(leadId);
        if (!existing) {
            res.status(404).json({ error: 'Lead no encontrado' });
            return;
        }
        if (companyId && existing.company_id && existing.company_id !== companyId) {
            res.status(403).json({ error: 'No autorizado para este lead' });
            return;
        }
        const updateData = {};
        if (nombre !== undefined)
            updateData.name = nombre;
        if (email !== undefined)
            updateData.email = email;
        if (telefono !== undefined)
            updateData.phone = telefono;
        if (estado !== undefined)
            updateData.kanban_status = mapEstadoToKanban(estado);
        if (interes !== undefined)
            updateData.tags = interes ? [String(interes)] : [];
        const user = await UserModel.update(leadId, updateData);
        invalidateConversationsCache(companyId || user.company_id || 'default', slotId, user.channel);
        res.json({ lead: mapUserToLead(user) });
    }
    catch (error) {
        logger.error('Error al actualizar lead CRM', error);
        res.status(500).json({ error: 'Error al actualizar lead' });
    }
};
//# sourceMappingURL=crmLeadsController.js.map