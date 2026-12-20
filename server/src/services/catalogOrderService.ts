import { query } from '../config/database.js';
import { logger } from '../utils/logger.js';
import type { Message } from '../models/Message.js';
import { UserModel } from '../models/User.js';
import { SettingsModel } from '../models/Settings.js';
import { syncKanbanLabel } from './kanbanLabelService.js';
import { OutboundWebhookService } from './outboundWebhookService.js';
import { getWhatsAppService } from './whatsappService.js';
import { sendMetaTextMessage, sendTelegramTextMessage } from '../controllers/messagesController.js';
import { twilioService } from './twilioService.js';
import { sendCobrosPaymentChooser } from './cobrosPaymentService.js';
import {
  parseCatalogOrderMessage,
  ParsedCatalogOrder,
  ParsedCatalogOrderLine,
} from '../utils/catalogOrderParser.js';

interface MatchedProductLine extends ParsedCatalogOrderLine {
  productId?: string;
  unitPrice?: number;
  externalId?: string;
}

function normalizeName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
}

function formatMoney(n: number): string {
  return `S/ ${Number(n || 0).toFixed(2)}`;
}

function buildCatalogOrderAck(order: ParsedCatalogOrder): string {
  const lines = order.items.map((item) => {
    const variant = item.variantLabel ? ` (${item.variantLabel})` : '';
    return `• ${item.name}${variant} x${item.qty} — ${formatMoney(item.lineTotal)}`;
  });
  return ['¡Pedido recibido! ✅', '', ...lines, '', `Total: ${formatMoney(order.total)}`].join('\n');
}

async function matchOrderLines(
  companyId: string | null | undefined,
  items: ParsedCatalogOrderLine[]
): Promise<MatchedProductLine[]> {
  if (!companyId) return items.map((item) => ({ ...item }));

  const matched: MatchedProductLine[] = [];
  for (const item of items) {
    try {
      const res = await query(
        `SELECT id, name, price, external_id, variant_stock
         FROM products
         WHERE company_id = $1 AND UPPER(TRIM(name)) = $2
         LIMIT 1`,
        [companyId, normalizeName(item.name)]
      );
      const row = res.rows[0];
      if (!row) {
        matched.push({ ...item });
        continue;
      }

      const unitPrice =
        item.qty > 0 ? Number((item.lineTotal / item.qty).toFixed(2)) : Number(row.price || 0);

      matched.push({
        ...item,
        productId: row.id,
        externalId: row.external_id || undefined,
        unitPrice,
      });
    } catch (err) {
      logger.warn('catalogOrderService: error al cruzar producto', { name: item.name, err });
      matched.push({ ...item });
    }
  }
  return matched;
}

async function markNewOrder(userId: string): Promise<void> {
  await UserModel.update(userId, { kanban_status: 'new_order' as any });
  await syncKanbanLabel(userId, 'new_order');
  await OutboundWebhookService.notifyStatusChange(userId, 'new_order').catch(() => {});
}

async function sendCatalogOrderAck(
  user: Awaited<ReturnType<typeof UserModel.findById>>,
  order: ParsedCatalogOrder
): Promise<void> {
  if (!user || !user.is_bot_enabled) return;

  const slotId = user.slot_id || 'slot-1';
  const paymentReady = await SettingsModel.isPaymentMethodReady(user.company_id, slotId);
  if (!paymentReady) return;

  const channel = String(user.channel || 'whatsapp').toLowerCase();
  const recipientId = String(user.phone || '').trim();
  if (!recipientId) return;

  const response = buildCatalogOrderAck(order);
  let providerMessageId = '';

  try {
    if (channel === 'whatsapp') {
      const whatsappService = await getWhatsAppService(user.company_id, slotId);
      providerMessageId = await whatsappService.sendTextMessage(recipientId, response);
    } else if (channel === 'instagram' || channel === 'messenger') {
      providerMessageId = await sendMetaTextMessage(
        recipientId,
        response,
        channel as 'instagram' | 'messenger',
        user.company_id,
        slotId
      );
    } else if (channel === 'telegram') {
      providerMessageId = await sendTelegramTextMessage(
        recipientId,
        response,
        undefined,
        user.company_id,
        slotId
      );
    } else if (channel === 'sms') {
      const { sid } = await twilioService.sendSMS(recipientId, response, user.company_id, slotId);
      providerMessageId = sid;
    } else {
      logger.warn('CATALOG ORDER: canal no soportado para ack', { channel, userId: user.id });
      return;
    }

    if (providerMessageId) {
      const { MessageModel } = await import('../models/Message.js');
      await MessageModel.create({
        user_id: user.id,
        whatsapp_message_id: providerMessageId,
        sender: 'bot',
        text: response,
        status: 'sent',
        timestamp: new Date(),
        company_id: user.company_id,
        slot_id: slotId,
      });
      logger.info('CATALOG ORDER: ack enviado al cliente', {
        userId: user.id,
        channel,
        mid: providerMessageId.slice(0, 12),
      });
    }

    // Botones Yape / BCP / … desde Bolsa de Cobros (imagen+URL al elegir)
    const chooserOk = await sendCobrosPaymentChooser(user, slotId);
    if (!chooserOk) {
      const fallback =
        '¿Cómo deseas pagar? Aún no hay links de cobro configurados. Revisa Bolsa de Cobros en ApliChats.';
      if (channel === 'whatsapp') {
        const wa = await getWhatsAppService(user.company_id, slotId);
        await wa.sendTextMessage(recipientId, fallback);
      } else if (channel === 'instagram' || channel === 'messenger') {
        await sendMetaTextMessage(
          recipientId,
          fallback,
          channel as 'instagram' | 'messenger',
          user.company_id,
          slotId
        );
      }
      logger.warn('CATALOG ORDER: chooser de pago no enviado', { userId: user.id });
    }
  } catch (err: any) {
    logger.error('CATALOG ORDER: error al enviar ack', {
      userId: user.id,
      channel,
      message: err?.message || err,
    });
  }
}

/**
 * Procesa un mensaje entrante con formato de pedido del catálogo público.
 * Retorna el pedido parseado si se detectó y procesó.
 */
export async function handleIncomingCatalogOrder(message: Message): Promise<ParsedCatalogOrder | null> {
  if (!message.text || message.sender === 'bot') return null;

  const order = parseCatalogOrderMessage(message.text);
  if (!order) return null;

  const user = await UserModel.findById(message.user_id);
  if (!user) return null;

  logger.info('CATALOG ORDER: pedido detectado', {
    userId: user.id,
    storeName: order.storeName,
    items: order.items.length,
    total: order.total,
  });

  await markNewOrder(user.id);

  const matchedItems = await matchOrderLines(user.company_id, order.items);

  await OutboundWebhookService.forwardCatalogOrder(message, order, matchedItems, user).catch((err) => {
    logger.error('CATALOG ORDER: error al reenviar al ERP', err);
  });

  await sendCatalogOrderAck(user, order);

  // Asistente de Deudas: PIX/venta → registrar deuda pendiente (monto + identidad del chat)
  try {
    const { openDebtFromCatalogOrder } = await import('./debtAssistantService.js');
    await openDebtFromCatalogOrder({
      companyId: user.company_id,
      user,
      order: { total: order.total, storeName: order.storeName },
      orderId: `cat_${message.id || `${user.id}_${Date.now()}`}`,
    });
  } catch (debtErr) {
    logger.warn('CATALOG ORDER: asistente deudas no registrado', debtErr);
  }

  return order;
}
