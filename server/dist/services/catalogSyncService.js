import axios from 'axios';
import { query } from '../config/database.js';
import { SettingsModel } from '../models/Settings.js';
import { logger } from '../utils/logger.js';
import sharp from 'sharp';
export class CatalogSyncService {
    static firestoreBase(projectId) {
        return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
    }
    static async getDocument(projectId, apiKey, collection, docId) {
        try {
            const url = `${this.firestoreBase(projectId)}/${collection}/${docId}?key=${apiKey}`;
            const response = await axios.get(url);
            return response.data?.fields || null;
        }
        catch {
            return null;
        }
    }
    static async listCollection(projectId, apiKey, collectionPath) {
        const docs = [];
        let pageToken;
        do {
            const params = new URLSearchParams({ key: apiKey, pageSize: '300' });
            if (pageToken)
                params.set('pageToken', pageToken);
            const url = `${this.firestoreBase(projectId)}/${collectionPath}?${params.toString()}`;
            const response = await axios.get(url);
            docs.push(...(response.data?.documents || []));
            pageToken = response.data?.nextPageToken;
        } while (pageToken);
        return docs;
    }
    static async runQuery(projectId, apiKey, collectionId, fieldPath, value) {
        const url = `${this.firestoreBase(projectId)}:runQuery?key=${apiKey}`;
        const response = await axios.post(url, {
            structuredQuery: {
                from: [{ collectionId }],
                where: {
                    fieldFilter: {
                        field: { fieldPath },
                        op: 'EQUAL',
                        value: { stringValue: value },
                    },
                },
            },
        });
        if (!Array.isArray(response.data))
            return [];
        return response.data
            .filter((item) => item.document)
            .map((item) => item.document);
    }
    static readStringField(fields, keys) {
        for (const key of keys) {
            const val = fields[key]?.stringValue;
            if (val)
                return val;
        }
        return '';
    }
    /** String o lista (edad/género a veces vienen como array de opciones). */
    static readLabelField(fields, keys) {
        const asString = this.readStringField(fields, keys);
        if (asString)
            return asString.trim();
        for (const key of keys) {
            const field = fields[key];
            if (!field)
                continue;
            if (field.arrayValue?.values?.length) {
                const labels = field.arrayValue.values
                    .map((v) => this.mapFirestoreValue(v))
                    .map((v) => {
                    if (typeof v === 'string')
                        return v;
                    if (v && typeof v === 'object') {
                        return v.nombre || v.name || v.label || v.valor || '';
                    }
                    return '';
                })
                    .map((s) => String(s || '').trim())
                    .filter(Boolean);
                if (labels.length)
                    return labels.join(', ');
            }
            if (field.mapValue?.fields) {
                const mapped = this.mapFirestoreValue(field);
                if (mapped && typeof mapped === 'object') {
                    const label = mapped.nombre || mapped.name || mapped.label || mapped.valor;
                    if (label)
                        return String(label).trim();
                }
            }
        }
        return '';
    }
    static readNumberField(fields, keys) {
        for (const key of keys) {
            const field = fields[key];
            if (!field)
                continue;
            if (field.integerValue !== undefined)
                return parseInt(field.integerValue, 10) || 0;
            if (field.doubleValue !== undefined)
                return parseFloat(field.doubleValue) || 0;
            if (field.stringValue !== undefined) {
                const parsed = parseFloat(field.stringValue);
                if (!Number.isNaN(parsed))
                    return parsed;
            }
        }
        return 0;
    }
    static async resolveErpContext(erpId, projectId, apiKey) {
        const storeFields = await this.getDocument(projectId, apiKey, 'tiendas', erpId);
        if (storeFields) {
            const parentCompanyId = this.readStringField(storeFields, [
                'companyId',
                'empresaId',
                'empresa_id',
                'parentCompanyId',
                'company_id',
            ]) || erpId;
            const storeName = this.readStringField(storeFields, ['nombre', 'name']);
            logger.info(`ERP vinculado como tienda: ${storeName || erpId}. Empresa padre: ${parentCompanyId}`);
            return {
                erpId,
                linkType: 'store',
                productCompanyId: parentCompanyId,
                storeName: storeName || undefined,
            };
        }
        const companyFields = await this.getDocument(projectId, apiKey, 'companies', erpId);
        if (companyFields) {
            logger.info(`ERP vinculado como empresa: ${erpId}`);
            return { erpId, linkType: 'company', productCompanyId: erpId };
        }
        logger.warn(`No se encontró tienda ni empresa ${erpId}; se intentará como empresa`);
        return { erpId, linkType: 'company', productCompanyId: erpId };
    }
    static async fetchErpProducts(ctx, projectId, apiKey) {
        const attempts = [];
        if (ctx.linkType === 'store') {
            attempts.push({ path: `companies/${ctx.productCompanyId}/products`, source: 'companies/products' }, { path: `tiendas/${ctx.erpId}/products`, source: 'tiendas/products' });
        }
        else {
            attempts.push({ path: `companies/${ctx.erpId}/products`, source: 'companies/products' });
        }
        for (const attempt of attempts) {
            const documents = await this.listCollection(projectId, apiKey, attempt.path);
            if (documents.length > 0) {
                return { documents, source: attempt.source };
            }
        }
        if (ctx.linkType === 'store') {
            const byStore = await this.runQuery(projectId, apiKey, 'products', 'tiendaId', ctx.erpId);
            if (byStore.length > 0)
                return { documents: byStore, source: 'products.tiendaId' };
            const byStoreAlt = await this.runQuery(projectId, apiKey, 'products', 'storeId', ctx.erpId);
            if (byStoreAlt.length > 0)
                return { documents: byStoreAlt, source: 'products.storeId' };
        }
        const byCompany = await this.runQuery(projectId, apiKey, 'products', 'companyId', ctx.productCompanyId);
        if (byCompany.length > 0)
            return { documents: byCompany, source: 'products.companyId' };
        return { documents: [], source: 'none' };
    }
    static async fetchStockMap(ctx, projectId, apiKey) {
        const stockMap = {};
        const seenDocs = new Set();
        const filters = [];
        if (ctx.linkType === 'store') {
            // Solo filtrar por tienda — evita duplicar el mismo doc al sumar companyId
            filters.push({ field: 'tiendaId', value: ctx.erpId });
        }
        else {
            filters.push({ field: 'companyId', value: ctx.productCompanyId });
        }
        for (const filter of filters) {
            try {
                const rows = await this.runQuery(projectId, apiKey, 'stock_almacen', filter.field, filter.value);
                for (const doc of rows) {
                    const docKey = doc.name || '';
                    if (docKey && seenDocs.has(docKey))
                        continue;
                    if (docKey)
                        seenDocs.add(docKey);
                    const fields = doc.fields || {};
                    const productId = this.readStringField(fields, ['productoId', 'productId', 'product_id']) ||
                        doc.name?.split('/').pop();
                    const qty = this.readNumberField(fields, ['cantidad', 'stock', 'qty', 'quantity']);
                    if (productId) {
                        stockMap[productId] = (stockMap[productId] || 0) + qty;
                    }
                }
            }
            catch (stockErr) {
                logger.warn(`stock_almacen (${filter.field}=${filter.value}): ${stockErr.message}`);
            }
        }
        return stockMap;
    }
    static extractImages(fields) {
        const fromArray = fields.imagenes?.arrayValue?.values?.map((v) => this.mapFirestoreValue(v)) || [];
        if (fromArray.length > 0)
            return fromArray;
        const singleUrl = this.readStringField(fields, [
            'imagen',
            'foto',
            'imageUrl',
            'imagenUrl',
            'urlImagen',
            'photo',
        ]);
        if (singleUrl)
            return [{ preview: singleUrl, url: singleUrl }];
        return [];
    }
    static productBelongsToStore(fields, ctx) {
        if (ctx.linkType !== 'store')
            return true;
        const tiendaId = this.readStringField(fields, ['tiendaId', 'storeId', 'tienda_id', 'tienda']);
        if (!tiendaId)
            return true;
        return tiendaId === ctx.erpId;
    }
    /**
     * Sincroniza el catálogo desde el ERP (Firestore REST API)
     */
    static async syncFromERP(companyId, slotId = 'slot-1') {
        try {
            const companyRes = await query('SELECT iconos_company_id, iconos_company_name FROM companies WHERE id = $1', [companyId]);
            const dbIconosId = companyRes.rows[0]?.iconos_company_id;
            const erpId = (await SettingsModel.get('erp_company_id', companyId, slotId)) ||
                dbIconosId ||
                companyId;
            if (!dbIconosId && erpId === companyId) {
                return {
                    success: false,
                    count: 0,
                    error: 'No hay ID de tienda/empresa Iconos configurado. Completa la vinculación en Configuración.',
                };
            }
            const firebaseApiKey = (await SettingsModel.get('firebase_api_key', companyId, slotId)) ||
                process.env.FIREBASE_API_KEY ||
                'AIzaSyAlQCzvqYRwaRcuJu1LelE2fAfak6dNjDA';
            const projectId = (await SettingsModel.get('erp_project_id', companyId, slotId)) ||
                process.env.ERP_PROJECT_ID ||
                'cubic-9dfb1';
            logger.info(`Sincronizando catálogo ERP. CRM=${companyId}, ERP ID=${erpId}`);
            const ctx = await this.resolveErpContext(erpId, projectId, firebaseApiKey);
            const { documents, source } = await this.fetchErpProducts(ctx, projectId, firebaseApiKey);
            if (documents.length === 0) {
                return {
                    success: false,
                    count: 0,
                    error: `No se encontraron productos en el ERP para el ID ${erpId}. Verifica que sea el ID correcto de tienda o empresa.`,
                    linkType: ctx.linkType,
                    erpId,
                    source,
                };
            }
            logger.info(`${documents.length} productos encontrados (${source})`);
            const stockMap = await this.fetchStockMap(ctx, projectId, firebaseApiKey);
            logger.info(`Stock obtenido para ${Object.keys(stockMap).length} productos`);
            let syncCount = 0;
            for (const doc of documents) {
                try {
                    const fields = doc.fields || {};
                    if (!this.productBelongsToStore(fields, ctx))
                        continue;
                    const externalId = doc.name.split('/').pop();
                    const name = this.readStringField(fields, ['nombre', 'name', 'producto_nombre']);
                    if (!name)
                        continue;
                    const description = this.readStringField(fields, [
                        'descripcion',
                        'description',
                        'detalle',
                    ]);
                    const erpStock = this.readNumberField(fields, ['stock', 'existencias', 'cantidad']);
                    const warehouseStock = stockMap[externalId];
                    // Mismo criterio que Apli Gestión: stock del producto en Firestore
                    const stock = erpStock > 0 ? erpStock : (warehouseStock ?? erpStock);
                    const price = this.readNumberField(fields, [
                        'precio',
                        'precioVenta',
                        'precio_venta',
                        'price',
                        'precioUnitario',
                    ]);
                    const category = this.readStringField(fields, ['categoria', 'category', 'rubro', 'tipo']) || 'General';
                    const warranty = this.readStringField(fields, ['garantia', 'warranty', 'garantiaDescripcion']) ||
                        (fields.garantiaMeses?.integerValue
                            ? `${fields.garantiaMeses.integerValue} meses`
                            : '');
                    const brand = this.readLabelField(fields, ['marca', 'brand', 'marcaNombre', 'brandName']);
                    const age = this.readLabelField(fields, [
                        'edad',
                        'edades',
                        'rangoEdad',
                        'grupoEdad',
                        'age',
                        'ageGroup',
                    ]);
                    const gender = this.readLabelField(fields, [
                        'genero',
                        'género',
                        'generos',
                        'sexo',
                        'gender',
                        'publico',
                        'audiencia',
                    ]);
                    const rawImages = this.extractImages(fields);
                    const processedImages = await this.processImages(rawImages);
                    const variations = fields.presentaciones?.arrayValue?.values?.map((v) => this.mapFirestoreValue(v)) ||
                        [];
                    const sizes = fields.tallas?.arrayValue?.values?.map((v) => this.mapFirestoreValue(v)) || [];
                    const colors = fields.colores?.arrayValue?.values?.map((v) => this.mapFirestoreValue(v)) || [];
                    const variantStock = fields.variantesStock?.arrayValue?.values?.map((v) => this.mapFirestoreValue(v)) ||
                        [];
                    await query(`INSERT INTO products (
              company_id, name, description, stock, price, category,
              warranty, brand, age, gender, images, variations, sizes, colors, variant_stock, external_id,
              updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW())
            ON CONFLICT (external_id) DO UPDATE SET
              company_id = EXCLUDED.company_id,
              name = EXCLUDED.name,
              description = EXCLUDED.description,
              stock = EXCLUDED.stock,
              price = EXCLUDED.price,
              category = EXCLUDED.category,
              warranty = EXCLUDED.warranty,
              brand = EXCLUDED.brand,
              age = EXCLUDED.age,
              gender = EXCLUDED.gender,
              images = EXCLUDED.images,
              variations = EXCLUDED.variations,
              sizes = EXCLUDED.sizes,
              colors = EXCLUDED.colors,
              variant_stock = EXCLUDED.variant_stock,
              updated_at = NOW()
            WHERE products.company_id = EXCLUDED.company_id
            RETURNING id`, [
                        companyId,
                        name,
                        description,
                        stock,
                        price,
                        category,
                        warranty,
                        brand,
                        age,
                        gender,
                        JSON.stringify(processedImages),
                        JSON.stringify(variations),
                        JSON.stringify(sizes),
                        JSON.stringify(colors),
                        JSON.stringify(variantStock),
                        externalId,
                    ]);
                    syncCount++;
                }
                catch (itemError) {
                    logger.error(`Error sincronizando producto ${doc.name}:`, {
                        message: itemError.message,
                    });
                }
            }
            if (syncCount === 0) {
                return {
                    success: false,
                    count: 0,
                    error: 'Se encontraron productos en el ERP pero ninguno pudo importarse. Revisa los logs del servidor.',
                    linkType: ctx.linkType,
                    erpId,
                    source,
                };
            }
            return {
                success: true,
                count: syncCount,
                linkType: ctx.linkType,
                erpId,
                source,
            };
        }
        catch (error) {
            logger.error('Error general en sincronización de catálogo:', error);
            return { success: false, count: 0, error: error.message };
        }
    }
    static async processImages(images) {
        const processed = [];
        for (const img of images) {
            const imgData = img;
            if (!imgData)
                continue;
            const urlOrBase64 = imgData.preview || imgData.url || imgData.src;
            if (!urlOrBase64)
                continue;
            try {
                if (urlOrBase64.startsWith('data:image')) {
                    const base64Data = urlOrBase64.split(';base64,').pop();
                    const buffer = Buffer.from(base64Data, 'base64');
                    const optimizedBuffer = await sharp(buffer)
                        .webp({ quality: 60 })
                        .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
                        .toBuffer();
                    const optimizedBase64 = `data:image/webp;base64,${optimizedBuffer.toString('base64')}`;
                    processed.push({ ...imgData, preview: optimizedBase64, url: optimizedBase64, original_type: 'webp_optimized' });
                }
                else {
                    processed.push({ ...imgData, preview: urlOrBase64, url: urlOrBase64 });
                }
            }
            catch (err) {
                logger.warn('Error optimizando imagen, usando original:', err);
                processed.push(imgData);
            }
        }
        return processed;
    }
    static mapFirestoreValue(value) {
        if (!value)
            return null;
        if (value.stringValue !== undefined)
            return value.stringValue;
        if (value.integerValue !== undefined)
            return parseInt(value.integerValue, 10);
        if (value.doubleValue !== undefined)
            return parseFloat(value.doubleValue);
        if (value.booleanValue !== undefined)
            return value.booleanValue;
        if (value.mapValue !== undefined) {
            const obj = {};
            for (const [k, v] of Object.entries(value.mapValue.fields || {})) {
                obj[k] = this.mapFirestoreValue(v);
            }
            return obj;
        }
        if (value.arrayValue !== undefined) {
            return (value.arrayValue.values || []).map((v) => this.mapFirestoreValue(v));
        }
        return null;
    }
}
//# sourceMappingURL=catalogSyncService.js.map