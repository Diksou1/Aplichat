/**
 * Controlador para manejar webhooks de WhatsApp (Meta)
 */
import { Request, Response } from 'express';
import { UserModel } from '../models/User.js';
import { MessageModel } from '../models/Message.js';
import { BotService } from '../services/botService.js';
import { logger } from '../utils/logger.js';
import { getWhatsAppService } from '../services/whatsappService.js';
import { getWhatsAppRuntimeConfig } from '../services/whatsappConfigService.js';
import { ChannelModel } from '../models/Channel.js';
import { isUserBlocked } from '../utils/blockedUser.js';

/**
 * Verificación del webhook (GET)
 */
export const verifyWebhook = (req: Request, res: Response): void => {
  void (async () => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    const cfg = await getWhatsAppRuntimeConfig();
    const globalVerifyToken = process.env.WHATSAPP_VERIFY_TOKEN || 'MiioChat_Verify_2026';
    const oldSecret = 'whatsapp_bot_crm_secret';

    if (mode === 'subscribe' && (token === cfg.verifyToken || token === globalVerifyToken || token === oldSecret)) {
      res.status(200).send(challenge);
    } else {
      res.status(403).send('Forbidden');
    }
  })().catch((error) => {
    logger.error('Error en verificación de webhook', error);
    res.status(500).send('Error');
  });
};

/**
 * Procesamiento de webhooks (POST)
 */
export const handleWebhook = async (req: Request, res: Response): Promise<void> => {
  try {
    res.status(200).json({ status: 'ok' });
    const body = req.body;
    if (body.object !== 'whatsapp_business_account') return;

    if (body.entry && Array.isArray(body.entry)) {
      for (const entry of body.entry) {
        for (const change of entry.changes) {
          if (change.field === 'messages') {
            const phoneNumberId = change.value?.metadata?.phone_number_id;
            if (phoneNumberId) {
              let channel = await ChannelModel.findAnyByExternalId(phoneNumberId, 'whatsapp');
              if (!channel) {
                const pendingChannel = await ChannelModel.findAnyByExternalId('pending_id', 'whatsapp');
                if (pendingChannel) {
                  await ChannelModel.updateExternalId(pendingChannel.id, phoneNumberId);
                  channel = await ChannelModel.findOne(pendingChannel.id);
                }
              }
              if (channel) {
                await processWebhookEntry(entry, channel.company_id, channel.slot_id);
                if (!channel.name || channel.name === 'WhatsApp Business' || channel.name === 'WhatsApp Conectado') {
                  const { getBotProfile } = await import('../controllers/botController.js');
                  const dummyReq = { query: { refresh: 'true' } } as any;
                  const dummyRes = { json: () => {}, status: () => ({ send: () => {} }), set: () => {} } as any;
                  getBotProfile(dummyReq, dummyRes).catch(() => {});
                }
              }
            }
          }
        }
      }
    }
  } catch (error) {
    logger.error('Error al procesar webhook', error);
  }
};

async function processWebhookEntry(entry: any, companyId?: string, slotId: string = 'slot-1'): Promise<void> {
  try {
    if (!entry.changes || !Array.isArray(entry.changes)) return;
    for (const change of entry.changes) {
      const value = change.value;
      if (change.field === 'messages' && value.messages) await processIncomingMessages(value, companyId, slotId);
      if (change.field === 'messages' && value.statuses) await processMessageStatuses(value.statuses, slotId);
    }
  } catch (error) {
    logger.error('Error al procesar entrada de webhook', error);
  }
}

function quotedPreviewTextFromStoredMessage(row: { text?: string | null; interactive?: any }): string {
  const t = String(row.text || '').trim();
  if (t) return t.slice(0, 700);
  const inter = row.interactive;
  if (inter && typeof inter === 'object' && inter.body?.text) return String(inter.body.text).trim().slice(0, 700);
  return '';
}

async function processIncomingMessages(value: any, companyId?: string, slotId: string = 'slot-1'): Promise<void> {
  try {
    if (!value.messages || !Array.isArray(value.messages)) return;
    for (const message of value.messages) {
      const phoneNumber = message.from;
      const whatsappMessageId = message.id;
      const messageType = message.type as any;
      const timestamp = message.timestamp ? new Date(parseInt(message.timestamp) * 1000) : new Date();

      // Bloqueados: no descargar, no guardar, no notificar (scoped a la empresa del canal)
      const existingBlocked = await UserModel.findByPhone(phoneNumber, 'whatsapp', slotId, companyId || null);
      if (isUserBlocked(existingBlocked)) {
        logger.info('Mensaje WhatsApp ignorado (usuario bloqueado)', {
          phone: String(phoneNumber || '').slice(-4),
          mid: whatsappMessageId,
        });
        continue;
      }

      let messageText = '';
      let mediaUrl: string | undefined = undefined;
      let mimeType: string | undefined = undefined;
      let fileSize: number | undefined = undefined;
      let fileHash: string | undefined = undefined;

      if (messageType === 'text') {
        messageText = message.text?.body || '';
      } else if (messageType === 'interactive') {
        const interactive = message.interactive;
        if (interactive.type === 'button_reply') {
          const replyId = String(interactive.button_reply?.id || '').trim();
          const replyTitle = String(interactive.button_reply?.title || '').trim();
          // Preferir id (COBROS_PAY|Met-pagoN) para el flujo de bolsa de cobros
          messageText = replyId || replyTitle;
        } else if (interactive.type === 'list_reply') messageText = interactive.list_reply.title || interactive.list_reply.description || 'Opción de lista';
        else messageText = 'Interacción recibida';
      } else if (['image', 'video', 'audio', 'voice', 'document', 'sticker'].includes(messageType)) {
        const mediaData = message[messageType === 'voice' ? 'audio' : messageType];
        const mediaId = mediaData.id;
        mimeType = mediaData.mime_type;
        messageText = mediaData.caption || (messageType === 'voice' ? 'Mensaje de voz' : messageType === 'sticker' ? '' : `Archivo ${messageType}`);

        try {
          const extension = (mimeType || 'application/octet-stream').split('/')[1] || 'bin';
          const fileName = `${mediaId}.${extension}`;
          const whatsappService = await getWhatsAppService(companyId, slotId);
          const downloadResult = await whatsappService.downloadMedia(mediaId, fileName);
          mediaUrl = downloadResult.mediaUrl;
          fileSize = downloadResult.size;
          fileHash = downloadResult.hash;
        } catch (err) {
          logger.error('Error al descargar multimedia', err);
          messageText += ' (Error al descargar archivo)';
        }
      } else {
        continue;
      }

      const contact = value.contacts?.[0];
      const contactName = contact?.profile?.name || undefined;

      const user = await UserModel.findOrCreate({
        phone: phoneNumber,
        name: contactName,
        channel: 'whatsapp',
        is_bot_enabled: true,
        company_id: companyId,
        slot_id: slotId
      });

      if (isUserBlocked(user)) {
        logger.info('Mensaje WhatsApp ignorado tras findOrCreate (bloqueado)', { userId: user.id });
        continue;
      }

      let interactiveToSave: any = undefined;
      if (messageType === 'interactive' && message.interactive) {
        interactiveToSave = { ...message.interactive };
        if (message.context && typeof message.context === 'object') interactiveToSave.context = message.context;
        const quotedWaId = message.context?.id;
        if (quotedWaId) {
          const parent = await MessageModel.findByWhatsAppMessageId(String(quotedWaId), slotId);
          if (parent) {
            const qText = quotedPreviewTextFromStoredMessage(parent);
            if (qText) {
              interactiveToSave._quotedPreview = {
                text: qText,
                label: parent.sender === 'human' ? 'Tú' : parent.sender === 'bot' ? 'Bot' : contactName || 'Cliente',
              };
            }
          }
        }
      }

      await MessageModel.create({
        user_id: user.id,
        whatsapp_message_id: whatsappMessageId,
        sender: 'user',
        type: messageType === 'voice' ? 'audio' : ['image', 'video', 'audio', 'document', 'sticker'].includes(messageType) ? messageType : 'text',
        text: messageText,
        media_url: mediaUrl || undefined,
        mime_type: mimeType || undefined,
        status: 'delivered',
        timestamp: timestamp,
        interactive: interactiveToSave,
        file_size: fileSize,
        file_hash: fileHash,
        company_id: companyId,
        slot_id: slotId
      });

      await UserModel.updateLastSeen(user.id);

      if (messageType === 'text' || messageType === 'interactive') {
        BotService.processIncomingMessage(user.id, messageText, whatsappMessageId).catch((err) => {
          logger.error('Error al procesar mensaje con bot', err);
        });
      }
    }
  } catch (error) {
    logger.error('Error al procesar mensajes entrantes', error);
  }
}

async function processMessageStatuses(statuses: any[], slotId: string = 'slot-1'): Promise<void> {
  try {
    for (const status of statuses) {
      const whatsappMessageId = status.id;
      const messageStatus = status.status;
      const timestamp = status.timestamp ? new Date(parseInt(status.timestamp) * 1000) : new Date();

      const message = await MessageModel.updateStatus(whatsappMessageId, messageStatus, slotId);
      if (message) {
        const { query } = await import('../config/database.js');
        await query(
          `INSERT INTO message_status (message_id, whatsapp_message_id, status, timestamp) VALUES ($1, $2, $3, $4)`,
          [message.id, whatsappMessageId, messageStatus, timestamp]
        );
      }
    }
  } catch (error) {
    logger.error('Error al procesar estados de mensajes', error);
  }
}
