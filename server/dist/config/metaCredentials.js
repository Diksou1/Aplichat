/**
 * META_APP_ID / META_APP_SECRET: prioridad = BD (settings) > server/.env
 */
import { SettingsModel } from '../models/Settings.js';
import { logger } from '../utils/logger.js';
const KEYS = {
    appId: 'meta_app_id',
    appSecret: 'meta_app_secret',
};
let cachedAppId = '';
let cachedAppSecret = '';
export async function loadMetaCredentialsFromDb() {
    try {
        cachedAppId = (await SettingsModel.get(KEYS.appId))?.trim() || '';
        cachedAppSecret = (await SettingsModel.get(KEYS.appSecret))?.trim() || '';
        logger.info('Credenciales Meta (CRM):', {
            fromDb: Boolean(cachedAppId && cachedAppSecret),
        });
    }
    catch (e) {
        logger.error('loadMetaCredentialsFromDb', e);
        cachedAppId = '';
        cachedAppSecret = '';
    }
}
export function getMetaAppId() {
    return cachedAppId || process.env.META_APP_ID || process.env.INSTAGRAM_APP_ID || '';
}
export function getMetaAppSecret() {
    return cachedAppSecret || process.env.META_APP_SECRET || process.env.INSTAGRAM_APP_SECRET || '';
}
/** Guarda credenciales desde el CRM y recarga en memoria. Secret vacío = mantener el actual si ya existe. */
export async function saveMetaCredentialsToDb(appId, appSecret) {
    const id = appId.trim();
    if (!id) {
        throw new Error('App ID es obligatorio');
    }
    let sec = appSecret.trim();
    if (!sec) {
        const existing = getMetaAppSecret();
        if (!existing) {
            throw new Error('App Secret es obligatorio');
        }
        sec = existing;
    }
    await SettingsModel.set(KEYS.appId, id, 'Meta App ID (Instagram / OAuth)');
    await SettingsModel.set(KEYS.appSecret, sec, 'Meta App Secret (Instagram / OAuth)');
    await loadMetaCredentialsFromDb();
}
//# sourceMappingURL=metaCredentials.js.map