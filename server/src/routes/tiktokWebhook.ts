import { Router } from 'express';
import { verifyTikTokWebhook, handleTikTokWebhook } from '../controllers/tiktokWebhookController.js';

const router = Router();
router.get('/', verifyTikTokWebhook);
router.post('/', handleTikTokWebhook);

export default router;
