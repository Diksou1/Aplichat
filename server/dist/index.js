/**
 * Punto de entrada del servidor
 * WhatsApp CRM Backend
 */
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { SERVER_ROOT } from './serverRoot.js';
dotenv.config({ path: path.join(SERVER_ROOT, '.env') });
import express from 'express';
import cors from 'cors';
import { testConnection } from './config/database.js';
import { validateWhatsAppRuntimeConfig } from './services/whatsappConfigService.js';
import { logger } from './utils/logger.js';
import webhookRoutes from './routes/webhook.js';
import instagramWebhookRoutes from './routes/instagramWebhook.js';
import { ensureMetaMessagingWebhooks, syncAllInstagramInboxes, refreshAllMessengerTokensIfDue, refreshAllInstagramTokensIfDue } from './services/instagramMessagingService.js';
import { processAllSocialCommentAutoReplies } from './services/socialCommentReplyService.js';
import telegramWebhookRoutes from './routes/telegramWebhook.js';
import twilioWebhookRoutes from './routes/twilioWebhook.js';
import tiktokWebhookRoutes from './routes/tiktokWebhook.js';
import apiRoutes from './routes/api.js';
import trackRoutes from './routes/track.js';
import saasRoutes from './routes/saas.js';
import { checkAndSendScheduledEvents } from './services/schedulerService.js';
import { processDueSocialPublishPosts } from './services/socialPublishService.js';
const apiPublicUrl = String(process.env.API_PUBLIC_URL || '').trim().replace(/\/$/, '');
const webhookUrl = String(process.env.WEBHOOK_URL || '').trim();
let metaAttachmentsOrigin = '';
try {
    if (apiPublicUrl)
        metaAttachmentsOrigin = apiPublicUrl;
    else if (webhookUrl)
        metaAttachmentsOrigin = new URL(webhookUrl).origin;
}
catch {
    metaAttachmentsOrigin = '';
}
logger.info('Adjuntos Instagram/Messenger: URL base para que Meta baje /uploads', {
    API_PUBLIC_URL: apiPublicUrl || '(vacío — Meta usará WEBHOOK_URL o fallará con localhost)',
    derivado: metaAttachmentsOrigin || '(no se pudo derivar; revisa .env)',
});
const app = express();
const PORT = Number(process.env.PORT || 8080);
// [DEBUG_REQUEST middleware eliminado — generaba logs masivos y costo extra en Cloud Logging]
// Logging de requests (MOVIDO AL INICIO PARA DEBUG)
app.use((req, res, next) => {
    logger.info(`📨 ${req.method} ${req.path}`, {
        origin: req.get('origin'),
        userAgent: req.get('user-agent'),
    });
    next();
});
// --- CORS ---
const rawCorsOrigins = String(process.env.CORS_ORIGIN || '').trim();
const allowedOrigins = rawCorsOrigins
    ? rawCorsOrigins.split(/[\s,]+/).map(o => o.trim()).filter(Boolean)
    : [];
app.use(cors({
    origin: (origin, callback) => {
        // 1. Permitir peticiones sin Origin (webhooks, etc)
        if (!origin)
            return callback(null, true);
        // 2. Limpiar lista de orígenes permitidos
        const origins = allowedOrigins.length > 0
            ? allowedOrigins
            : [
                'https://apli-app.com',
                'https://www.apli-app.com',
                'https://apli-gestion.web.app',
                'https://nudo-crm.web.app',
                'https://waami-api.web.app',
                'https://iconos-sistema-erp.web.app',
            ];
        // 3. Verificar coincidencia (Lógica expandida para debug)
        const isAllowed = origins.includes(origin) ||
            origin === 'https://apli-app.com' ||
            origin === 'https://www.apli-app.com' ||
            origin.endsWith('.apli-app.com') ||
            origin.includes('apli-gestion.web.app') ||
            origin.includes('nudo-crm.web.app') ||
            origin.includes('iconos-sistema-erp.web.app') ||
            origin.includes('waami-api.web.app') ||
            origin.includes('apli-catalogo.web.app') ||
            origin.includes('apli-menu.web.app') ||
            origin.includes('apli-chats.web.app') ||
            /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
        if (isAllowed) {
            return callback(null, true);
        }
        // 4. Log de rechazo para debug
        logger.warn('⚠️ CORS BLOQUEADO', {
            origin,
            allowedList: origins,
            envVar: process.env.CORS_ORIGIN
        });
        return callback(new Error(`CORS: Origin ${origin} not allowed`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-slot-id', 'x-company-id', 'Accept'],
}));
// Preflight OPTIONS con la misma política CORS (no usar cors() vacío)
const corsMw = cors({
    origin: (origin, callback) => {
        if (!origin)
            return callback(null, true);
        if (origin === 'https://apli-app.com' ||
            origin === 'https://www.apli-app.com' ||
            origin.endsWith('.apli-app.com') ||
            origin.includes('apli-gestion.web.app') ||
            origin.includes('nudo-crm.web.app') ||
            origin.includes('iconos-sistema-erp.web.app') ||
            origin.includes('waami-api.web.app') ||
            origin.includes('apli-catalogo.web.app') ||
            origin.includes('apli-menu.web.app') ||
            origin.includes('apli-chats.web.app') ||
            origin.includes('cubic-9dfb1.web.app') ||
            (allowedOrigins.length > 0 && allowedOrigins.includes(origin)) ||
            /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
            return callback(null, true);
        }
        return callback(new Error(`CORS: Origin ${origin} not allowed`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-slot-id', 'x-company-id', 'Accept'],
});
app.options('*', corsMw);
app.use(express.json({
    limit: '10mb',
    verify: (req, res, buf) => {
        req.rawBody = buf;
    }
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
// Archivos estáticos
const isCloudRun = !!process.env.K_SERVICE || process.env.NODE_ENV === 'production';
const uploadsPath = isCloudRun
    ? '/tmp/uploads'
    : path.join(SERVER_ROOT, 'public', 'uploads');
if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
}
app.use('/uploads', express.static(uploadsPath));
// Middleware para extraer slotId de la URL del webhook si existe
const webhookSlotMiddleware = (req, res, next) => {
    const { slotId } = req.params;
    if (slotId)
        req.slotId = slotId;
    next();
};
const webhookTelegramTenantMiddleware = (req, res, next) => {
    const a = String(req.params.a || '').trim();
    const b = String(req.params.b || '').trim();
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (a && uuidRe.test(a)) {
        req.companyId = a;
        req.slotId = b || 'slot-1';
    }
    else if (a) {
        req.slotId = a;
    }
    next();
};
// Rutas
app.use('/api/webhook/whatsapp/:slotId?', webhookSlotMiddleware, webhookRoutes);
app.use('/api/webhook/instagram/:slotId?', webhookSlotMiddleware, instagramWebhookRoutes);
app.use('/api/webhook/telegram/:a?/:b?', webhookTelegramTenantMiddleware, telegramWebhookRoutes);
app.use('/api/webhook/twilio/:slotId?', webhookSlotMiddleware, twilioWebhookRoutes);
app.use('/api/webhook/tiktok/:slotId?', webhookSlotMiddleware, tiktokWebhookRoutes);
app.use('/track', trackRoutes); // 🔗 Link tracking de Instagram
// 🏢 SaaS Routes (DEBEN IR ANTES DE /api PARA EVITAR EL AUTH MIDDLEWARE)
app.use('/api/saas', saasRoutes);
/**
 * Cron / wake: mantiene el scan de comentarios IG/FB sin abrir la web.
 * Protegido por CRON_SECRET (header x-cron-secret o Bearer).
 */
async function runSocialCommentCron(req, res) {
    const expected = String(process.env.CRON_SECRET || process.env.WHATSAPP_VERIFY_TOKEN || '').trim();
    const got = String(req.get('x-cron-secret') ||
        String(req.get('authorization') || '').replace(/^Bearer\s+/i, '') ||
        req.query.secret ||
        '').trim();
    if (!expected || got !== expected) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
    }
    try {
        await processAllSocialCommentAutoReplies();
        res.json({ success: true, ranAt: new Date().toISOString() });
    }
    catch (e) {
        logger.error('cron social-comment-replies', e);
        res.status(500).json({ success: false, error: e?.message || 'cron failed' });
    }
}
app.get('/api/cron/social-comment-replies', runSocialCommentCron);
app.post('/api/cron/social-comment-replies', runSocialCommentCron);
// Rutas protegidas generales
app.use('/api', apiRoutes);
// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});
// Ruta raíz
app.get('/', (req, res) => {
    res.json({
        name: 'Iconos API',
        version: '1.0.0',
        endpoints: {
            webhook: '/api/webhook/whatsapp',
            api: '/api',
            health: '/health',
        },
    });
});
// Manejo de errores
app.use((err, req, res, next) => {
    logger.error('Error no manejado', {
        error: err.message,
        stack: err.stack,
        path: req.path,
    });
    res.status(err.status || 500).json({
        error: process.env.NODE_ENV === 'production'
            ? 'Internal server error'
            : err.message,
    });
});
// Inicializar servidor
async function startServer() {
    try {
        // Diagnóstico de entorno
        const hasDbUrl = !!process.env.DATABASE_URL;
        if (!hasDbUrl) {
            logger.error('❌ CRÍTICO: La variable DATABASE_URL no está definida. Cloud Run FALLARÁ.');
        }
        else {
            if (process.env.DATABASE_URL?.includes('localhost') || process.env.DATABASE_URL?.includes('127.0.0.1')) {
                logger.error('⚠️ ALERTA: DATABASE_URL apunta a LOCALHOST. Esto NO funcionará en Cloud Run.');
            }
            const maskedUrl = process.env.DATABASE_URL?.replace(/:([^@]+)@/, ':****@');
            logger.info('🔍 Diagnóstico: DATABASE_URL detectada', { url: maskedUrl });
        }
        // Verificar conexión a base de datos
        const dbConnected = await testConnection();
        if (!dbConnected) {
            logger.error('❌ No se pudo conectar a la base de datos al inicio. Verifica DATABASE_URL.');
            // NO hacemos process.exit(1) para permitir que el contenedor arranque y responda health checks
        }
        else {
            logger.info('✅ Conexión a base de datos establecida');
        }
        // Verificar configuración de WhatsApp
        const whatsappValid = await validateWhatsAppRuntimeConfig();
        if (!whatsappValid.ok) {
            logger.warn('Configuración de WhatsApp incompleta. Algunas funciones no estarán disponibles.');
        }
        // En Cloud Run, el host DEBE ser 0.0.0.0
        const HOST = '0.0.0.0';
        // Iniciar servidor (capturar errores como EADDRINUSE para que no quede unhandled)
        const server = app.listen(PORT, HOST, () => {
            logger.info(`🚀 Servidor iniciado en http://${HOST}:${PORT}`);
            logger.info(`📡 Webhook: http://localhost:${PORT}/api/webhook/whatsapp`);
            logger.info(`✈️ Telegram Webhook: http://localhost:${PORT}/api/webhook/telegram`);
            logger.info(`💬 Twilio Webhook: http://localhost:${PORT}/api/webhook/twilio`);
            logger.info(`🔌 API REST: http://localhost:${PORT}/api`);
            logger.info(`💚 Health: http://localhost:${PORT}/health`);
            // Scheduler: 2 min en idle (antes 60s). Eventos programados toleran ±2 min.
            const schedulerIntervalMs = Number(process.env.SCHEDULER_INTERVAL_MS || 120000);
            const effectiveIntervalMs = Number.isFinite(schedulerIntervalMs) && schedulerIntervalMs > 0 ? schedulerIntervalMs : 60000;
            setInterval(() => {
                // Sin logger.info por tick — evita spam de Cloud Logging
                void checkAndSendScheduledEvents().catch((e) => {
                    logger.error('Scheduler interval error', e);
                });
                void processDueSocialPublishPosts().catch((e) => {
                    logger.error('Social publish scheduler error', e);
                });
            }, effectiveIntervalMs);
            logger.info('⏰ Scheduler de tareas programadas iniciado', { intervalMs: effectiveIntervalMs });
            void ensureMetaMessagingWebhooks().catch((e) => {
                logger.warn('No se pudieron registrar webhooks Meta al inicio', e);
            });
            const igSyncIntervalMs = Number(process.env.IG_SYNC_INTERVAL_MS || 120000);
            const effectiveIgSyncMs = Number.isFinite(igSyncIntervalMs) && igSyncIntervalMs > 0 ? igSyncIntervalMs : 30000;
            setInterval(() => {
                void syncAllInstagramInboxes().catch((e) => {
                    logger.error('Instagram background sync error', e);
                });
            }, effectiveIgSyncMs);
            logger.info('📬 Sync Instagram en background iniciado', { intervalMs: effectiveIgSyncMs });
            const commentReplyIntervalMs = Number(process.env.SOCIAL_COMMENT_REPLY_INTERVAL_MS || 45000);
            const effectiveCommentReplyMs = Number.isFinite(commentReplyIntervalMs) && commentReplyIntervalMs > 0
                ? commentReplyIntervalMs
                : 45000;
            setInterval(() => {
                void processAllSocialCommentAutoReplies().catch((e) => {
                    logger.error('Social comment auto-reply background error', e);
                });
            }, effectiveCommentReplyMs);
            // Primera pasada al arrancar (no esperar el primer intervalo).
            void processAllSocialCommentAutoReplies().catch((e) => {
                logger.error('Social comment auto-reply startup error', e);
            });
            logger.info('💬 Respuestas automáticas a comentarios en background', {
                intervalMs: effectiveCommentReplyMs,
            });
            const metaTokenRefreshMs = Number(process.env.META_TOKEN_REFRESH_INTERVAL_MS || 1800000);
            const effectiveMetaTokenRefreshMs = Number.isFinite(metaTokenRefreshMs) && metaTokenRefreshMs > 0 ? metaTokenRefreshMs : 1800000;
            setInterval(() => {
                void refreshAllMessengerTokensIfDue().catch((e) => {
                    logger.error('Messenger token refresh background error', e);
                });
                void refreshAllInstagramTokensIfDue().catch((e) => {
                    logger.error('Instagram token refresh background error', e);
                });
            }, effectiveMetaTokenRefreshMs);
            void refreshAllMessengerTokensIfDue().catch((e) => {
                logger.warn('Messenger token refresh inicial', e);
            });
            logger.info('🔑 Renovación automática de tokens Meta', { intervalMs: effectiveMetaTokenRefreshMs });
            // Asistente de Deudas: recordatorios 3 días antes + mora si PIX no notificó pago
            const debtReminderMs = Number(process.env.DEBT_REMINDER_INTERVAL_MS || 3600000);
            const effectiveDebtReminderMs = Number.isFinite(debtReminderMs) && debtReminderMs > 0 ? debtReminderMs : 3600000;
            setInterval(() => {
                void import('./services/debtAssistantService.js')
                    .then((m) => m.runDebtReminders())
                    .catch((e) => logger.error('Debt reminder scheduler error', e));
            }, effectiveDebtReminderMs);
            logger.info('📒 Asistente de Deudas: recordatorios en background', {
                intervalMs: effectiveDebtReminderMs,
            });
        });
        server.on('error', (err) => {
            if (err?.code === 'EADDRINUSE') {
                logger.error(`Puerto ${PORT} ya está en uso. Evita ejecutar múltiples instancias del backend.`, {
                    code: err.code,
                    port: PORT,
                });
                process.exit(1);
            }
            throw err;
        });
    }
    catch (error) {
        logger.error('Error al iniciar servidor', error);
        process.exit(1);
    }
}
// Manejar cierre graceful
process.on('SIGTERM', () => {
    logger.info('SIGTERM recibido, cerrando servidor...');
    process.exit(0);
});
process.on('SIGINT', () => {
    logger.info('SIGINT recibido, cerrando servidor...');
    process.exit(0);
});
// Iniciar
startServer();
//# sourceMappingURL=index.js.map