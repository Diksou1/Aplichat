import { Router } from 'express';
import { disconnectTikTok, getTikTokMeta, getTikTokStatus, saveTikTokAppCredentials, startTikTokOAuth, syncTikTokInboxHandler, } from '../controllers/tiktokOAuthController.js';
const router = Router();
router.get('/meta', getTikTokMeta);
router.get('/status', getTikTokStatus);
router.post('/credentials', saveTikTokAppCredentials);
router.get('/oauth/login', startTikTokOAuth);
router.post('/disconnect', disconnectTikTok);
router.post('/sync-inbox', syncTikTokInboxHandler);
export default router;
//# sourceMappingURL=tiktok.js.map