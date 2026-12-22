import { SettingsModel } from '../models/Settings.js';
import { ChannelModel } from '../models/Channel.js';

export type WhatsAppRuntimeConfig = {
  phoneNumberId: string;
  accessToken: string;
  appSecret: string;
  verifyToken: string;
  apiVersion: string;
  disabled: boolean;
};

function envStr(key: string): string {
  const v = process.env[key];
  return typeof v === 'string' ? v.trim() : '';
}

/**
 * Config dinámica por empresa: canal propio (`channels`) → Settings → ENV.
 *
 * El CRM guarda las credenciales del número en `channels` (external_id + access_token),
 * así que ese canal tiene prioridad. El ENV global solo se usa como respaldo cuando no
 * hay empresa en contexto (webhooks legacy); si no, una empresa sin canal terminaría
 * viendo el WhatsApp de otra.
 */
export async function getWhatsAppRuntimeConfig(companyId?: string, slotId: string = 'slot-1'): Promise<WhatsAppRuntimeConfig> {
  const [dbDisabled, dbPhone, dbToken, dbSecret, dbVerify, dbVersion] = await Promise.all([
    SettingsModel.get('whatsapp_disabled', companyId, slotId),
    SettingsModel.get('whatsapp_phone_number_id', companyId, slotId),
    SettingsModel.get('whatsapp_access_token', companyId, slotId),
    SettingsModel.get('whatsapp_app_secret', companyId, slotId),
    SettingsModel.get('whatsapp_verify_token', companyId, slotId),
    SettingsModel.get('whatsapp_api_version', companyId, slotId),
  ]);

  let chPhone = '';
  let chToken = '';
  let chSecret = '';
  let chVerify = '';
  let chVersion = '';
  if (companyId) {
    const channel = await ChannelModel.findOneByType(companyId, 'whatsapp', slotId).catch(() => null);
    const isActive =
      !!channel &&
      channel.status === 'active' &&
      !!channel.external_id &&
      channel.external_id !== 'pending_id';
    if (isActive) {
      chPhone = String(channel!.external_id || '');
      chToken = String(channel!.access_token || '');
      const cs = (channel!.settings || {}) as any;
      chSecret = String(cs.appSecret || '');
      chVerify = String(cs.verifyToken || '');
      chVersion = String(cs.apiVersion || '');
    }
  }

  const disabled = (dbDisabled ?? 'true') === 'true';

  // Credenciales de envío: nunca se heredan de otra empresa.
  const envOnlyWithoutCompany = (key: string) => (companyId ? '' : envStr(key));
  const phoneNumberId = String(dbPhone || chPhone || envOnlyWithoutCompany('WHATSAPP_PHONE_NUMBER_ID'));
  const accessToken = String(dbToken || chToken || envOnlyWithoutCompany('WHATSAPP_ACCESS_TOKEN'));

  // Secretos a nivel de app (firma de webhooks): pueden venir del ENV global.
  const appSecret = String(dbSecret || chSecret || envStr('WHATSAPP_APP_SECRET'));
  const verifyToken = String(dbVerify || chVerify || envStr('WHATSAPP_VERIFY_TOKEN'));
  const apiVersion = String(dbVersion || chVersion || envStr('WHATSAPP_API_VERSION') || 'v21.0');

  return {
    phoneNumberId,
    accessToken,
    appSecret,
    verifyToken,
    apiVersion,
    disabled,
  };
}

export async function validateWhatsAppRuntimeConfig(companyId?: string, slotId: string = 'slot-1'): Promise<{
  ok: boolean;
  missing: Array<keyof Pick<WhatsAppRuntimeConfig, 'phoneNumberId' | 'accessToken' | 'appSecret' | 'verifyToken'>>;
}> {
  const cfg = await getWhatsAppRuntimeConfig(companyId, slotId);
  const missing: Array<
    keyof Pick<WhatsAppRuntimeConfig, 'phoneNumberId' | 'accessToken' | 'appSecret' | 'verifyToken'>
  > = [];
  if (!cfg.phoneNumberId) missing.push('phoneNumberId');
  if (!cfg.accessToken) missing.push('accessToken');
  if (!cfg.appSecret) missing.push('appSecret');
  if (!cfg.verifyToken) missing.push('verifyToken');
  return { ok: missing.length === 0, missing };
}

