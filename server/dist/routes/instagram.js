import { Router } from 'express';
import { startOAuth, oauthCallback, getMeta, getStatus, disconnect, debugConnection, saveMetaCredentials, saveManualConnection, completeOAuthFromCode, syncInstagramInboxHandler, ensureInstagramWebhooksHandler, } from '../controllers/instagramOAuthController.js';
const router = Router();
router.get('/meta', getMeta);
router.post('/credentials', saveMetaCredentials);
router.post('/connection/manual', saveManualConnection);
router.get('/oauth/login', startOAuth);
router.post('/oauth/complete', completeOAuthFromCode);
router.get('/oauth/callback', oauthCallback);
router.get('/status', getStatus);
router.post('/disconnect', disconnect);
router.get('/debug', debugConnection);
router.post('/sync-inbox', syncInstagramInboxHandler);
router.post('/ensure-webhooks', ensureInstagramWebhooksHandler);
export default router;
//# sourceMappingURL=instagram.js.map