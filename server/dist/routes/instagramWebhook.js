import { Router } from 'express';
import { verifyInstagramWebhook, handleInstagramWebhook, } from '../controllers/instagramWebhookController.js';
const router = Router();
router.get('/', verifyInstagramWebhook);
router.post('/', handleInstagramWebhook);
export default router;
//# sourceMappingURL=instagramWebhook.js.map