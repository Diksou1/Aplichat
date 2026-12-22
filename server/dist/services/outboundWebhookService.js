import axios from 'axios';
import { logger } from '../utils/logger.js';
import { SettingsModel } from '../models/Settings.js';
import { UserModel } from '../models/User.js';
import { updateLastAiEvent } from '../controllers/aiAutomationController.js';
import { parseCatalogOrderMessage } from '../utils/catalogOrderParser.js';
import { query } from '../config/database.js';
import { sendCatalogLinkForIntent } from './catalogLinkService.js';
import { isCatalogIntentMessage } from '../utils/catalogIntent.js';
import { handleCobrosPaySelection, isCobrosPayPayload, } from './cobrosPaymentService.js';
/** Contexto ERP/PIX que el cerebro necesita para resolver la tienda (IDST). */
async function resolveErpContext(companyId, slotId = 'slot-1') {
    if (!companyId)
        return {};
    const fromSettings = (await SettingsModel.get('erp_company_id', companyId, slotId))?.trim() || null;
    let iconosCompanyId = null;
    let iconosCompanyName = null;
    try {
        const res = await query('SELECT iconos_company_id, iconos_company_name FROM companies WHERE id = $1', [companyId]);
        iconosCompanyId = res.rows[0]?.iconos_company_id?.trim() || null;
        iconosCompanyName = res.rows[0]?.iconos_company_name?.trim() || null;
    }
    catch {
        // ignore
    }
    const erpCompanyId = fromSettings || iconosCompanyId;
    return {
        company_id: companyId,
        slot_id: slotId,
        erp_company_id: erpCompanyId,
        iconos_company_id: iconosCompanyId,
        iconos_company_name: iconosCompanyName,
    };
}
/**
 * Servicio para reenviar mensajes y eventos al ERP
 */
export class OutboundWebhookService {
    /**
     * Envía un mensaje recién creado al ERP
     */
    static async forwardMessage(message) {
        try {
            const user = await UserModel.findById(message.user_id);
            if (!user)
                return;
            const slotId = message.slot_id || user.slot_id || 'slot-1';
            const companyId = message.company_id || user.company_id;
            if (message.sender !== 'user') {
                logger.debug(`OUTBOUND WEBHOOK: Solo mensajes del cliente (sender=${message.sender}), ignorando ${message.id}`);
                return;
            }
            // PRIORIDAD: selección Met-pago → imagen+botón local. NUNCA reenviar COBROS_PAY al ERP
            // (el cerebro PIX responde con la URL kilométrica en texto plano).
            if (message.text && isCobrosPayPayload(message.text)) {
                try {
                    const sent = await handleCobrosPaySelection(user, message.text, slotId);
                    if (sent) {
                        logger.info(`OUTBOUND WEBHOOK: Tarjeta de cobro enviada — no se reenvía ${message.id} al ERP`);
                        return;
                    }
                    logger.warn('OUTBOUND WEBHOOK: tarjeta cobros no enviada (método/URL)', {
                        userId: user.id,
                        text: String(message.text).slice(0, 80),
                    });
                }
                catch (err) {
                    logger.warn('OUTBOUND WEBHOOK: fallo tarjeta cobros', err);
                }
                return;
            }
            const erpUrl = process.env.ERP_WEBHOOK_URL || await SettingsModel.get('erp_webhook_url', companyId, slotId);
            if (!erpUrl) {
                logger.debug('ERP_WEBHOOK_URL no configurada, ignorando reenvío');
                return;
            }
            if (!user.is_bot_enabled) {
                logger.info(`OUTBOUND WEBHOOK: Bot en PAUSA para usuario ${user.id}, ignorando reenvío al ERP`);
                return;
            }
            try {
                const { isChannelBotFlowPaused } = await import('./botPauseService.js');
                if (await isChannelBotFlowPaused(companyId, slotId, user.channel)) {
                    logger.info(`OUTBOUND WEBHOOK: Flujo pausado en canal ${user.channel} — no se reenvía ${message.id} al ERP`);
                    return;
                }
            }
            catch (pauseErr) {
                logger.warn('OUTBOUND WEBHOOK: no se pudo verificar pausa de canal', pauseErr);
            }
            const paymentReady = await SettingsModel.isPaymentMethodReady(companyId, slotId);
            if (!paymentReady) {
                logger.info(`OUTBOUND WEBHOOK: Método de pago pendiente — no se reenvía mensaje ${message.id} al ERP`);
                return;
            }
            const catalogOrder = message.text ? parseCatalogOrderMessage(message.text) : null;
            if (catalogOrder) {
                logger.debug(`OUTBOUND WEBHOOK: Pedido de catálogo ${message.id} — reenvío estructurado vía catalogOrderService`);
                return;
            }
            // Catálogo: imagen + botón URL en el canal (no texto plano). No reenviar a PIX.
            if (message.text && isCatalogIntentMessage(message.text)) {
                try {
                    const sent = await sendCatalogLinkForIntent(user, message.text, slotId);
                    if (sent) {
                        logger.info(`OUTBOUND WEBHOOK: Catálogo (imagen+botón) enviado — no se reenvía ${message.id} al ERP`);
                        return;
                    }
                }
                catch (err) {
                    logger.warn('OUTBOUND WEBHOOK: fallo envío catálogo rico, se reenvía a PIX', err);
                }
            }
            const erpContext = await resolveErpContext(companyId, slotId);
            const payload = {
                event: 'message_created',
                data: {
                    id: message.id,
                    userId: message.user_id,
                    phone: user.phone,
                    channel: user.channel,
                    sender: message.sender,
                    type: message.type,
                    text: message.text,
                    media_url: message.media_url,
                    timestamp: message.timestamp,
                    is_bot_enabled: user.is_bot_enabled,
                    ...erpContext,
                    metadata: {
                        whatsapp_message_id: message.whatsapp_message_id,
                        interactive: message.interactive
                    }
                }
            };
            updateLastAiEvent(payload);
            logger.info(`OUTBOUND WEBHOOK: Enviando mensaje ${message.id} al ERP`, {
                url: erpUrl,
                erp_company_id: erpContext.erp_company_id,
            });
            const response = await axios.post(erpUrl, payload, {
                timeout: 15000,
                headers: {
                    'Content-Type': 'application/json',
                    'X-CRM-Source': 'bot-crm'
                }
            });
            if (response.status >= 200 && response.status < 300) {
                logger.info(`OUTBOUND WEBHOOK: Mensaje ${message.id} sincronizado con éxito`);
            }
            else {
                logger.warn(`OUTBOUND WEBHOOK: El ERP respondió con status ${response.status}`, { data: response.data });
            }
        }
        catch (error) {
            logger.error('Error en reenvío de mensaje al ERP:', error.message);
        }
    }
    /**
     * Notifica cambios de estado en el Kanban al ERP
     */
    /**
     * Envía un pedido estructurado del catálogo público al ERP.
     */
    static async forwardCatalogOrder(message, order, matchedItems, user) {
        try {
            const slotId = message.slot_id || 'slot-1';
            const companyId = message.company_id;
            const erpUrl = process.env.ERP_WEBHOOK_URL || await SettingsModel.get('erp_webhook_url', companyId, slotId);
            if (!erpUrl)
                return;
            if (!user.is_bot_enabled) {
                logger.info(`OUTBOUND WEBHOOK: Bot en PAUSA para usuario ${user.id}, pedido de catálogo no reenviado`);
                return;
            }
            try {
                const { isChannelBotFlowPaused } = await import('./botPauseService.js');
                if (await isChannelBotFlowPaused(companyId, slotId, user.channel)) {
                    logger.info(`OUTBOUND WEBHOOK: Flujo pausado en canal ${user.channel} — pedido de catálogo no reenviado`);
                    return;
                }
            }
            catch (pauseErr) {
                logger.warn('OUTBOUND WEBHOOK: no se pudo verificar pausa de canal (pedido)', pauseErr);
            }
            const paymentReady = await SettingsModel.isPaymentMethodReady(companyId, slotId);
            if (!paymentReady) {
                logger.info(`OUTBOUND WEBHOOK: Método de pago pendiente — pedido de catálogo ${message.id} no reenviado`);
                return;
            }
            const erpContext = await resolveErpContext(companyId, slotId);
            const payload = {
                event: 'catalog_order',
                signal: '$nuevo%pedido',
                action: 'signal',
                userId: user.id,
                data: {
                    id: message.id,
                    userId: user.id,
                    phone: user.phone,
                    channel: user.channel,
                    sender: message.sender,
                    text: message.text,
                    timestamp: message.timestamp,
                    storeName: order.storeName,
                    total: order.total,
                    items: order.items,
                    matchedItems,
                    catalogOrder: order,
                    ...erpContext,
                },
            };
            updateLastAiEvent(payload);
            logger.info(`OUTBOUND WEBHOOK: Enviando pedido de catálogo ${message.id} al ERP`, {
                storeName: order.storeName,
                items: order.items.length,
            });
            await axios.post(erpUrl, payload, {
                timeout: 8000,
                headers: {
                    'Content-Type': 'application/json',
                    'X-CRM-Source': 'bot-crm',
                },
            });
        }
        catch (error) {
            logger.error('Error en reenvío de pedido de catálogo al ERP:', error.message);
        }
    }
    static async notifyStatusChange(userId, status) {
        try {
            const user = await UserModel.findById(userId);
            if (!user)
                return;
            const slotId = user.slot_id || 'slot-1';
            const companyId = user.company_id;
            const erpUrl = await SettingsModel.get('erp_webhook_url', companyId, slotId) || process.env.ERP_WEBHOOK_URL;
            if (!erpUrl)
                return;
            const payload = {
                event: 'user_status_changed',
                data: {
                    userId,
                    phone: user.phone,
                    channel: user.channel,
                    newStatus: status,
                    timestamp: new Date()
                }
            };
            await axios.post(erpUrl, payload, { timeout: 3000 });
            logger.info(`OUTBOUND WEBHOOK: Cambio de estado de ${userId} notificado al ERP`);
        }
        catch (error) {
            logger.error('Error notifying status change to ERP:', error.message);
        }
    }
}
//# sourceMappingURL=outboundWebhookService.js.map