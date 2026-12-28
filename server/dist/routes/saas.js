import { Router } from 'express';
import { pool } from '../config/database.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import multer from 'multer';
import sharp from 'sharp';
import { authMiddleware } from '../middleware/auth.js';
import { SettingsModel } from '../models/Settings.js';
import { uploadFileToStorage, getSignedUrl, deleteFileFromStorage } from '../services/storageService.js';
/** Comma-separated Client IDs allowed as ID-token audience (web + legacy). */
const googleAudiences = (process.env.GOOGLE_CLIENT_ID || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
const googleClient = new OAuth2Client(googleAudiences[0]);
const router = Router();
const getJwtSecret = () => process.env.JWT_SECRET || 'fallback_secret_for_dev_only_change_this';
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
async function resolveStoredPhotoUrl(stored) {
    const raw = String(stored || '').trim();
    if (!raw)
        return null;
    if (raw.startsWith('http'))
        return raw;
    return (await getSignedUrl(raw)) || null;
}
// REGISTRO DE USUARIO GLOBAL
router.post('/register', async (req, res) => {
    const { email, password, name, companyName, ruc, taxRegime, storeName, adminEmail, adminPassword, adminName } = req.body;
    if (!email || !password)
        return res.status(400).json({ error: 'Email y contraseña requeridos' });
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const passwordHash = await bcrypt.hash(password, 10);
        // 1. Crear empresa
        const finalCompanyName = companyName || `Empresa de ${name || email.split('@')[0]}`;
        const companyRes = await client.query(`INSERT INTO companies (name, status) VALUES ($1, 'active') RETURNING id`, [finalCompanyName]);
        const companyId = companyRes.rows[0].id;
        // 2. Crear usuario dueño
        const userResult = await client.query(`INSERT INTO system_users (email, password_hash, name, role, company_id, activo) VALUES ($1, $2, $3, 'owner', $4, true) RETURNING id, email, role, name, photo_url, company_id`, [email, passwordHash, name || email.split('@')[0], companyId]);
        const user = userResult.rows[0];
        // 3. Si se proporciona información del administrador y de la tienda, crear el administrador de la tienda en PostgreSQL
        let adminUser = null;
        const storeId = 'PRINCIPAL'; // ID de la tienda principal por defecto
        if (adminEmail && adminPassword) {
            const adminHash = await bcrypt.hash(adminPassword, 10);
            const finalAdminEmail = adminEmail.includes('@') && adminEmail.includes('.')
                ? adminEmail.toLowerCase().trim()
                : `${adminEmail.replace(/@/g, '_').toLowerCase().trim()}@virtual-erp.pe`;
            const adminRes = await client.query(`INSERT INTO system_users (email, password_hash, name, role, company_id, activo, tienda_id) VALUES ($1, $2, $3, 'admin', $4, true, $5) RETURNING id, email, role, name, photo_url, company_id, tienda_id`, [finalAdminEmail, adminHash, adminName || 'Administrador de ' + (storeName || 'Tienda'), companyId, storeId]);
            adminUser = adminRes.rows[0];
        }
        // 4. Obtener datos de la empresa para la respuesta
        const compDataRes = await client.query('SELECT * FROM companies WHERE id = $1', [companyId]);
        const company = compDataRes.rows[0];
        await client.query('COMMIT');
        const token = jwt.sign({ user_id: user.id, role: user.role, company_id: user.company_id }, getJwtSecret(), { expiresIn: '30d' });
        res.status(201).json({ message: 'Usuario registrado', token, user, company, adminUser, storeId });
    }
    catch (error) {
        console.error('[SaaS Register Error]:', error);
        await client.query('ROLLBACK');
        res.status(500).json({ error: 'Error al registrar usuario: ' + error.message });
    }
    finally {
        client.release();
    }
});
// CLIENT ID PÚBLICO DE GOOGLE (para el botón "Continuar con Google" en el login)
router.get('/google-config', (_req, res) => {
    res.json({ clientId: googleAudiences[0] || null });
});
// GOOGLE LOGIN / REGISTER GLOBAL
router.post('/google-login', async (req, res) => {
    const { credential } = req.body;
    if (!credential)
        return res.status(400).json({ error: 'Credential is required' });
    try {
        if (!googleAudiences.length) {
            return res.status(500).json({ error: 'GOOGLE_CLIENT_ID no configurado' });
        }
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: googleAudiences.length === 1 ? googleAudiences[0] : googleAudiences,
        });
        const payload = ticket.getPayload();
        if (!payload || !payload.email)
            return res.status(400).json({ error: 'Invalid token' });
        const { email, name, sub: google_id, picture } = payload;
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            let userRes = await client.query(`SELECT * FROM system_users WHERE google_id = $1 OR email = $2`, [google_id, email]);
            let user = userRes.rows[0];
            if (!user) {
                // 1. Crear la empresa primero
                const companyRes = await client.query(`INSERT INTO companies (name, status, has_paid) VALUES ($1, 'active', false) RETURNING id`, [`Empresa de ${name || email.split('@')[0]}`]);
                const companyId = companyRes.rows[0].id;
                // 2. Crear el usuario vinculado a esa empresa
                const newUserRes = await client.query(`INSERT INTO system_users (email, google_id, name, role, photo_url, company_id) VALUES ($1, $2, $3, 'owner', $4, $5) RETURNING id, email, role, name, photo_url, company_id`, [email, google_id, name, picture, companyId]);
                user = newUserRes.rows[0];
            }
            else if (!user.google_id) {
                await client.query(`UPDATE system_users SET google_id = $1, photo_url = COALESCE(photo_url, $2) WHERE id = $3`, [google_id, picture, user.id]);
                user.google_id = google_id;
                user.photo_url = user.photo_url || picture;
            }
            // Fetch company
            let company = null;
            if (user.company_id) {
                const compRes = await client.query('SELECT * FROM companies WHERE id = $1', [user.company_id]);
                company = compRes.rows[0];
            }
            await client.query('COMMIT');
            const token = jwt.sign({ user_id: user.id, role: user.role, company_id: user.company_id }, getJwtSecret(), { expiresIn: '30d' });
            const photo_url = (await resolveStoredPhotoUrl(user.photo_url)) || picture || null;
            res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role, photo_url, company_id: user.company_id }, company });
        }
        catch (err) {
            console.error('[SaaS Google Login Error]:', err);
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
    catch (error) {
        console.error('[SaaS Auth Failure]:', error);
        res.status(500).json({ error: error.message || 'Auth failed' });
    }
});
// LOGIN ESTÁNDAR GLOBAL
router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password)
        return res.status(400).json({ error: 'Email y contraseña requeridos' });
    try {
        const result = await pool.query(`SELECT * FROM system_users WHERE email = $1`, [email.trim()]);
        if (result.rowCount === 0)
            return res.status(401).json({ error: 'Credenciales inválidas' });
        const user = result.rows[0];
        // Google-only accounts have null password_hash; bcrypt.compare throws on null/undefined.
        if (!user.password_hash) {
            return res.status(401).json({
                error: 'Esta cuenta usa Google. Inicia sesión con Google o establece una contraseña.',
            });
        }
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch)
            return res.status(401).json({ error: 'Credenciales inválidas' });
        // Fetch company
        let company = null;
        if (user.company_id) {
            const compRes = await pool.query('SELECT * FROM companies WHERE id = $1', [user.company_id]);
            company = compRes.rows[0];
        }
        const token = jwt.sign({ user_id: user.id, role: user.role, company_id: user.company_id }, getJwtSecret(), { expiresIn: '30d' });
        const photo_url = await resolveStoredPhotoUrl(user.photo_url);
        res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role, photo_url, company_id: user.company_id }, company });
    }
    catch (error) {
        console.error('[SaaS Login Error]:', error);
        res.status(500).json({ error: 'Error interno' });
    }
});
// ACTUALIZAR FOTO PERFIL
router.post('/profile/photo', upload.single('photo'), async (req, res) => {
    const { userId, photoBase64 } = req.body;
    if (!userId)
        return res.status(400).json({ error: 'Missing userId' });
    if (!req.file && !photoBase64)
        return res.status(400).json({ error: 'Missing photo file or base64 data' });
    try {
        let uploadBuffer;
        if (req.file?.buffer) {
            uploadBuffer = req.file.buffer;
        }
        else {
            const base64 = String(photoBase64).replace(/^data:image\/\w+;base64,/, '');
            uploadBuffer = Buffer.from(base64, 'base64');
        }
        try {
            uploadBuffer = await sharp(uploadBuffer).rotate().jpeg({ quality: 90, mozjpeg: true }).toBuffer();
        }
        catch {
            /* subir original si sharp falla */
        }
        const { destination } = await uploadFileToStorage({ buffer: uploadBuffer, originalname: `${userId}.jpg`, mimetype: 'image/jpeg' }, 'image', 'slot-1');
        const photoUrl = await getSignedUrl(destination);
        if (!photoUrl)
            return res.status(500).json({ error: 'No se pudo generar URL de la foto' });
        await pool.query('UPDATE system_users SET photo_url = $1, photo_delete_url = $2, updated_at = NOW() WHERE id = $3', [destination, null, userId]);
        res.json({ photoUrl, media_path: destination });
    }
    catch (error) {
        console.error('Profile photo upload error:', error?.message || error);
        res.status(500).json({ error: error.message || 'Error al subir foto' });
    }
});
// BORRAR FOTO PERFIL
router.post('/profile/photo/delete', async (req, res) => {
    const { userId } = req.body;
    if (!userId)
        return res.status(400).json({ error: 'Missing userId' });
    try {
        const userRes = await pool.query('SELECT photo_url FROM system_users WHERE id = $1', [userId]);
        const stored = String(userRes.rows[0]?.photo_url || '').trim();
        if (stored && !stored.startsWith('http')) {
            await deleteFileFromStorage(stored);
        }
        await pool.query('UPDATE system_users SET photo_url = NULL, photo_delete_url = NULL WHERE id = $1', [userId]);
        res.json({ success: true, message: 'Photo deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// ACTUALIZAR URL DE FOTO (Desde Frontend)
router.post('/profile/photo/url', async (req, res) => {
    const { userId, photoUrl } = req.body;
    if (!userId)
        return res.status(400).json({ error: 'Missing userId' });
    try {
        const finalUrl = photoUrl === 'REMOVE' ? null : photoUrl;
        await pool.query('UPDATE system_users SET photo_url = $1, updated_at = NOW() WHERE id = $2', [finalUrl, userId]);
        res.json({ success: true, photoUrl: finalUrl });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// OBTENER NOMBRE DE EMPRESA POR ID (Postgres CRM o Firestore Iconos)
router.get('/company-info/:id', authMiddleware, async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('SELECT name FROM companies WHERE id = $1 OR iconos_company_id = $1', [id]);
        if (result.rowCount && result.rowCount > 0) {
            return res.json({ name: result.rows[0].name, source: 'crm' });
        }
        const apiKey = process.env.FIREBASE_API_KEY || 'AIzaSyAlQCzvqYRwaRcuJu1LelE2fAfak6dNjDA';
        const projectId = process.env.ERP_PROJECT_ID || 'cubic-9dfb1';
        const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/companies/${encodeURIComponent(id)}?key=${apiKey}`;
        try {
            const { default: axios } = await import('axios');
            const fr = await axios.get(url);
            const fields = fr.data?.fields || {};
            const name = fields.nombre?.stringValue ||
                fields.name?.stringValue ||
                fields.razonSocial?.stringValue ||
                fields.displayName?.stringValue ||
                '';
            if (name)
                return res.json({ name, source: 'firestore-companies' });
        }
        catch {
            // not in firestore companies
        }
        return res.status(404).json({ error: 'Empresa no encontrada' });
    }
    catch (error) {
        res.status(500).json({ error: 'Error al buscar la empresa' });
    }
});
const FIREBASE_API_KEY_DEFAULT = process.env.FIREBASE_API_KEY || 'AIzaSyAlQCzvqYRwaRcuJu1LelE2fAfak6dNjDA';
const ERP_PROJECT_DEFAULT = process.env.ERP_PROJECT_ID || 'cubic-9dfb1';
const CONFUSABLE_ID_CHARS = new Set(['l', 'I', '1', 'i', '|']);
function isConfusableStoreId(a, b) {
    if (a === b)
        return true;
    if (a.length !== b.length)
        return false;
    let swaps = 0;
    for (let i = 0; i < a.length; i++) {
        if (a[i] === b[i])
            continue;
        if (CONFUSABLE_ID_CHARS.has(a[i]) && CONFUSABLE_ID_CHARS.has(b[i])) {
            swaps++;
            if (swaps > 3)
                return false;
            continue;
        }
        return false;
    }
    return swaps > 0;
}
function parseFirestoreTiendaDoc(doc, fallbackId) {
    const fields = doc?.fields || {};
    const docId = String(doc?.name || '').split('/').pop() || fallbackId;
    const name = fields.nombre?.stringValue ||
        fields.name?.stringValue ||
        fields.displayName?.stringValue ||
        fields.razonSocial?.stringValue ||
        docId;
    const parent = fields.companyId?.stringValue ||
        fields.empresaId?.stringValue ||
        fields.empresa_id?.stringValue ||
        fields.parentCompanyId?.stringValue ||
        '';
    return { id: docId, name, parentCompanyId: parent || null };
}
async function fetchFirestoreTiendaById(axios, projectId, apiKey, id) {
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/tiendas/${encodeURIComponent(id)}?key=${apiKey}`;
    const fr = await axios.get(url);
    return parseFirestoreTiendaDoc(fr.data, id);
}
async function findFirestoreTiendaFuzzy(axios, projectId, apiKey, requestedId) {
    const listUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/tiendas?pageSize=200&key=${apiKey}`;
    const list = await axios.get(listUrl);
    const docs = list.data?.documents || [];
    const exactCi = docs.find((doc) => {
        const docId = String(doc?.name || '').split('/').pop() || '';
        return docId.toLowerCase() === requestedId.toLowerCase();
    });
    if (exactCi)
        return parseFirestoreTiendaDoc(exactCi, requestedId);
    const fuzzy = docs.find((doc) => {
        const docId = String(doc?.name || '').split('/').pop() || '';
        return isConfusableStoreId(requestedId, docId);
    });
    return fuzzy ? parseFirestoreTiendaDoc(fuzzy, requestedId) : null;
}
/** ID de tienda Iconos (Firestore tiendas/{id}) — bot solo esa tienda */
router.get('/store-info/:id', authMiddleware, async (req, res) => {
    const { id } = req.params;
    const requestedId = String(id || '').trim();
    if (!requestedId || requestedId.length < 6) {
        return res.status(400).json({ error: 'ID de tienda inválido' });
    }
    try {
        const apiKey = FIREBASE_API_KEY_DEFAULT;
        const projectId = ERP_PROJECT_DEFAULT;
        const { default: axios } = await import('axios');
        let store = null;
        try {
            store = await fetchFirestoreTiendaById(axios, projectId, apiKey, requestedId);
        }
        catch (error) {
            if (error?.response?.status !== 404)
                throw error;
            store = await findFirestoreTiendaFuzzy(axios, projectId, apiKey, requestedId);
            if (!store) {
                return res.status(404).json({
                    error: 'Tienda no encontrada. Revisa que el ID sea exacto (la letra I y la L se confunden al copiar).',
                });
            }
        }
        res.json({
            id: store.id,
            name: store.name,
            parentCompanyId: store.parentCompanyId,
            resolvedId: store.id !== requestedId ? store.id : undefined,
            source: 'firestore-tiendas',
        });
    }
    catch (error) {
        console.error('[store-info]', error?.message || error);
        res.status(500).json({ error: 'Error al buscar la tienda' });
    }
});
// UPGRADE DE PLAN (ACTIVACIÓN DE ECOSISTEMA)
router.post('/upgrade', authMiddleware, async (req, res) => {
    const { ia_plan, plan_type, storage_limit_mb, message_limit, user_limit } = req.body;
    const companyId = req.user?.company_id;
    if (!companyId)
        return res.status(400).json({ error: 'Usuario no asociado a una empresa' });
    try {
        await pool.query(`UPDATE companies 
       SET ia_plan = $1, 
           plan_type = $2, 
           storage_limit_mb = $3, 
           message_limit = $4, 
           user_limit = $5,
           has_paid = true,
           updated_at = NOW()
       WHERE id = $6`, [ia_plan, plan_type, storage_limit_mb, message_limit, user_limit, companyId]);
        res.json({ success: true });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// ACTUALIZAR DATOS DE EMPRESA ICONOS (ONBOARDING)
router.post('/setup-company', authMiddleware, async (req, res) => {
    const { iconos_company_id, iconos_company_name } = req.body;
    const companyId = req.user?.company_id;
    if (!companyId)
        return res.status(400).json({ error: 'Usuario no asociado a una empresa' });
    if (!iconos_company_id || !iconos_company_name) {
        return res.status(400).json({ error: 'El ID de la empresa y el nombre son obligatorios' });
    }
    try {
        const erpId = String(iconos_company_id).trim();
        const erpName = String(iconos_company_name).trim();
        const slotId = req.slotId || 'slot-1';
        await pool.query(`UPDATE companies 
       SET iconos_company_id = $1,
           iconos_company_name = $2, 
           onboarding_completed = true,
           updated_at = NOW()
       WHERE id = $3`, [erpId, erpName, companyId]);
        // PIX / catálogo leen erp_company_id desde settings — mantener en sync con CompanySetup
        await SettingsModel.set('erp_company_id', erpId, 'ID de Empresa ERP Iconos', companyId, slotId);
        res.json({ success: true, message: 'Configuración completada' });
    }
    catch (error) {
        console.error('[Setup Company Error]:', error?.message || error);
        res.status(500).json({
            error: error?.message?.includes('uuid')
                ? 'El ID de tienda no se pudo guardar. Contacta soporte (columna UUID).'
                : 'Error al guardar la configuración de Iconos',
        });
    }
});
// OBTENER DATOS DEL USUARIO Y EMPRESA ACTUAL (con consumo real)
router.get('/me', authMiddleware, async (req, res) => {
    const userId = req.user?.user_id;
    if (!userId)
        return res.status(401).json({ error: 'No autorizado' });
    try {
        const userRes = await pool.query('SELECT id, email, name, role, photo_url, company_id FROM system_users WHERE id = $1', [userId]);
        if (userRes.rowCount === 0)
            return res.status(404).json({ error: 'Usuario no encontrado' });
        const user = userRes.rows[0];
        user.photo_url = await resolveStoredPhotoUrl(user.photo_url);
        let company = null;
        if (user.company_id) {
            const slotId = String(req.slotId || req.headers['x-slot-id'] || 'slot-1');
            const compRes = await pool.query('SELECT * FROM companies WHERE id = $1', [user.company_id]);
            company = compRes.rows[0] || null;
            if (company) {
                // Consumo real: almacenamiento (MB) + mensajes del mes + colaboradores
                try {
                    const usageRes = await pool.query(`SELECT
               COALESCE(SUM(m.file_size) FILTER (
                 WHERE COALESCE(m.is_deleted, false) = false
                   AND COALESCE(m.file_size, 0) > 0
               ), 0)::bigint AS storage_bytes,
               COUNT(*) FILTER (
                 WHERE COALESCE(m.is_deleted, false) = false
                   AND m.sender IN ('bot', 'human')
                   AND (m.timestamp AT TIME ZONE 'America/Lima') >= date_trunc('month', (now() AT TIME ZONE 'America/Lima'))
                   AND (m.timestamp AT TIME ZONE 'America/Lima') <  date_trunc('month', (now() AT TIME ZONE 'America/Lima')) + interval '1 month'
               )::int AS messages_sent_month
             FROM messages m
             WHERE m.company_id = $1`, [user.company_id]);
                    const storageBytes = Number(usageRes.rows[0]?.storage_bytes || 0);
                    const messagesSent = Number(usageRes.rows[0]?.messages_sent_month || 0);
                    company.storage_used_mb = Math.round((storageBytes / (1024 * 1024)) * 10) / 10;
                    company.messages_sent = messagesSent;
                }
                catch (usageErr) {
                    console.error('[saas/me usage]', usageErr?.message || usageErr);
                    company.storage_used_mb = Number(company.storage_used_mb || 0);
                    company.messages_sent = Number(company.messages_sent || 0);
                }
                try {
                    const usersRes = await pool.query(`SELECT COUNT(*)::int AS c
             FROM system_users
             WHERE company_id = $1
               AND COALESCE(activo, true) = true`, [user.company_id]);
                    company.user_count = Number(usersRes.rows[0]?.c || 1);
                }
                catch {
                    try {
                        const usersRes2 = await pool.query(`SELECT COUNT(*)::int AS c FROM system_users WHERE company_id = $1`, [user.company_id]);
                        company.user_count = Number(usersRes2.rows[0]?.c || 1);
                    }
                    catch {
                        company.user_count = Number(company.user_count || 1);
                    }
                }
            }
        }
        res.json({ user, company });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// PURGAR EMPRESA Y TODAS SUS CUENTAS VINCULADAS EN POSTGRESQL (NEON)
router.delete('/company/purge/:id', async (req, res) => {
    const { id } = req.params;
    if (!id)
        return res.status(400).json({ error: 'ID de empresa requerido' });
    try {
        // Al eliminar la empresa, ON DELETE CASCADE elimina automáticamente todos los usuarios (system_users) y configuraciones vinculadas.
        const result = await pool.query('DELETE FROM companies WHERE id = $1', [id]);
        res.json({
            success: true,
            message: 'Empresa y todas sus cuentas asociadas eliminadas de PostgreSQL.',
            rowCount: result.rowCount
        });
    }
    catch (error) {
        console.error('[Purge Company Error]:', error);
        res.status(500).json({ error: 'Error al purgar la empresa de PostgreSQL: ' + error.message });
    }
});
export default router;
//# sourceMappingURL=saas.js.map