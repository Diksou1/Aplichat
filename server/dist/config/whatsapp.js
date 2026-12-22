/**
 * Configuración de WhatsApp Business API (Meta Cloud API)
 */
import dotenv from 'dotenv';
dotenv.config();
export const whatsappConfig = {
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
    appSecret: process.env.WHATSAPP_APP_SECRET || '',
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || '',
    apiVersion: process.env.WHATSAPP_API_VERSION || 'v21.0',
    webhookUrl: process.env.WEBHOOK_URL || '',
};
// URL base de la API de Meta
export const META_API_BASE_URL = `https://graph.facebook.com/${whatsappConfig.apiVersion}`;
// Validar que todas las variables estén configuradas
export const validateWhatsAppConfig = () => {
    const required = [
        'phoneNumberId',
        'accessToken',
        'appSecret',
        'verifyToken',
    ];
    const missing = required.filter(key => !whatsappConfig[key]);
    if (missing.length > 0) {
        console.error('❌ Variables de WhatsApp faltantes:', missing);
        return false;
    }
    console.log('✅ Configuración de WhatsApp válida');
    return true;
};
//# sourceMappingURL=whatsapp.js.map