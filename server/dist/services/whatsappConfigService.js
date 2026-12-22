import { SettingsModel } from '../models/Settings.js';
function envStr(key) {
    const v = process.env[key];
    return typeof v === 'string' ? v.trim() : '';
}
/**
 * Config dinámica: primero BD (Settings), fallback a ENV.
 * Permite registrar credenciales desde el CRM sin tocar `.env`.
 */
export async function getWhatsAppRuntimeConfig(companyId, slotId = 'slot-1') {
    const disabled = ((await SettingsModel.get('whatsapp_disabled', companyId, slotId)) ?? 'true') === 'true';
    const [dbPhone, dbToken, dbSecret, dbVerify, dbVersion] = await Promise.all([
        SettingsModel.get('whatsapp_phone_number_id', companyId, slotId),
        SettingsModel.get('whatsapp_access_token', companyId, slotId),
        SettingsModel.get('whatsapp_app_secret', companyId, slotId),
        SettingsModel.get('whatsapp_verify_token', companyId, slotId),
        SettingsModel.get('whatsapp_api_version', companyId, slotId),
    ]);
    const phoneNumberId = String(dbPhone || envStr('WHATSAPP_PHONE_NUMBER_ID'));
    const accessToken = String(dbToken || envStr('WHATSAPP_ACCESS_TOKEN'));
    const appSecret = String(dbSecret || envStr('WHATSAPP_APP_SECRET'));
    const verifyToken = String(dbVerify || envStr('WHATSAPP_VERIFY_TOKEN'));
    const apiVersion = String(dbVersion || envStr('WHATSAPP_API_VERSION') || 'v21.0');
    return {
        phoneNumberId,
        accessToken,
        appSecret,
        verifyToken,
        apiVersion,
        disabled,
    };
}
export async function validateWhatsAppRuntimeConfig(companyId, slotId = 'slot-1') {
    const cfg = await getWhatsAppRuntimeConfig(companyId, slotId);
    const missing = [];
    if (!cfg.phoneNumberId)
        missing.push('phoneNumberId');
    if (!cfg.accessToken)
        missing.push('accessToken');
    if (!cfg.appSecret)
        missing.push('appSecret');
    if (!cfg.verifyToken)
        missing.push('verifyToken');
    return { ok: missing.length === 0, missing };
}
