/**
 * Mesas en vivo — lectura pública desde Firestore (estado_mesas).
 * Misma lógica que PIX: solo la tienda vinculada al CRM (IDST / iconos_company_id).
 */
import axios from 'axios';
import { query } from '../config/database.js';
import { SettingsModel } from '../models/Settings.js';
import { getSignedUrl } from './storageService.js';
import { logger } from '../utils/logger.js';
const DEFAULT_API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyAlQCzvqYRwaRcuJu1LelE2fAfak6dNjDA';
const DEFAULT_PROJECT = process.env.FIREBASE_PROJECT_ID || 'cubic-9dfb1';
function mapFirestoreValue(val) {
    if (!val || typeof val !== 'object')
        return val;
    if ('stringValue' in val)
        return val.stringValue;
    if ('integerValue' in val)
        return parseInt(val.integerValue, 10);
    if ('doubleValue' in val)
        return parseFloat(val.doubleValue);
    if ('booleanValue' in val)
        return val.booleanValue;
    if ('mapValue' in val) {
        const out = {};
        const fields = val.mapValue?.fields || {};
        for (const [k, v] of Object.entries(fields))
            out[k] = mapFirestoreValue(v);
        return out;
    }
    if ('arrayValue' in val) {
        return (val.arrayValue?.values || []).map((v) => mapFirestoreValue(v));
    }
    return null;
}
async function resolveMediaUrl(stored) {
    if (!stored)
        return '';
    if (stored.startsWith('http') || stored.startsWith('data:'))
        return stored;
    try {
        return await getSignedUrl(stored);
    }
    catch {
        return stored;
    }
}
async function getFirebaseConfig(crmCompanyId, slotId) {
    const [apiKeyRaw, projectIdRaw] = await Promise.all([
        SettingsModel.get('firebase_api_key', crmCompanyId, slotId),
        SettingsModel.get('erp_project_id', crmCompanyId, slotId),
    ]);
    return {
        apiKey: apiKeyRaw || DEFAULT_API_KEY,
        projectId: projectIdRaw || DEFAULT_PROJECT,
    };
}
async function getFirebaseConfigCandidates(crmCompanyId, slotId) {
    const primary = await getFirebaseConfig(crmCompanyId, slotId);
    const candidates = [primary];
    if (primary.apiKey !== DEFAULT_API_KEY || primary.projectId !== DEFAULT_PROJECT) {
        candidates.push({ apiKey: DEFAULT_API_KEY, projectId: DEFAULT_PROJECT });
    }
    return candidates;
}
/** Misma lógica que erpIdResolver: IDST / iconos_company_id del CRM. */
async function resolveErpStoreId(crmCompanyId, slotId) {
    const fromSettings = await SettingsModel.get('erp_company_id', crmCompanyId, slotId);
    if (fromSettings?.trim())
        return fromSettings.trim();
    try {
        const companyRes = await query('SELECT iconos_company_id FROM companies WHERE id = $1', [crmCompanyId]);
        const iconosId = companyRes.rows[0]?.iconos_company_id;
        if (iconosId?.trim())
            return iconosId.trim();
    }
    catch {
        // ignore
    }
    return crmCompanyId;
}
/** Si el ID es IDST (tienda), devuelve empresa padre + tiendaId. */
async function resolveStoreContext(storeOrCompanyId, crmCompanyId, slotId) {
    const key = String(storeOrCompanyId || '').trim();
    if (!key)
        return { companyId: null, tiendaId: null, tiendaNombre: '' };
    for (const { apiKey, projectId } of await getFirebaseConfigCandidates(crmCompanyId, slotId)) {
        const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
        try {
            const tiendaRes = await axios.get(`${base}/tiendas/${key}?key=${apiKey}&mask.fieldPaths=companyId&mask.fieldPaths=nombre`, { timeout: 4000 });
            const fields = tiendaRes.data?.fields;
            if (fields?.companyId?.stringValue) {
                return {
                    companyId: fields.companyId.stringValue,
                    tiendaId: key,
                    tiendaNombre: fields.nombre?.stringValue || '',
                };
            }
        }
        catch {
            // no es tienda
        }
    }
    return { companyId: key, tiendaId: null, tiendaNombre: '' };
}
async function resolveCompanyContext(crmCompanyId, slotId) {
    const companyRes = await query('SELECT id, name, iconos_company_id FROM companies WHERE id = $1', [
        crmCompanyId,
    ]);
    if (!companyRes.rowCount)
        return null;
    const row = companyRes.rows[0];
    const storeOrCompanyId = await resolveErpStoreId(crmCompanyId, slotId);
    if (!storeOrCompanyId)
        return null;
    const ctx = await resolveStoreContext(storeOrCompanyId, crmCompanyId, slotId);
    if (!ctx.companyId)
        return null;
    return {
        erpCompanyId: ctx.companyId,
        tiendaId: ctx.tiendaId,
        tiendaNombre: ctx.tiendaNombre || '',
        companyName: row.name || '',
        storeOrCompanyId,
    };
}
function parseMesasDoc(doc, tiendaId) {
    const values = doc?.fields?.mesas?.arrayValue?.values || [];
    return values
        .map((v) => mapFirestoreValue(v))
        .filter(Boolean)
        .map((m) => ({
        ...m,
        tiendaId: tiendaId || m.tiendaId,
    }));
}
async function fetchMesasDoc(erpCompanyId, docId, tiendaId, crmCompanyId, slotId) {
    for (const { apiKey, projectId } of await getFirebaseConfigCandidates(crmCompanyId, slotId)) {
        const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/companies/${erpCompanyId}/estado_mesas/${docId}?key=${apiKey}&mask.fieldPaths=mesas`;
        try {
            const res = await axios.get(url, { timeout: 5000 });
            const mesas = parseMesasDoc(res.data, tiendaId);
            if (mesas.length)
                return mesas;
        }
        catch (err) {
            logger.warn('publicMesas: doc no leído', { erpCompanyId, docId, projectId, err: err?.message });
        }
    }
    return [];
}
/** Igual que PIX resolveMesasForPix: solo la tienda del CRM, no todas las sedes. */
async function resolveMesasForPublic(erpCompanyId, tiendaId, locationOverride, crmCompanyId, slotId) {
    const effectiveTiendaId = String(locationOverride || tiendaId || '').trim();
    if (effectiveTiendaId) {
        return fetchMesasDoc(erpCompanyId, `location_${effectiveTiendaId}`, effectiveTiendaId, crmCompanyId, slotId);
    }
    return fetchMesasDoc(erpCompanyId, 'default', null, crmCompanyId, slotId);
}
function parseClockToMinutes(raw) {
    const v = String(raw || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();
    const m = v.match(/(\d{1,2})\s*[:.]\s*(\d{2})\s*(a\.?\s*m\.?|p\.?\s*m\.?|am|pm)?/i);
    if (!m)
        return null;
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const ampm = (m[3] || '').replace(/\s|\./g, '');
    if (ampm.startsWith('p') && h < 12)
        h += 12;
    if (ampm.startsWith('a') && h === 12)
        h = 0;
    if (h > 23 || min > 59)
        return null;
    return h * 60 + min;
}
/** Hora local Perú (America/Lima) — Cloud Run corre en UTC. */
function getLimaParts(now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Lima',
        weekday: 'short',
        hour: 'numeric',
        minute: 'numeric',
        hour12: false,
    }).formatToParts(now);
    const get = (type) => parts.find((p) => p.type === type)?.value;
    const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    let hour = parseInt(get('hour') || '0', 10);
    if (hour === 24)
        hour = 0;
    const minute = parseInt(get('minute') || '0', 10);
    const day = weekdayMap[get('weekday') || ''] ?? now.getUTCDay();
    return { day, minutes: hour * 60 + minute };
}
/** Extrae apertura/cierre del día según texto ERP (horario_atencion). */
function resolveTodayHours(horarioText, now = new Date()) {
    const lines = String(horarioText || '')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
    if (!lines.length) {
        return { open: '', close: '', todayLabel: '', isOpenNow: null };
    }
    const { day, minutes: nowMins } = getLimaParts(now);
    let match = null;
    for (const line of lines) {
        const m = line.match(/^(.+?):\s*(.+?)\s*-\s*(.+)$/i);
        if (!m)
            continue;
        const d = m[1].trim().toLowerCase();
        const open = m[2].trim();
        const close = m[3].trim();
        const isWeekdays = /lun.*vie|lunes.*viernes/.test(d);
        const isWeekend = /s[aá]b.*dom|fin de semana/.test(d);
        const isSat = /^s[aá]b/.test(d) || isWeekend;
        const isSun = /^dom/.test(d) || isWeekend;
        if (day >= 1 && day <= 5 && isWeekdays)
            match = { open, close };
        else if (day === 6 && isSat)
            match = { open, close };
        else if (day === 0 && isSun)
            match = { open, close };
        if (match)
            break;
    }
    if (!match)
        return { open: '', close: '', todayLabel: '', isOpenNow: null };
    const openMins = parseClockToMinutes(match.open);
    const closeMins = parseClockToMinutes(match.close);
    let isOpenNow = null;
    if (openMins != null && closeMins != null) {
        isOpenNow =
            closeMins >= openMins
                ? nowMins >= openMins && nowMins < closeMins
                : nowMins >= openMins || nowMins < closeMins;
    }
    return {
        open: match.open,
        close: match.close,
        todayLabel: `${match.open} - ${match.close}`,
        isOpenNow,
    };
}
function mapDocFields(doc) {
    const fields = doc?.fields || {};
    const out = {};
    for (const [k, v] of Object.entries(fields))
        out[k] = mapFirestoreValue(v);
    return out;
}
async function fetchCollectionDoc(crmCompanyId, slotId, collection, docId) {
    if (!docId)
        return null;
    for (const { apiKey, projectId } of await getFirebaseConfigCandidates(crmCompanyId, slotId)) {
        const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}/${docId}?key=${apiKey}`;
        try {
            const res = await axios.get(url, { timeout: 5000 });
            return mapDocFields(res.data);
        }
        catch (err) {
            logger.warn('fetchCollectionDoc: doc no leído', { collection, docId, err: err?.message });
        }
    }
    return null;
}
async function fetchFirestoreDocPath(crmCompanyId, slotId, docPath) {
    if (!docPath)
        return null;
    for (const { apiKey, projectId } of await getFirebaseConfigCandidates(crmCompanyId, slotId)) {
        const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${docPath}?key=${apiKey}`;
        try {
            const res = await axios.get(url, { timeout: 5000 });
            return mapDocFields(res.data);
        }
        catch (err) {
            logger.warn('fetchFirestoreDocPath: doc no leído', { docPath, err: err?.message });
        }
    }
    return null;
}
export async function getPublicMesasData(crmCompanyId, slotId = 'slot-1', locationId = '') {
    const ctx = await resolveCompanyContext(crmCompanyId, slotId);
    if (!ctx)
        return null;
    const { erpCompanyId, tiendaId, tiendaNombre, companyName, storeOrCompanyId } = ctx;
    const mesas = await resolveMesasForPublic(erpCompanyId, tiendaId, locationId, crmCompanyId, slotId);
    const docId = tiendaId || storeOrCompanyId;
    const [tiendaDoc, almacenDoc] = await Promise.all([
        fetchCollectionDoc(crmCompanyId, slotId, 'tiendas', docId),
        fetchCollectionDoc(crmCompanyId, slotId, 'almacenes', docId),
    ]);
    const storeName = tiendaDoc?.nombre || almacenDoc?.nombre || tiendaNombre || '';
    const horarioText = tiendaDoc?.horario_atencion ||
        tiendaDoc?.horarios ||
        tiendaDoc?.pix_profile?.horario_atencion ||
        almacenDoc?.horario_atencion ||
        almacenDoc?.horarios ||
        almacenDoc?.pix_profile?.horario_atencion ||
        '';
    const todayHours = resolveTodayHours(horarioText);
    const brandName = storeName ||
        (await SettingsModel.get('catalog_brand_name', crmCompanyId, slotId)) ||
        companyName ||
        '';
    const iconUrl = await resolveMediaUrl(tiendaDoc?.logo_url ||
        tiendaDoc?.foto_url ||
        (await SettingsModel.get('catalog_brand_icon_url', crmCompanyId, slotId)) ||
        '');
    const backgroundUrl = await resolveMediaUrl((await SettingsModel.get('catalog_brand_background_url', crmCompanyId, slotId)) || '');
    const zonas = [...new Set(mesas.map((m) => m.zona || 'piso1'))];
    return {
        brand: { name: brandName, iconUrl, backgroundUrl },
        mesas,
        zonas,
        erpCompanyId,
        tiendaId: tiendaId || null,
        horarios: {
            text: String(horarioText || '').trim(),
            open: todayHours.open,
            close: todayHours.close,
            todayLabel: todayHours.todayLabel,
            isOpenNow: todayHours.isOpenNow,
        },
        updatedAt: new Date().toISOString(),
    };
}
/** Perfil tienda/almacén para PIX (horarios, teléfono, etc.) — misma resolución ID que mesas en vivo. */
export async function fetchStoreProfileForPix(crmCompanyId, slotId = 'slot-1') {
    const ctx = await resolveCompanyContext(crmCompanyId, slotId);
    if (!ctx)
        return null;
    const docId = ctx.tiendaId || ctx.storeOrCompanyId;
    const [tienda, almacen, companyInfo] = await Promise.all([
        fetchCollectionDoc(crmCompanyId, slotId, 'tiendas', docId),
        fetchCollectionDoc(crmCompanyId, slotId, 'almacenes', docId),
        fetchFirestoreDocPath(crmCompanyId, slotId, `companies/${ctx.erpCompanyId}/info/main`),
    ]);
    return {
        tienda: tienda || {},
        almacen: almacen || {},
        company: companyInfo || {},
        companyName: ctx.companyName || '',
        tiendaNombre: ctx.tiendaNombre || tienda?.nombre || almacen?.nombre || '',
        erpCompanyId: ctx.erpCompanyId,
    };
}
//# sourceMappingURL=publicMesasService.js.map