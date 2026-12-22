import axios from 'axios';
import sharp from 'sharp';
import { query } from '../config/database.js';
import { CatalogSyncService } from '../services/catalogSyncService.js';
import { SettingsModel } from '../models/Settings.js';
import { getSignedUrl, uploadFileToStorage, deleteFileFromStorage } from '../services/storageService.js';
import { logger } from '../utils/logger.js';
const DEFAULT_STYLE = {
    viewMode: 'grid',
    showHero: true,
    showCategories: true,
    accentColor: '#dc2626',
    themeId: 'classic',
    customTheme: null,
};
const THEME_IDS = new Set([
    'classic',
    'streetwear',
    'streetwear-blanco',
    'industrial',
    'deportivo',
    'lujo',
    'pop',
    'tinta',
    'custom',
]);
function parseThemeId(raw) {
    const id = String(raw || '').toLowerCase();
    return THEME_IDS.has(id) ? id : 'classic';
}
async function resolveMediaUrl(stored) {
    if (!stored)
        return '';
    // Plantillas CSS (gradientes) y rutas/URLs públicas — no firmar como objeto de storage
    if (stored.startsWith('css:') ||
        stored.startsWith('http') ||
        stored.startsWith('/') ||
        stored.startsWith('linear-gradient') ||
        stored.startsWith('radial-gradient')) {
        return stored;
    }
    return getSignedUrl(stored);
}
async function resolveBrandMedia(brand) {
    return {
        name: brand.name,
        iconUrl: await resolveMediaUrl(brand.iconUrl),
        backgroundUrl: await resolveMediaUrl(brand.backgroundUrl),
    };
}
async function readCatalogStyle(companyId, slotId) {
    const raw = await SettingsModel.get('catalog_public_style', companyId, slotId);
    if (!raw)
        return { ...DEFAULT_STYLE };
    try {
        const parsed = JSON.parse(raw);
        return {
            viewMode: parsed.viewMode === 'list' ? 'list' : 'grid',
            showHero: parsed.showHero !== false,
            showCategories: parsed.showCategories !== false,
            accentColor: parsed.accentColor || DEFAULT_STYLE.accentColor,
            themeId: parseThemeId(parsed.themeId),
            customTheme: parsed.customTheme && typeof parsed.customTheme === 'object' ? parsed.customTheme : null,
        };
    }
    catch {
        return { ...DEFAULT_STYLE };
    }
}
const CATALOG_ENGAGEMENT_KEY = 'catalog_engagement';
const emptyEngagement = () => ({ popups: [], pushes: [] });
function isAbsoluteHttpUrl(value) {
    if (typeof value !== 'string')
        return false;
    const t = value.trim();
    if (!t)
        return false;
    try {
        const u = new URL(t);
        return u.protocol === 'http:' || u.protocol === 'https:';
    }
    catch {
        return false;
    }
}
async function readCatalogEngagement(companyId, slotId) {
    const raw = await SettingsModel.get(CATALOG_ENGAGEMENT_KEY, companyId, slotId);
    if (!raw)
        return emptyEngagement();
    try {
        const parsed = JSON.parse(raw);
        return {
            popups: Array.isArray(parsed?.popups) ? parsed.popups : [],
            pushes: Array.isArray(parsed?.pushes) ? parsed.pushes : [],
        };
    }
    catch {
        return emptyEngagement();
    }
}
function activeEngagement(eng) {
    return {
        // title is enough — video/horizontal templates often ship with an empty message
        popups: (eng.popups || []).filter((p) => p && p.active !== false && String(p.title || '').trim()),
        pushes: (eng.pushes || []).filter((p) => p && p.active !== false && p.title && p.body),
    };
}
function validateEngagementArrays(body) {
    if (!body || typeof body !== 'object')
        return { ok: false, error: 'Body inválido' };
    if (!Array.isArray(body.popups))
        return { ok: false, error: 'popups debe ser un array' };
    if (!Array.isArray(body.pushes))
        return { ok: false, error: 'pushes debe ser un array' };
    for (let i = 0; i < body.popups.length; i++) {
        const p = body.popups[i];
        if (!p || p.active === false)
            continue;
        // ctaUrl is optional for popups; if present it must be absolute http(s)
        if (p.ctaUrl != null && String(p.ctaUrl).trim() && !isAbsoluteHttpUrl(p.ctaUrl)) {
            return {
                ok: false,
                error: `El popup #${i + 1} tiene ctaUrl inválida (debe ser http/https)`,
            };
        }
        if (p.destinationUrl != null && String(p.destinationUrl).trim() && !isAbsoluteHttpUrl(p.destinationUrl)) {
            return {
                ok: false,
                error: `El popup #${i + 1} tiene destinationUrl inválida (debe ser http/https)`,
            };
        }
    }
    for (let i = 0; i < body.pushes.length; i++) {
        const p = body.pushes[i];
        if (!p || p.active === false)
            continue;
        if (!isAbsoluteHttpUrl(p.url)) {
            return {
                ok: false,
                error: `El push #${i + 1} activo requiere url (URL http/https absoluta al hacer clic)`,
            };
        }
        if (p.destinationUrl != null && String(p.destinationUrl).trim() && !isAbsoluteHttpUrl(p.destinationUrl)) {
            return {
                ok: false,
                error: `El push #${i + 1} tiene destinationUrl inválida (debe ser http/https)`,
            };
        }
    }
    return { ok: true, data: { popups: body.popups, pushes: body.pushes } };
}
export const getCatalog = async (req, res) => {
    try {
        const { company_id } = req.user;
        const result = await query(`SELECT id, name, description, stock, price, category, images, variations, sizes, colors, variant_stock, warranty, brand, age, gender, external_id, created_at, updated_at
       FROM products 
       WHERE company_id = $1 
       ORDER BY name ASC`, [company_id]);
        res.json({
            success: true,
            data: result.rows
        });
    }
    catch (error) {
        logger.error('Error al obtener catálogo:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
const normalizeColorList = (raw) => {
    if (Array.isArray(raw)) {
        return raw
            .map((item) => {
            if (typeof item === 'string') {
                const nombre = item.trim();
                return nombre ? { nombre } : null;
            }
            if (!item || typeof item !== 'object')
                return null;
            const o = item;
            const nombre = String(o.nombre ?? o.name ?? o.label ?? o.color ?? '').trim();
            return nombre ? { nombre } : null;
        })
            .filter((x) => !!x);
    }
    if (typeof raw === 'string') {
        return raw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .map((nombre) => ({ nombre }));
    }
    return [];
};
export const createProduct = async (req, res) => {
    try {
        const { company_id } = req.user;
        const { name, description, price, stock, category, warranty, images, brand, age, gender, colors } = req.body;
        const colorList = normalizeColorList(colors);
        if (!name?.trim()) {
            return res.status(400).json({ success: false, error: 'El nombre es obligatorio' });
        }
        if (price == null || isNaN(Number(price))) {
            return res.status(400).json({ success: false, error: 'El precio es obligatorio' });
        }
        const result = await query(`INSERT INTO products (company_id, name, description, price, stock, category, warranty, images, variations, sizes, colors, brand, age, gender)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, '[]', '[]', $9, $10, $11, $12)
       RETURNING id, name, description, stock, price, category, images, variations, sizes, colors, warranty, brand, age, gender, external_id, created_at, updated_at`, [
            company_id,
            name.trim(),
            description || '',
            Number(price),
            Number(stock) || 0,
            category || '',
            warranty || '',
            JSON.stringify(images || []),
            JSON.stringify(colorList),
            (brand || '').toString().trim(),
            (age || '').toString().trim(),
            (gender || '').toString().trim(),
        ]);
        res.json({ success: true, data: result.rows[0] });
    }
    catch (error) {
        logger.error('Error al crear producto:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
export const updateProduct = async (req, res) => {
    try {
        const { company_id } = req.user;
        const { id } = req.params;
        const { name, description, price, stock, category, warranty, images, brand, age, gender, colors } = req.body;
        const colorList = normalizeColorList(colors);
        if (!name?.trim()) {
            return res.status(400).json({ success: false, error: 'El nombre es obligatorio' });
        }
        const result = await query(`UPDATE products
       SET name = $1, description = $2, price = $3, stock = $4, category = $5, warranty = $6, images = $7,
           colors = $8, brand = $9, age = $10, gender = $11, updated_at = NOW()
       WHERE id = $12 AND company_id = $13
       RETURNING id, name, description, stock, price, category, images, variations, sizes, colors, warranty, brand, age, gender, external_id, created_at, updated_at`, [
            name.trim(),
            description || '',
            Number(price) || 0,
            Number(stock) || 0,
            category || '',
            warranty || '',
            JSON.stringify(images || []),
            JSON.stringify(colorList),
            (brand || '').toString().trim(),
            (age || '').toString().trim(),
            (gender || '').toString().trim(),
            id,
            company_id
        ]);
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'Producto no encontrado' });
        }
        res.json({ success: true, data: result.rows[0] });
    }
    catch (error) {
        logger.error('Error al actualizar producto:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
export const deleteProduct = async (req, res) => {
    try {
        const { company_id } = req.user;
        const { id } = req.params;
        const result = await query(`DELETE FROM products WHERE id = $1 AND company_id = $2 RETURNING id`, [id, company_id]);
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'Producto no encontrado' });
        }
        res.json({ success: true });
    }
    catch (error) {
        logger.error('Error al eliminar producto:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
export const getCatalogBrand = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user;
        const slotId = slot_id || 'slot-1';
        const name = (await SettingsModel.get('catalog_brand_name', company_id, slotId)) || '';
        const iconUrl = (await SettingsModel.get('catalog_brand_icon_url', company_id, slotId)) || '';
        const backgroundUrl = (await SettingsModel.get('catalog_brand_background_url', company_id, slotId)) || '';
        res.json({
            success: true,
            data: await resolveBrandMedia({ name, iconUrl, backgroundUrl }),
        });
    }
    catch (error) {
        logger.error('Error al obtener marca del catálogo:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
export const saveCatalogBrand = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user;
        const slotId = slot_id || 'slot-1';
        const { name, iconUrl, backgroundUrl } = req.body;
        if (name !== undefined) {
            await SettingsModel.set('catalog_brand_name', String(name), 'Nombre del catálogo', company_id, slotId);
        }
        if (iconUrl !== undefined) {
            await SettingsModel.set('catalog_brand_icon_url', String(iconUrl), 'Icono del catálogo', company_id, slotId);
        }
        if (backgroundUrl !== undefined) {
            await SettingsModel.set('catalog_brand_background_url', String(backgroundUrl), 'Fondo del catálogo', company_id, slotId);
        }
        res.json({ success: true });
    }
    catch (error) {
        logger.error('Error al guardar marca del catálogo:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
export const getCatalogStyle = async (req, res) => {
    try {
        const company_id = req.user?.company_id;
        const slotId = String(req.slotId || req.user?.slot_id || 'slot-1').trim() || 'slot-1';
        if (!company_id) {
            res.status(401).json({ success: false, error: 'Falta company_id' });
            return;
        }
        const style = await readCatalogStyle(company_id, slotId);
        res.json({ success: true, data: style });
    }
    catch (error) {
        logger.error('Error al obtener estilo del catálogo:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
export const saveCatalogStyle = async (req, res) => {
    try {
        const company_id = req.user?.company_id;
        const slotId = String(req.slotId || req.user?.slot_id || 'slot-1').trim() || 'slot-1';
        if (!company_id) {
            res.status(401).json({ success: false, error: 'Falta company_id' });
            return;
        }
        const existing = await readCatalogStyle(company_id, slotId);
        const { viewMode, showHero, showCategories, accentColor, themeId, customTheme } = req.body || {};
        // El CRM viejo a veces guarda estilo (grid/lista) SIN themeId.
        // Si no viene themeId, NO pisar la plantilla ya guardada (Streetwear, etc.).
        const themeIdProvided = themeId !== undefined && themeId !== null && String(themeId).trim() !== '';
        const style = {
            viewMode: viewMode === 'list' || viewMode === 'grid'
                ? viewMode
                : existing.viewMode,
            showHero: showHero === undefined ? existing.showHero : showHero !== false,
            showCategories: showCategories === undefined ? existing.showCategories : showCategories !== false,
            accentColor: typeof accentColor === 'string' && accentColor
                ? accentColor
                : existing.accentColor || DEFAULT_STYLE.accentColor,
            themeId: themeIdProvided ? parseThemeId(themeId) : parseThemeId(existing.themeId),
            customTheme: themeIdProvided
                ? customTheme && typeof customTheme === 'object'
                    ? customTheme
                    : parseThemeId(themeId) === 'custom'
                        ? existing.customTheme
                        : null
                : existing.customTheme,
        };
        await SettingsModel.set('catalog_public_style', JSON.stringify(style), 'Estilo del menú público', company_id, slotId);
        res.json({ success: true, data: style, message: 'Estilo guardado para la página pública' });
    }
    catch (error) {
        logger.error('Error al guardar estilo del catálogo:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
/** Sube imagen o video corto del catálogo a Google Cloud Storage (Firebase/GCS) */
export const uploadCatalogImage = async (req, res) => {
    try {
        const file = req.file;
        if (!file?.buffer) {
            return res.status(400).json({ success: false, error: 'No hay archivo' });
        }
        const mime = String(file.mimetype || '').toLowerCase();
        const name = String(file.originalname || '');
        const isVideo = mime.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogg)$/i.test(name);
        const isImage = mime.startsWith('image/') ||
            /\.(jpe?g|jfif|png|webp|gif|heic|heif)$/i.test(name);
        if (!isImage && !isVideo) {
            return res.status(400).json({
                success: false,
                error: 'Solo se permiten imágenes o videos cortos (MP4, WebM, MOV…)',
            });
        }
        const slotId = String(req.slotId || 'slot-1').trim() || 'slot-1';
        if (isVideo) {
            const maxVideoBytes = 40 * 1024 * 1024;
            if (file.buffer.length > maxVideoBytes) {
                return res.status(400).json({
                    success: false,
                    error: 'El video supera 40 MB. Usa un clip más corto o comprímelo.',
                });
            }
            const ext = (name.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() ||
                (mime.includes('webm') ? 'webm' : mime.includes('quicktime') ? 'mov' : 'mp4');
            const { destination } = await uploadFileToStorage({
                buffer: file.buffer,
                originalname: `${Date.now()}.${ext}`,
                mimetype: mime || `video/${ext === 'mov' ? 'quicktime' : ext}`,
            }, 'video', slotId);
            const url = await getSignedUrl(destination);
            if (!url) {
                return res.status(500).json({ success: false, error: 'No se pudo generar URL del video' });
            }
            return res.json({
                success: true,
                url,
                media_path: destination,
                media_type: 'video',
            });
        }
        let uploadBuffer = file.buffer;
        try {
            uploadBuffer = await sharp(file.buffer)
                .rotate()
                .jpeg({ quality: 92, mozjpeg: true })
                .toBuffer();
        }
        catch (normalizeErr) {
            logger.warn('uploadCatalogImage: no se pudo normalizar con sharp, se sube original', normalizeErr);
        }
        const { destination } = await uploadFileToStorage({
            buffer: uploadBuffer,
            originalname: `${Date.now()}.jpg`,
            mimetype: 'image/jpeg',
        }, 'image', slotId);
        const url = await getSignedUrl(destination);
        if (!url) {
            return res.status(500).json({ success: false, error: 'No se pudo generar URL de la imagen' });
        }
        res.json({
            success: true,
            url,
            media_path: destination,
            media_type: 'image',
        });
    }
    catch (error) {
        logger.error('Error uploadCatalogImage:', error?.message || error);
        res.status(500).json({ success: false, error: error.message || 'Error al subir archivo' });
    }
};
/** Elimina imagen del almacenamiento (GCS) o legacy ImgBB */
export const deleteCatalogImage = async (req, res) => {
    try {
        const mediaPath = String(req.body?.media_path || req.body?.mediaPath || '').trim();
        if (mediaPath && !mediaPath.startsWith('http')) {
            await deleteFileFromStorage(mediaPath);
            return res.json({ success: true });
        }
        const deleteUrl = String(req.body?.delete_url || req.body?.deleteUrl || '').trim();
        if (!deleteUrl) {
            return res.status(400).json({ success: false, error: 'Falta media_path o delete_url' });
        }
        if (/imgbb\.com|ibb\.co/i.test(deleteUrl)) {
            try {
                await axios.get(deleteUrl, { timeout: 15000, maxRedirects: 5, validateStatus: () => true });
            }
            catch (error) {
                logger.warn('ImgBB legacy delete warning:', error?.message || error);
            }
            return res.json({ success: true });
        }
        return res.status(400).json({ success: false, error: 'Ruta de imagen inválida' });
    }
    catch (error) {
        logger.error('Error deleteCatalogImage:', error?.message || error);
        res.status(500).json({ success: false, error: error.message || 'Error al eliminar imagen' });
    }
};
import { getPublicOrderChannels } from '../services/publicOrderChannelsService.js';
/** Canales activos para enviar pedido desde el menú público (sin secretos). */
export const getPublicOrderChannelsHandler = async (req, res) => {
    try {
        const { companyId } = req.params;
        const slotId = String(req.query.slot || 'slot-1');
        if (!companyId || !/^[0-9a-f-]{36}$/i.test(companyId)) {
            return res.status(400).json({ success: false, error: 'ID de empresa inválido' });
        }
        const companyRes = await query(`SELECT id FROM companies WHERE id = $1`, [companyId]);
        if (companyRes.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'Catálogo no encontrado' });
        }
        const channels = await getPublicOrderChannels(companyId, slotId);
        res.json({ success: true, data: { channels } });
    }
    catch (error) {
        logger.error('Error al obtener canales de pedido público:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
/** Catálogo público (sin login) — para página en hosting */
export const getPublicCatalog = async (req, res) => {
    try {
        const { companyId } = req.params;
        const slotId = String(req.query.slot || 'slot-1');
        if (!companyId || !/^[0-9a-f-]{36}$/i.test(companyId)) {
            return res.status(400).json({ success: false, error: 'ID de empresa inválido' });
        }
        const companyRes = await query(`SELECT id, name FROM companies WHERE id = $1`, [companyId]);
        if (companyRes.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'Catálogo no encontrado' });
        }
        const snapshotRaw = await SettingsModel.get('catalog_published_snapshot', companyId, slotId);
        if (snapshotRaw) {
            try {
                const snapshot = JSON.parse(snapshotRaw);
                const brand = await resolveBrandMedia(snapshot.brand || { name: '', iconUrl: '', backgroundUrl: '' });
                const engagement = activeEngagement(await readCatalogEngagement(companyId, slotId));
                // Enrich published products with latest ERP display attrs (marca/edad/género/colores/tallas)
                let products = snapshot.products || [];
                try {
                    const live = await query(`SELECT id, brand, age, gender, colors, sizes, warranty
             FROM products WHERE company_id = $1`, [companyId]);
                    const byId = new Map(live.rows.map((r) => [String(r.id), r]));
                    products = products.map((p) => {
                        const liveRow = byId.get(String(p.id));
                        if (!liveRow)
                            return p;
                        return {
                            ...p,
                            brand: liveRow.brand || p.brand || '',
                            age: liveRow.age || p.age || '',
                            gender: liveRow.gender || p.gender || '',
                            colors: liveRow.colors?.length ? liveRow.colors : p.colors,
                            sizes: liveRow.sizes?.length ? liveRow.sizes : p.sizes,
                            warranty: liveRow.warranty || p.warranty || '',
                        };
                    });
                }
                catch (enrichErr) {
                    logger.warn('No se pudo enriquecer snapshot con atributos ERP', enrichErr);
                }
                return res.json({
                    success: true,
                    data: {
                        brand,
                        style: snapshot.style || { ...DEFAULT_STYLE },
                        products,
                        publishedAt: snapshot.publishedAt || null,
                        popups: engagement.popups,
                        pushes: engagement.pushes,
                    },
                });
            }
            catch {
                logger.warn('Snapshot de catálogo corrupto, usando datos en vivo', { companyId });
            }
        }
        const productsRes = await query(`SELECT id, name, description, stock, price, category, images, variations, sizes, colors, variant_stock, warranty, brand, age, gender
       FROM products WHERE company_id = $1 ORDER BY category ASC, name ASC`, [companyId]);
        const brandName = (await SettingsModel.get('catalog_brand_name', companyId, slotId)) ||
            companyRes.rows[0].name ||
            '';
        const iconUrl = (await SettingsModel.get('catalog_brand_icon_url', companyId, slotId)) || '';
        const backgroundUrl = (await SettingsModel.get('catalog_brand_background_url', companyId, slotId)) || '';
        const style = await readCatalogStyle(companyId, slotId);
        const brand = await resolveBrandMedia({
            name: brandName,
            iconUrl,
            backgroundUrl,
        });
        const engagement = activeEngagement(await readCatalogEngagement(companyId, slotId));
        res.json({
            success: true,
            data: {
                brand,
                style,
                products: productsRes.rows,
                publishedAt: null,
                popups: engagement.popups,
                pushes: engagement.pushes,
            },
        });
    }
    catch (error) {
        logger.error('Error al obtener catálogo público:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
export const getCatalogPublishStatus = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user;
        const slotId = slot_id || 'slot-1';
        const publishedAt = (await SettingsModel.get('catalog_published_at', company_id, slotId)) || null;
        let hasUnpublishedChanges = !publishedAt;
        if (publishedAt) {
            const pubDate = new Date(publishedAt);
            const maxProd = await query(`SELECT MAX(updated_at) AS max FROM products WHERE company_id = $1`, [company_id]);
            const maxUpdated = maxProd.rows[0]?.max;
            if (maxUpdated && new Date(maxUpdated) > pubDate) {
                hasUnpublishedChanges = true;
            }
            const brandSettings = await query(`SELECT MAX(updated_at) AS max FROM settings
         WHERE company_id = $1 AND slot_id = $2
           AND key IN ('catalog_brand_name', 'catalog_brand_icon_url', 'catalog_brand_background_url', 'catalog_public_style')`, [company_id, slotId]);
            const brandMax = brandSettings.rows[0]?.max;
            if (brandMax && new Date(brandMax) > pubDate) {
                hasUnpublishedChanges = true;
            }
        }
        res.json({
            success: true,
            data: { publishedAt, hasUnpublishedChanges },
        });
    }
    catch (error) {
        logger.error('Error al obtener estado de publicación:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
export const publishCatalog = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user;
        const slotId = slot_id || 'slot-1';
        const companyRes = await query(`SELECT name FROM companies WHERE id = $1`, [company_id]);
        const productsRes = await query(`SELECT id, name, description, stock, price, category, images, variations, sizes, colors, variant_stock, warranty, brand, age, gender
       FROM products WHERE company_id = $1 ORDER BY category ASC, name ASC`, [company_id]);
        const brandName = (await SettingsModel.get('catalog_brand_name', company_id, slotId)) ||
            companyRes.rows[0]?.name ||
            '';
        const iconUrl = (await SettingsModel.get('catalog_brand_icon_url', company_id, slotId)) || '';
        const backgroundUrl = (await SettingsModel.get('catalog_brand_background_url', company_id, slotId)) || '';
        const style = await readCatalogStyle(company_id, slotId);
        const publishedAt = new Date().toISOString();
        const snapshot = {
            brand: { name: brandName, iconUrl, backgroundUrl },
            style,
            products: productsRes.rows,
            publishedAt,
        };
        await SettingsModel.set('catalog_published_snapshot', JSON.stringify(snapshot), 'Menú publicado (snapshot)', company_id, slotId);
        await SettingsModel.set('catalog_published_at', publishedAt, 'Fecha última publicación del menú', company_id, slotId);
        res.json({
            success: true,
            message: 'Menú publicado correctamente',
            data: { publishedAt, productCount: productsRes.rows.length },
        });
    }
    catch (error) {
        logger.error('Error al publicar catálogo:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
export const syncCatalog = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user;
        const result = await CatalogSyncService.syncFromERP(company_id, slot_id || 'slot-1');
        if (result.success) {
            const tipo = result.linkType === 'store' ? 'tienda' : 'empresa';
            res.json({
                success: true,
                message: `${result.count} productos importados desde el ERP (${tipo}). Pulsa "Publicar menú" para que tus clientes los vean.`,
                count: result.count,
                linkType: result.linkType,
                erpId: result.erpId,
                source: result.source,
            });
        }
        else {
            res.status(result.count === 0 && result.error ? 400 : 500).json({
                success: false,
                error: result.error || 'Error desconocido durante la sincronización',
                erpId: result.erpId,
                linkType: result.linkType,
            });
        }
    }
    catch (error) {
        logger.error('Error en controlador de sincronización:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
export const getCatalogPopups = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user;
        const slotId = slot_id || 'slot-1';
        const data = await readCatalogEngagement(company_id, slotId);
        res.json({ success: true, data });
    }
    catch (error) {
        logger.error('Error al obtener catalog popups:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
export const saveCatalogPopups = async (req, res) => {
    try {
        const { company_id, slot_id } = req.user;
        const slotId = slot_id || 'slot-1';
        const validated = validateEngagementArrays(req.body);
        if (validated.ok === false) {
            return res.status(400).json({ success: false, error: validated.error });
        }
        await SettingsModel.set(CATALOG_ENGAGEMENT_KEY, JSON.stringify(validated.data), 'Popups y pushes del catálogo', company_id, slotId);
        res.json({ success: true, data: validated.data });
    }
    catch (error) {
        logger.error('Error al guardar catalog popups:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
export const getPublicCatalogPopups = async (req, res) => {
    try {
        const { companyId } = req.params;
        const slotId = String(req.query.slot || 'slot-1');
        if (!companyId || !/^[0-9a-f-]{36}$/i.test(companyId)) {
            return res.status(400).json({ success: false, error: 'ID de empresa inválido' });
        }
        const eng = activeEngagement(await readCatalogEngagement(companyId, slotId));
        res.json({ success: true, data: eng });
    }
    catch (error) {
        logger.error('Error al obtener popups públicos:', error);
        res.status(500).json({ success: false, error: error.message });
    }
};
//# sourceMappingURL=catalogController.js.map