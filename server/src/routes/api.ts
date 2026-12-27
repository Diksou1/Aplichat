/**
 * Rutas API REST para el frontend
 */
import { Router } from 'express';
import { getConversations, getConversationMessages, clearConversationMessages } from '../controllers/conversationsController.js';
import { sendMessage, sendMedia, uploadFile, deleteMessage } from '../controllers/messagesController.js';
import { getGmailMirrorImage, getGmailMirrorAttachment } from '../controllers/gmailMirrorController.js';
import { updateUser, getUser, deleteUser, getBlockedUsers } from '../controllers/usersController.js';
import { getStats } from '../controllers/statsController.js';
import { getEcosystemStatus, acceptEcosystemPayPerUse } from '../controllers/ecosystemController.js';
import { listAccounts, getAccountByPhone, switchAccount } from '../controllers/accountsController.js';
import { getBotProfile } from '../controllers/botController.js';
import { getScheduledEvents, createScheduledEvent, updateScheduledEvent, deleteScheduledEvent, deleteAllScheduledEvents } from '../controllers/scheduledController.js';
import { getLabels, createLabel, updateLabel, deleteLabel, syncUserLabels, getUserLabels } from '../controllers/labelsController.js';
import { upload } from '../utils/multer.js';
import multer from 'multer';
import { getGmailMessageMetadata } from '../controllers/gmailMetadataController.js';
import {
  listGmailTemplates,
  upsertGmailTemplate,
  deleteGmailTemplate,
} from '../controllers/gmailTemplatesController.js';
import { composeGmailMessage } from '../controllers/gmailComposeController.js';
import { logger } from '../utils/logger.js';
import {
  getIntegrationsStatus,
  getGmailConfig,
  saveGmailConfig,
  connectWhatsApp,
  disconnectWhatsApp,
  getWhatsAppConfig,
  saveWhatsAppConfig,
  embeddedSignupWhatsApp,
  registerWhatsAppPhone,
  getTwilioConfig,
  saveTwilioConfig,
  testTwilioConfig,
  getErpConfig,
  saveErpConfig,
  getPaymentMethodStatus,
  setPaymentMethodStatus,
} from '../controllers/integrationsController.js';
import { saveManualConnection as igSaveManual, linkAccessToken as igLink, disconnect as igDisconnect, instagramUserAvatar } from '../controllers/instagramOAuthController.js';
import { saveManualConnection as msSaveManual, linkAccessToken as msLink, disconnect as msDisconnect } from '../controllers/messengerOAuthController.js';
import { connectTelegram, disconnectTelegram, getTelegramStatus, telegramBotAvatar, telegramUserAvatar } from '../controllers/telegramController.js';
import { gmailOAuthLogin, gmailOAuthCallback } from '../controllers/gmailOAuthController.js';
import { syncGmailInboxHandler } from '../controllers/gmailSyncController.js';
import instagramRoutes from './instagram.js';
import messengerRoutes from './messenger.js';
import tiktokRoutes from './tiktok.js';
import { tiktokOAuthCallback } from '../controllers/tiktokOAuthController.js';
import { handleErpSignal } from '../controllers/erpController.js';
import { handleAiAutomationWebhook, getLastAiEvent, testWebhookPath } from '../controllers/aiAutomationController.js';
import { handleYapePayment } from '../controllers/yapePaymentController.js';
import {
  getCatalog,
  syncCatalog,
  createProduct,
  updateProduct,
  deleteProduct,
  getCatalogBrand,
  saveCatalogBrand,
  getCatalogStyle,
  saveCatalogStyle,
  uploadCatalogImage,
  deleteCatalogImage,
  getPublicCatalog,
  getPublicOrderChannelsHandler,
  getCatalogPublishStatus,
  publishCatalog,
  getCatalogPopups,
  saveCatalogPopups,
  getPublicCatalogPopups,
} from '../controllers/catalogController.js';
import { getPublicMesas } from '../controllers/publicMesasController.js';
import { redirectPublicCobrosPay } from '../controllers/publicCobrosPayController.js';
import { listCrmLeads, createCrmLead, updateCrmLead } from '../controllers/crmLeadsController.js';
import { getCrmChatStats } from '../controllers/crmChatStatsController.js';
import {
  listSocialPublishPosts,
  createSocialPublishPost,
  deleteSocialPublishPost,
  retrySocialPublishPost,
  getSocialPublishPostStats,
  getSocialPublishEngagement,
  createSocialCommentReplyRule,
  updateSocialCommentReplyRule,
  deleteSocialCommentReplyRule,
  getSocialAutoReplies,
  createSocialAutoReply,
  reorderSocialAutoReplies,
  setSocialAutoRepliesMaster,
} from '../controllers/socialPublishController.js';

import { authMiddleware } from '../middleware/auth.js';
import { proxyMedia } from '../controllers/proxyController.js';


const router = Router();

// --- RUTAS PÚBLICAS (Webhooks / Callbacks / Avatars) ---
router.get('/public/gmail/oauth/callback', gmailOAuthCallback);
router.get('/gmail/oauth/callback', gmailOAuthCallback);
router.post('/webhooks/bot-crm', handleAiAutomationWebhook);
router.get('/webhooks/last-event', getLastAiEvent);
router.get('/webhooks/test', testWebhookPath);
router.post('/yape-payment', handleYapePayment);
router.post('/yape-event', handleYapePayment);
router.post('/deudas/pix-event', async (req, res) => {
  try {
    const { handlePixDebtEvent } = await import('../services/debtAssistantService.js');
    const result = await handlePixDebtEvent(req.body || {});
    res.status(result?.ok ? 200 : 400).json(result);
  } catch (e: any) {
    res.status(500).json({ ok: false, reason: e?.message || 'error' });
  }
});
router.post('/deudas/reminders/tick', async (req, res) => {
  try {
    const { runDebtReminders } = await import('../services/debtAssistantService.js');
    const companyId = String(req.body?.companyId || req.query?.companyId || '').trim() || undefined;
    const stats = await runDebtReminders(companyId);
    res.status(200).json({ ok: true, ...stats });
  } catch (e: any) {
    res.status(500).json({ ok: false, reason: e?.message || 'error' });
  }
});
router.get('/telegram/bot/avatar', telegramBotAvatar);
router.get('/telegram/user/avatar/:userId', telegramUserAvatar);
router.get('/instagram/user/avatar/:userId', instagramUserAvatar);
router.get('/proxy/media', proxyMedia);
router.get('/gmail/mirror/image/:gmailMessageId/:index', getGmailMirrorImage);
router.get('/gmail/mirror/attachment/:gmailMessageId/:attachmentId', getGmailMirrorAttachment);


import { oauthCallback as msgCallback } from '../controllers/messengerOAuthController.js';
import { oauthCallback as igCallback } from '../controllers/instagramOAuthController.js';

router.get('/messenger/oauth/callback', msgCallback);
router.get('/instagram/oauth/callback', igCallback);
router.get('/tiktok/oauth/callback', tiktokOAuthCallback);
router.get('/public/catalog/:companyId', getPublicCatalog);
router.get('/public/catalog/:companyId/order-channels', getPublicOrderChannelsHandler);
router.get('/public/catalog/:companyId/popups', getPublicCatalogPopups);
router.get('/public/mesas/:companyId', getPublicMesas);
router.get('/public/pay/:companyId/:metPagoId', redirectPublicCobrosPay);

// --- RUTAS PROTEGIDAS ---
router.use(authMiddleware);

router.use('/instagram', instagramRoutes);
router.use('/messenger', messengerRoutes);
router.use('/tiktok', tiktokRoutes);

// --- RUTAS DE DESCONEXIÓN (PRIORIDAD MÁXIMA) ---
router.post('/integrations/instagram/disconnect', (req, res, next) => {
  logger.info('>>> PETICIÓN DE DESCONEXIÓN INSTAGRAM RECIBIDA');
  igDisconnect(req, res);
});
router.post('/integrations/messenger/disconnect', (req, res, next) => {
  logger.info('>>> PETICIÓN DE DESCONEXIÓN MESSENGER RECIBIDA');
  msDisconnect(req, res);
});
router.post('/integrations/tiktok/disconnect', async (req, res) => {
  const { disconnectTikTok } = await import('../controllers/tiktokOAuthController.js');
  return disconnectTikTok(req, res);
});
router.post('/messenger/disconnect', (req, res, next) => {
  logger.info('>>> PETICIÓN DE DESCONEXIÓN MESSENGER (ALT) RECIBIDA');
  msDisconnect(req, res);
});
router.post('/instagram/disconnect', (req, res, next) => {
  logger.info('>>> PETICIÓN DE DESCONEXIÓN INSTAGRAM (ALT) RECIBIDA');
  igDisconnect(req, res);
});

router.get('/conversations', getConversations);
router.get('/conversations/:userId/messages', getConversationMessages);
router.delete('/conversations/:userId/messages', clearConversationMessages);
router.get('/gmail/messages/:messageId/metadata', getGmailMessageMetadata);
router.get('/gmail/oauth/login', gmailOAuthLogin);
router.post('/gmail/sync-inbox', syncGmailInboxHandler);
router.get('/gmail/templates', listGmailTemplates);
router.post('/gmail/templates', upsertGmailTemplate);
router.put('/gmail/templates', upsertGmailTemplate);
router.delete('/gmail/templates/:id', deleteGmailTemplate);
router.post('/gmail/compose', composeGmailMessage);

router.get('/integrations/status', getIntegrationsStatus);
router.get('/ecosystem/status', getEcosystemStatus);
router.post('/ecosystem/pay-per-use/accept', acceptEcosystemPayPerUse);
router.get('/accounts/list', listAccounts);
router.get('/accounts/by-phone/:phoneNumberId', getAccountByPhone);
router.post('/accounts/switch', switchAccount);
router.get('/integrations/gmail/config', getGmailConfig);
router.post('/integrations/gmail/config', saveGmailConfig);
router.post('/integrations/whatsapp/connect', connectWhatsApp);
router.post('/integrations/whatsapp/disconnect', disconnectWhatsApp);
router.get('/integrations/whatsapp/config', getWhatsAppConfig);
router.post('/integrations/whatsapp/config', saveWhatsAppConfig);
router.post('/integrations/whatsapp/embedded-signup', embeddedSignupWhatsApp);
router.post('/integrations/whatsapp/register-phone', registerWhatsAppPhone);
router.get('/integrations/telegram/status', getTelegramStatus);
router.post('/integrations/telegram/connect', connectTelegram);
router.post('/integrations/telegram/disconnect', disconnectTelegram);
// Eliminados de aquí para evitar duplicidad y priorizar los de arriba

router.post('/integrations/meta/link', async (req: any, res) => {
  try {
    const { type, accessToken } = req.body as { type: string; accessToken: string };
    const companyId = req.user?.company_id;
    const slotId = req.slotId || 'slot-1';

    if (!accessToken || !type) return void res.status(400).json({ error: 'type y accessToken son requeridos' });
    if (type === 'instagram') {
      await igLink(accessToken, companyId, slotId);
      res.json({ success: true });
    } else if (type === 'messenger') {
      await msLink(accessToken, companyId, slotId);
      res.json({ success: true });
    } else res.status(400).json({ error: `Tipo no soportado: ${type}` });
  } catch (e: any) {
    const status = Number(e?.statusCode) >= 400 && Number(e?.statusCode) < 600 ? Number(e.statusCode) : 500;
    res.status(status).json({ error: e?.message || 'Error al guardar' });
  }
});

router.get('/integrations/twilio/config', getTwilioConfig);
router.post('/integrations/twilio/config', saveTwilioConfig);
router.post('/integrations/twilio/test', testTwilioConfig);
router.get('/integrations/erp/config', getErpConfig);
router.post('/integrations/erp/config', saveErpConfig);
router.get('/integrations/payment-method', getPaymentMethodStatus);
router.post('/integrations/payment-method', setPaymentMethodStatus);

// --- CATÁLOGO ---
router.get('/catalog/brand', getCatalogBrand);
router.put('/catalog/brand', saveCatalogBrand);
router.get('/catalog/style', getCatalogStyle);
router.put('/catalog/style', saveCatalogStyle);
const catalogImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 40 * 1024 * 1024 },
});
router.post('/catalog/upload-image', catalogImageUpload.single('file'), uploadCatalogImage);
router.post('/catalog/delete-image', deleteCatalogImage);
router.get('/catalog/publish-status', getCatalogPublishStatus);
router.post('/catalog/publish', publishCatalog);
router.get('/catalog/popups', getCatalogPopups);
router.put('/catalog/popups', saveCatalogPopups);
router.get('/catalog', getCatalog);
router.post('/catalog', createProduct);
router.put('/catalog/:id', updateProduct);
router.delete('/catalog/:id', deleteProduct);
router.post('/catalog/sync', syncCatalog);

// --- CRM LEADS (Apli Gestión) ---
router.get('/crm/leads', listCrmLeads);
router.post('/crm/leads', createCrmLead);
router.put('/crm/leads/:leadId', updateCrmLead);
router.get('/crm/chat-stats', getCrmChatStats);

// --- Publicaciones en redes (Instagram / Facebook / TikTok) ---
router.get('/social-publish/posts', listSocialPublishPosts);
router.get('/social-publish/posts/:id/stats', getSocialPublishPostStats);
router.get('/social-publish/posts/:id/engagement', getSocialPublishEngagement);
router.get('/social-publish/auto-replies', getSocialAutoReplies);
router.post('/social-publish/auto-replies', createSocialAutoReply);
router.put('/social-publish/auto-replies/reorder', reorderSocialAutoReplies);
router.put('/social-publish/auto-replies/master', setSocialAutoRepliesMaster);
router.post('/social-publish/posts/:id/comment-rules', createSocialCommentReplyRule);
router.put('/social-publish/comment-rules/:ruleId', updateSocialCommentReplyRule);
router.delete('/social-publish/comment-rules/:ruleId', deleteSocialCommentReplyRule);
router.post('/social-publish/posts', createSocialPublishPost);
router.post('/social-publish/posts/:id/retry', retrySocialPublishPost);
router.delete('/social-publish/posts/:id', deleteSocialPublishPost);

router.post('/messages/send', sendMessage);
router.post('/messages/:messageId/delete', deleteMessage);
router.post('/messages/send-media', upload.single('file'), sendMedia);
router.post('/upload', upload.single('file'), uploadFile);
router.get('/messages/:messageId/media', async (req: any, res) => {
  try {
    const { MessageModel } = await import('../models/Message.js');
    const { getSignedUrl } = await import('../services/storageService.js');
    const msg = await MessageModel.findById(req.params.messageId);
    if (!msg) return res.status(404).json({ error: 'Mensaje no encontrado' });
    if (!msg.media_url) return res.status(400).json({ error: 'Mensaje sin multimedia' });
    res.json({ url: await getSignedUrl(msg.media_url) });
  } catch (error) { res.status(500).json({ error: 'Error al generar URL' }); }
});

router.get('/users/blocked/list', getBlockedUsers);
router.get('/users/:userId', getUser);
router.put('/users/:userId', updateUser);
router.delete('/users/:userId', deleteUser);
router.get('/stats', getStats);
router.get('/bot/profile', getBotProfile);
router.get('/bot/flow-pause', async (req, res) => {
  const { getBotFlowPause } = await import('../controllers/botFlowPauseController.js');
  return getBotFlowPause(req, res);
});
router.post('/bot/flow-pause', async (req, res) => {
  const { setBotFlowPause } = await import('../controllers/botFlowPauseController.js');
  return setBotFlowPause(req, res);
});
router.post('/erp/signal', handleErpSignal);

router.get('/scheduled-events', getScheduledEvents);
router.post('/scheduled-events', createScheduledEvent);
router.put('/scheduled-events/:id', updateScheduledEvent);
router.delete('/scheduled-events/:id', deleteScheduledEvent);
router.delete('/scheduled-events', deleteAllScheduledEvents);

router.get('/labels', getLabels);
router.post('/labels', createLabel);
router.put('/labels/:id', updateLabel);
router.delete('/labels/:id', deleteLabel);
router.get('/users/:userId/labels', getUserLabels);
router.post('/users/:userId/labels/sync', syncUserLabels);

export default router;
