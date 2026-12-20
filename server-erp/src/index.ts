import dotenv from 'dotenv';
import express from 'express';
import { handleBotCrmWebhook } from './services/pixBotService.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 8080);

app.use(express.json({ limit: '2mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'iconos-erp-backend' });
});

app.post('/api/webhooks/bot-crm', async (req, res) => {
  try {
    const body = req.body || {};

    // Solo mensajes entrantes del cliente (evita bucle CRM ↔ ERP)
    if (body.event && body.event !== 'message_created') {
      return res.json({ status: 'ignored', pipeline: 'not_message_created' });
    }
    if (body.action === 'signal' || body.response) {
      return res.json({ status: 'ignored', pipeline: 'crm_callback' });
    }

    const data = body.data || {};
    if (data.sender && data.sender !== 'user') {
      return res.json({ status: 'ignored', pipeline: 'not_user_sender' });
    }

    const result = await handleBotCrmWebhook(body);
    res.json(result);
  } catch (err: any) {
    console.error('[ERP_WEBHOOK_ERROR]', err?.message || err);
    res.status(500).json({ error: 'Error interno' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`iconos-erp-backend listening on ${PORT}`);
});
