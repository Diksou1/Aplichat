// @ts-nocheck
/**
 * Arquitectura Maestra BOT CRM — texto plano (preguntas).
 * Buffer 15s → PIX Firebase → Memoria PIX 24h (RAW) → Pulidor → Splitter → WhatsApp
 * No procesa pedidos por lista (Pedido — … / • ítem xN / Total).
 */
import axios from 'axios';
import { query } from '../config/database.js';
import { SettingsModel } from '../models/Settings.js';
import { MessageModel } from '../models/Message.js';
import { logger } from '../utils/logger.js';

const BUFFER_MS = 15_000;
const SPLIT_DELAY_MS = 1_800;
const MEMORY_HOURS = 24;
const DEFAULT_API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyAlQCzvqYRwaRcuJu1LelE2fAfak6dNjDA';
const DEFAULT_PROJECT = process.env.FIREBASE_PROJECT_ID || 'cubic-9dfb1';

const buffers = new Map();
let tableReady = null;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/** Pedido de catálogo público: lo atiende catalogOrderService, no esta rama. */
export function isCatalogListMessage(text) {
  let raw = String(text || '').trim();
  if (!raw) return false;
  raw = raw.replace(/^Pedido\s*(?:[—\-]|\.{1,3}|\?)\s*/im, 'Pedido — ');
  raw = raw.replace(/\n\s*(?:[•\-\*⚡]|\.{1,3}|\?)\s*/g, '\n• ');
  if (!/^Pedido\s*—\s*.+/im.test(raw)) return false;
  if (!/^Total:\s*S\/\s*[\d.,]+/im.test(raw)) return false;
  return /(?:^|\n)[•\-\*⚡]\s*.+\s+x\d+\s*[—\-].*S\//im.test(raw);
}

function tokenize(text) {
  return normalize(text)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP.has(w));
}

const STOP = new Set([
  'que', 'qué', 'cual', 'cuál', 'como', 'cómo', 'cuanto', 'cuánto', 'cuesta',
  'vale', 'tiene', 'tienen', 'hay', 'hola', 'buenas', 'buenos', 'dias', 'tardes',
  'noches', 'por', 'para', 'una', 'uno', 'unos', 'unas', 'del', 'las', 'los',
  'con', 'sin', 'este', 'esta', 'esto', 'me', 'te', 'se', 'el', 'la', 'de',
  'en', 'un', 'al', 'lo', 'mi', 'tu', 'su', 'mas', 'más', 'muy', 'ya', 'si',
  'quiero', 'quisiera', 'puedo', 'tiene', 'tienen', 'hay', 'disponible',
]);

function mapFs(v) {
  if (v == null || typeof v !== 'object') return null;
  if (v.stringValue != null) return v.stringValue;
  if (v.integerValue != null) return Number(v.integerValue);
  if (v.doubleValue != null) return Number(v.doubleValue);
  if (v.booleanValue != null) return v.booleanValue;
  if (v.mapValue?.fields) {
    const out = {};
    for (const [k, val] of Object.entries(v.mapValue.fields)) out[k] = mapFs(val);
    return out;
  }
  if (v.arrayValue?.values) return v.arrayValue.values.map(mapFs);
  return null;
}

function money(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return null;
  return v;
}

function asCategory(v) {
  if (v == null || v === '') return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v).trim();
  if (Array.isArray(v)) return asCategory(v[0]);
  if (typeof v === 'object') {
    return String(v.nombre || v.name || v.label || v.titulo || v.id || '').trim();
  }
  return '';
}

function inferCategoryFromName(name) {
  const n = normalize(name);
  if (/anticucho|lomo|parrill|brocheta|chorizo|churrasco|bife|costilla|asado|mollej/.test(n)) {
    return 'PARRILLA';
  }
  if (/jugo|chicha|gaseosa|cerveza|bebida|mojito|refresco|limonada/.test(n)) return 'BEBIDAS';
  if (/postre|helado|torta|mazamorra|arroz con leche/.test(n)) return 'POSTRES';
  if (/sopa|caldo|chupe/.test(n)) return 'CALDOS';
  return '';
}

function productFromFields(id, fields) {
  const f = fields || {};
  const pick = (...keys) => {
    for (const k of keys) {
      if (f[k] != null) {
        const v = mapFs(f[k]);
        if (v != null && v !== '') return v;
      }
    }
    return null;
  };
  const name = String(pick('nombre', 'name', 'titulo', 'title') || '').trim();
  if (!name) return null;
  const price = money(pick('precioVenta', 'precio', 'price', 'precioUnitario', 'precio_venta'));
  const stock = money(pick('stock', 'cantidad', 'qty', 'existencia'));
  const sizes = pick('tallas', 'sizes', 'size') || [];
  const colors = pick('colores', 'colors', 'color') || [];
  const variants = pick('presentaciones', 'variations', 'variantes') || [];
  const storeId = pick('tiendaId', 'storeId', 'locationId');
  const category = asCategory(pick('categoria', 'category', 'tipo', 'rubro', 'grupo')) || inferCategoryFromName(name);
  return {
    id,
    name,
    price,
    stock: stock == null ? null : stock,
    category,
    sizes: Array.isArray(sizes) ? sizes : sizes ? [sizes] : [],
    colors: Array.isArray(colors) ? colors : colors ? [colors] : [],
    variants: Array.isArray(variants) ? variants : [],
    storeId: storeId ? String(storeId) : '',
  };
}

function formatProductLine(p) {
  const bits = [p.name];
  if (p.price != null) bits.push('S/ ' + Number(p.price).toFixed(2));
  if (p.stock != null) {
    bits.push(p.stock > 0 ? 'stock ' + p.stock : 'stock 0');
  }
  const colors = (p.colors || []).map((c) => (typeof c === 'object' ? c.nombre || c.name || JSON.stringify(c) : c)).filter(Boolean);
  const sizes = (p.sizes || []).map((s) => (typeof s === 'object' ? s.nombre || s.name || JSON.stringify(s) : s)).filter(Boolean);
  if (colors.length) bits.push('colores: ' + colors.join(', '));
  if (sizes.length) bits.push('tallas: ' + sizes.join(', '));
  if (Array.isArray(p.variants) && p.variants.length) {
    const vs = p.variants.slice(0, 6).map((v) => {
      if (typeof v !== 'object') return String(v);
      const n = v.presentacion || v.nombre || v.name || '';
      const pr = v.precioVenta ?? v.precio ?? v.precioUnitario;
      const q = v.cantidad ?? v.stock;
      return [n, pr != null ? 'S/ ' + Number(pr).toFixed(2) : '', q != null ? 'cant ' + q : ''].filter(Boolean).join(' ');
    });
    if (vs.length) bits.push('presentaciones: ' + vs.join(' | '));
  }
  return '- ' + bits.join(' · ');
}

function scoreProduct(p, tokens) {
  const n = normalize(p.name);
  let score = 0;
  for (const t of tokens) {
    if (n.includes(t)) score += t.length >= 5 ? 3 : 2;
  }
  return score;
}

async function ensureMemoryTable() {
  if (tableReady) return tableReady;
  tableReady = query(
    `CREATE TABLE IF NOT EXISTS pix_short_term_memory (
       id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
       user_id TEXT NOT NULL,
       company_id TEXT,
       contact_name TEXT,
       user_message TEXT,
       pix_raw TEXT,
       created_at TIMESTAMPTZ DEFAULT NOW(),
       expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours')
     )`
  )
    .then(() =>
      query(
        `CREATE INDEX IF NOT EXISTS pix_stm_user_exp
         ON pix_short_term_memory (user_id, expires_at)`
      )
    )
    .catch((err) => {
      logger.warn('PIX MAESTRA: no se pudo crear pix_short_term_memory', err?.message || err);
    });
  return tableReady;
}

async function saveRawMemory(opts) {
  try {
    await ensureMemoryTable();
    await query(
      `INSERT INTO pix_short_term_memory
         (user_id, company_id, contact_name, user_message, pix_raw, expires_at)
       VALUES ($1, $2, $3, $4, $5, NOW() + INTERVAL '${MEMORY_HOURS} hours')`,
      [
        String(opts.userId),
        opts.companyId || null,
        opts.contactName || null,
        String(opts.userMessage || '').slice(0, 4000),
        String(opts.pixRaw || '').slice(0, 12000),
      ]
    );
  } catch (err) {
    logger.warn('PIX MAESTRA: memoria 24h no guardada', err?.message || err);
  }
}

async function loadRawMemory(userId) {
  try {
    await ensureMemoryTable();
    const res = await query(
      `SELECT user_message, pix_raw, created_at
         FROM pix_short_term_memory
        WHERE user_id = $1 AND expires_at > NOW()
        ORDER BY created_at DESC
        LIMIT 3`,
      [String(userId)]
    );
    return (res.rows || [])
      .map((r) => {
        const when = r.created_at ? new Date(r.created_at).toISOString() : '';
        return `[${when}]\nQ: ${r.user_message}\nRAW:\n${r.pix_raw}`;
      })
      .join('\n---\n');
  } catch {
    return '';
  }
}

async function resolveErpId(companyId, slotId) {
  if (!companyId) return null;
  try {
    const configured = await SettingsModel.get('erp_company_id', companyId, slotId || 'slot-1');
    if (configured) return String(configured).trim();
  } catch {
    /* ignore */
  }
  try {
    const res = await query('SELECT iconos_company_id FROM companies WHERE id = $1 LIMIT 1', [companyId]);
    const iconos = res.rows[0]?.iconos_company_id;
    if (iconos) return String(iconos).trim();
  } catch {
    /* ignore */
  }
  return String(companyId);
}

async function firebaseConfig(companyId, slotId) {
  let apiKey = DEFAULT_API_KEY;
  let projectId = DEFAULT_PROJECT;
  try {
    apiKey = (await SettingsModel.get('firebase_api_key', companyId, slotId)) || apiKey;
    projectId = (await SettingsModel.get('erp_project_id', companyId, slotId)) || projectId;
  } catch {
    /* defaults */
  }
  return { apiKey, projectId };
}

async function fetchCollection(projectId, apiKey, path) {
  const out = [];
  let pageToken = '';
  for (let i = 0; i < 8; i++) {
    const url =
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${path}` +
      `?key=${apiKey}&pageSize=100` +
      (pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '');
    const res = await axios.get(url, { timeout: 15000, validateStatus: () => true });
    if (res.status >= 300) break;
    for (const doc of res.data?.documents || []) {
      const id = String(doc.name || '').split('/').pop();
      const p = productFromFields(id, doc.fields);
      if (p) out.push(p);
    }
    pageToken = res.data?.nextPageToken || '';
    if (!pageToken) break;
  }
  return out;
}

async function fetchStockMap(projectId, apiKey, erpId) {
  const stockMap = {};
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery?key=${apiKey}`;
    const res = await axios.post(
      url,
      {
        structuredQuery: {
          from: [{ collectionId: 'stock_almacen' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'companyId' },
              op: 'EQUAL',
              value: { stringValue: erpId },
            },
          },
        },
      },
      { timeout: 15000, validateStatus: () => true }
    );
    if (!Array.isArray(res.data)) return stockMap;
    for (const item of res.data) {
      const f = item.document?.fields;
      if (!f) continue;
      const pId = mapFs(f.productoId);
      const qty = Number(mapFs(f.cantidad) || 0);
      if (pId) stockMap[pId] = (stockMap[pId] || 0) + qty;
    }
  } catch (err) {
    logger.warn('PIX MAESTRA: stock_almacen', err?.message || err);
  }
  return stockMap;
}

async function fetchFirebaseProducts(companyId, slotId) {
  const erpId = await resolveErpId(companyId, slotId);
  if (!erpId) return [];
  const { apiKey, projectId } = await firebaseConfig(companyId, slotId);
  const paths = [
    `companies/${encodeURIComponent(erpId)}/products`,
    `companies/${encodeURIComponent(erpId)}/inventory/products`,
  ];
  if (String(companyId) && String(companyId) !== String(erpId)) {
    paths.push(`companies/${encodeURIComponent(companyId)}/products`);
  }
  let products = [];
  for (const p of paths) {
    try {
      const batch = await fetchCollection(projectId, apiKey, p);
      if (batch.length) {
        products = batch;
        break;
      }
    } catch (err) {
      logger.warn('PIX MAESTRA: firestore ' + p, err?.message || err);
    }
  }
  if (!products.length) return [];
  const stockMap = await fetchStockMap(projectId, apiKey, erpId);
  let catDocs = [];
  try {
    catDocs = await fetchCollection(projectId, apiKey, `companies/${encodeURIComponent(erpId)}/categorias`);
  } catch {
    catDocs = [];
  }
  return products.map((p) => {
    const next = stockMap[p.id] != null ? { ...p, stock: stockMap[p.id] } : { ...p };
    if (!next.category && catDocs.length === 1 && catDocs[0].name) {
      next.category = catDocs[0].name;
    }
    if (!next.category) next.category = inferCategoryFromName(next.name);
    return next;
  });
}

async function fetchNeonProducts(companyId) {
  if (!companyId) return [];
  try {
    const res = await query(
      `SELECT id, name, price, stock, category, variations, sizes, colors
         FROM products WHERE company_id = $1 ORDER BY name ASC LIMIT 200`,
      [companyId]
    );
    return (res.rows || []).map((r) => ({
      id: r.id,
      name: r.name,
      price: money(r.price),
      stock: money(r.stock),
      category: String(r.category || '').trim() || inferCategoryFromName(r.name),
      variants: Array.isArray(r.variations) ? r.variations : [],
      sizes: Array.isArray(r.sizes) ? r.sizes : [],
      colors: Array.isArray(r.colors) ? r.colors : [],
      storeId: '',
    }));
  } catch {
    return [];
  }
}

function splitKeys(...groups) {
  return groups
    .flat()
    .join(' ')
    .split(/[\s,]+/)
    .map((k) => k.trim())
    .filter(Boolean);
}

const AI_KEYS = {
  groq: splitKeys(process.env.GROQ_API_KEYS, process.env.GROQ_API_KEY),
  openrouter: splitKeys(process.env.OPENROUTER_API_KEYS),
  gemini: splitKeys(process.env.GEMINI_API_KEYS, process.env.GEMINI_API_KEY),
};

const CHAT_PROVIDERS = [
  {
    name: 'groq',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    keys: AI_KEYS.groq,
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
  },
  {
    name: 'openrouter',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    keys: AI_KEYS.openrouter,
    models: ['meta-llama/llama-3.3-70b-instruct:free'],
  },
  {
    name: 'gemini-openai',
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    keys: AI_KEYS.gemini,
    models: ['gemini-2.0-flash', 'gemini-2.0-flash-lite'],
  },
];

async function completeChat(opts) {
  const errors = [];
  for (const provider of CHAT_PROVIDERS.filter((p) => p.keys.length)) {
    for (const key of provider.keys) {
      for (const model of provider.models) {
        try {
          const headers = {
            Authorization: 'Bearer ' + key,
            'Content-Type': 'application/json',
          };
          if (provider.name === 'openrouter') {
            headers['HTTP-Referer'] = 'https://apli-app.com';
            headers['X-Title'] = 'Apli PIX';
          }
          const body = {
            model,
            messages: opts.messages,
            temperature: opts.temperature ?? 0.3,
            max_tokens: opts.max_tokens ?? 500,
          };
          if (opts.json) body.response_format = { type: 'json_object' };
          const res = await fetch(provider.url, {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
          });
          if (!res.ok) {
            errors.push(provider.name + '/' + model + ':' + res.status);
            continue;
          }
          const data = await res.json();
          const text = data?.choices?.[0]?.message?.content;
          if (text) return { text };
        } catch (e) {
          errors.push(provider.name + '/' + model + ':' + ((e && e.message) || 'fail'));
        }
      }
    }
  }
  throw new Error('completeChat failed: ' + errors.slice(0, 6).join('; '));
}

function friendlyCategory(cat) {
  const raw = String(cat || '').trim();
  if (!raw) return '';
  const n = normalize(raw);
  if (/parrill/.test(n)) return 'parrillas';
  if (/bebida/.test(n)) return 'bebidas';
  if (/entrada/.test(n)) return 'entradas';
  if (/postre/.test(n)) return 'postres';
  if (/guarnic/.test(n)) return 'guarniciones';
  if (/caldo|sopa/.test(n)) return 'caldos';
  if (/pollo/.test(n)) return 'pollos';
  if (/pescado|marisco/.test(n)) return 'pescados';
  return raw.toLowerCase();
}

function uniqueCategories(products) {
  const map = new Map();
  for (const p of products || []) {
    const label = friendlyCategory(p.category);
    if (!label) continue;
    const key = normalize(label);
    if (!map.has(key)) map.set(key, label);
  }
  return [...map.values()];
}

function isPureGreeting(text) {
  const t = normalize(text).replace(/[?!.,]+/g, '').replace(/\s+/g, ' ').trim();
  if (!t || t.length > 60) return false;
  if (/\b(precio|cuesta|vale|stock|lomo|anticucho|parrill|catalogo|pedido|comprar|venden|recomiend|comer)\b/.test(t)) {
    return false;
  }
  if (t.length <= 20 && /^buen/.test(t)) return true;
  return /^(hola|holaa+|ola|hi|hey|buenas|buenos dias|buen dia|buenas tardes|buenas noches|como estas|como esta|que tal|que hay de nuevo|saludos)(\s.*)?$/.test(t);
}

function isCatalogShortcut(text) {
  const t = normalize(text).replace(/[?!]+/g, '').trim();
  return /^(catalogo|catalog|menu|carta|productos)$/.test(t);
}

function wantsCatalogShare(text) {
  const t = normalize(text);
  return /\b(catalogo|pasame el catalogo|comparte.*catalogo|mandame el catalogo|el menu|la carta)\b/.test(t);
}

function isWhatDoYouHave(text) {
  const t = normalize(text);
  return (
    /\b(que tienen|que venden|q venden|que ofrecen|que hay|que productos|que comidas|que platos|a que se dedican|de que es|a que se dedica)\b/.test(t) ||
    /^(que hay|que tienes|que venden|que ofrecen|que venden)\??$/.test(t)
  );
}

function isRecommendIntent(text) {
  const t = normalize(text);
  return (
    /\b(recomiend|suger|aconsej|que como|que comer|para comer|de comer|que me pongo|que pido|que me pido|que me conviene|que me armo|antoja)\b/.test(t) ||
    /\bque me recom/.test(t)
  );
}

function matchCategory(products, text) {
  const t = normalize(text);
  if (!t) return null;
  for (const c of uniqueCategories(products)) {
    const cn = normalize(c);
    if (!cn) continue;
    const stem = cn.replace(/s$/, '');
    if (t.includes(cn) || t.includes(stem) || (stem.length >= 5 && t.includes(stem))) return c;
    if (/parrill/.test(cn) && /parrill/.test(t)) return c;
  }
  for (const p of products || []) {
    const cn = normalize(p.category);
    if (cn && cn.length >= 4 && t.includes(cn)) return friendlyCategory(p.category);
  }
  return null;
}

function namedProducts(products, text) {
  const tokens = tokenize(text);
  if (!tokens.length) return [];
  const ranked = (products || [])
    .map((p) => ({ p, score: scoreProduct(p, tokens) }))
    .filter((r) => r.score >= 2)
    .sort((a, b) => b.score - a.score);
  return ranked.map((r) => r.p).slice(0, 3);
}

function looksLikeNamedDish(text) {
  const t = normalize(text);
  if (t.length < 3) return false;
  if (isRecommendIntent(text) || isWhatDoYouHave(text) || isPureGreeting(text)) return false;
  return /\b(lomo|anticucho|pollo|arroz|sopa|caldo|chicha|jugo|mojito|pizza|hamburguesa|broaster|chaufa|ceviche|causa|papa|chorizo|alita)\b/.test(
    t
  );
}

function formatNamedPrice(p) {
  const price = p.price != null ? 'S/ ' + Number(p.price).toFixed(2) : '';
  const stock =
    p.stock == null ? '' : Number(p.stock) > 0 ? 'hay disponible' : 'por el momento no hay';
  return [p.name, price, stock].filter(Boolean).join(' — ');
}

function categoriesPitch(products) {
  const cats = uniqueCategories(products);
  if (!cats.length) {
    if ((products || []).length) return offerCategory(products, 'carta');
    return 'Dime qué se te antoja y te digo si lo tenemos. Si hay confusión, escríbeme catálogo y te lo paso.';
  }
  if (cats.length === 1) {
    return (
      'Tenemos variedad en ' +
      cats[0] +
      '. Si quieres te cuento qué hay en esa carta, o escríbeme catálogo y te lo comparto.'
    );
  }
  return (
    'Tenemos ' +
    cats.slice(0, 6).join(', ') +
    '. ¿De cuál te cuento o te paso el catálogo?'
  );
}

function offerCategory(products, category) {
  const key = normalize(category);
  let inCat = (products || []).filter((p) => normalize(friendlyCategory(p.category)) === key);
  if (!inCat.length && /parrill/.test(key)) {
    inCat = (products || []).filter((p) => inferCategoryFromName(p.name) === 'PARRILLA');
  }
  if (!inCat.length) inCat = products || [];
  const names = [...new Set(inCat.map((p) => p.name).filter(Boolean))];
  if (!names.length) {
    return 'Dime un plato y te confirmo si está en carta. Si hay confusión, escríbeme catálogo y te lo paso.';
  }
  const some = names.slice(0, 3);
  const extra = names.length > 3 ? ' y más' : '';
  const label = category || 'carta';
  return (
    'En ' +
    label +
    ' tenemos ' +
    some.join(', ') +
    extra +
    '. ¿Cuál te interesa y te digo el precio?'
  );
}

function unknownProductReply() {
  return 'Eso no lo tenemos en carta. Si hay confusión te comparto el catálogo: escríbeme catálogo.';
}

/** Si el pulidor se dispara y lista muchos precios, se descarta. */
function looksLikeCatalogDump(text, named) {
  const t = String(text || '');
  const priceHits = t.match(/S\/\s*[\d.,]+/g) || [];
  const allowed = Math.max(1, (named || []).length);
  if (priceHits.length > allowed) return true;
  const lines = t.split('\n').map((s) => s.trim()).filter(Boolean);
  if (lines.length >= 4 && priceHits.length >= 3) return true;
  return false;
}

function limaHour() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Lima',
    hour: 'numeric',
    hour12: false,
  }).formatToParts(new Date());
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
  return hour === 24 ? 0 : hour;
}

function greetingLine() {
  const hour = limaHour();
  if (hour >= 19 || hour < 5) return 'Buenas noches.';
  if (hour >= 12) return 'Buenas tardes.';
  return 'Buenos días.';
}

function isMostlyGreeting(text) {
  const parts = String(text || '')
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!parts.length) return false;
  return parts.every((p) => isPureGreeting(p));
}

function composeReply(products, userText) {
  const cat = matchCategory(products, userText);
  const named = namedProducts(products, userText);
  const namedStrong = named.filter((p) => scoreProduct(p, tokenize(userText)) >= 3);
  const cats = uniqueCategories(products);

  if (isMostlyGreeting(userText) && !isWhatDoYouHave(userText) && !isRecommendIntent(userText) && !namedStrong.length) {
    const pitch = categoriesPitch(products);
    return greetingLine() + ' ' + pitch;
  }

  if (wantsCatalogShare(userText) && !namedStrong.length) {
    return 'Claro. Escríbeme catálogo y te paso el enlace para que elijas con calma.';
  }

  if (namedStrong.length === 1 && !isRecommendIntent(userText) && !isWhatDoYouHave(userText)) {
    return formatNamedPrice(namedStrong[0]);
  }
  if (namedStrong.length > 1 && !isRecommendIntent(userText) && !isWhatDoYouHave(userText)) {
    return (
      'Tengo estas opciones:\n' +
      namedStrong.map(formatNamedPrice).join('\n') +
      '\n¿Cuál de esas te armo?'
    );
  }

  if (isRecommendIntent(userText)) {
    const use = cat || (cats.length === 1 ? cats[0] : cats.find((c) => /parrill/.test(normalize(c))) || cats[0] || 'parrillas');
    return offerCategory(products, use);
  }

  if (isWhatDoYouHave(userText)) {
    if (cats.length === 1) {
      return (
        'Tenemos variedad en ' +
        cats[0] +
        '. Si quieres te digo qué hay en esa carta, o escríbeme catálogo y te lo comparto.'
      );
    }
    return categoriesPitch(products);
  }

  if (cat) {
    return offerCategory(products, cat);
  }

  if (looksLikeNamedDish(userText) && !named.length) {
    return unknownProductReply();
  }

  return categoriesPitch(products);
}

function buildPixRaw(userText, products, memory, intentNote) {
  const cats = uniqueCategories(products);
  const named = namedProducts(products, userText);
  const lines = [
    'PIX RAW Firebase (NO enviar al cliente, NUNCA listar catálogo completo)',
    'Pregunta: ' + userText,
    'Intención: ' + (intentNote || ''),
    'Fecha: ' + new Date().toISOString(),
    'Categorías: ' + (cats.join(', ') || '(sin categoría)'),
  ];
  if (named.length) {
    lines.push('Coincidencias nombradas (máx 3):', ...named.map(formatProductLine));
  } else {
    lines.push('Coincidencias nombradas: ninguna');
  }
  if (memory) lines.push('', 'Memoria PIX 24h:', memory.slice(0, 1800));
  return lines.join('\n');
}

async function polish(draft, userText, history) {
  const system = `Eres el Pulidor de PIX para WhatsApp.
Te dan un BORRADOR ya seguro. Solo humanízalo.

REGLAS ESTRICTAS:
- NO agregues productos, precios ni stock que no estén en el borrador.
- NUNCA listes el catálogo completo ni varios precios si el borrador no los trae.
- Si el borrador habla de CATEGORÍAS, quédate en categorías (ej. parrillas). No bajes a nombres+precios.
- Si el borrador ofrece 2-3 nombres SIN precio, no pongas precios.
- NO uses "Pedido —" ni "Total: S/".
- No inventes. Corto, 1 a 3 frases. Español natural.`;
  const { text } = await completeChat({
    messages: [
      { role: 'system', content: system },
      {
        role: 'user',
        content:
          (history ? 'Historial reciente:\n' + history.slice(0, 800) + '\n\n' : '') +
          'Pregunta del cliente:\n' +
          userText +
          '\n\nBORRADOR SEGURO:\n' +
          draft,
      },
    ],
    temperature: 0.2,
    max_tokens: 220,
  });
  return String(text || '').trim();
}

async function splitForWhatsApp(polished, userText) {
  const clean = String(polished || '').trim();
  if (!clean) return [];
  if (clean.length <= 120 && !/\n\n/.test(clean)) return [clean];
  try {
    const { text } = await completeChat({
      messages: [
        {
          role: 'system',
          content:
            'Divide el mensaje en 1 a 4 burbujas cortas de WhatsApp. JSON: {"mensajes":["..."]}. 5 a 18 palabras por burbuja. No cambies números, precios ni nombres. No agregues Pedido — ni Total:. Conserva el sentido.',
        },
        { role: 'user', content: 'Pregunta: ' + userText + '\n\nMensaje:\n' + clean },
      ],
      temperature: 0.2,
      max_tokens: 400,
      json: true,
    });
    const parsed = JSON.parse(text);
    const msgs = Array.isArray(parsed.mensajes)
      ? parsed.mensajes.map((m) => String(m || '').trim()).filter(Boolean)
      : [];
    if (msgs.length) return msgs.slice(0, 4);
  } catch {
    /* fallback split */
  }
  return clean
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);
}

async function recentHistory(userId) {
  try {
    const res = await query(
      `SELECT sender, text FROM messages
        WHERE user_id = $1
        ORDER BY timestamp DESC LIMIT 8`,
      [userId]
    );
    return (res.rows || [])
      .reverse()
      .map((r) => `${r.sender === 'user' ? 'Cliente' : 'PIX'}: ${String(r.text || '').slice(0, 180)}`)
      .join('\n');
  } catch {
    return '';
  }
}

async function sendParts(user, companyId, slotId, parts) {
  let sendText;
  try {
    const { sendBotTextToUser } = await import('./channelOutboundService.js');
    sendText = (text) => sendBotTextToUser({ user, text, companyId, slotId });
  } catch {
    const { getWhatsAppService } = await import('./whatsappService.js');
    const wa = await getWhatsAppService(companyId, slotId);
    sendText = (text) => wa.sendTextMessage(user.phone, text);
  }
  for (let i = 0; i < parts.length; i++) {
    const text = parts[i];
    if (!text) continue;
    if (i > 0) await sleep(SPLIT_DELAY_MS);
    const messageId = await sendText(text);
    if (messageId) {
      await MessageModel.create({
        user_id: user.id,
        whatsapp_message_id: messageId,
        sender: 'bot',
        text,
        status: 'sent',
        timestamp: new Date(),
        company_id: companyId,
        slot_id: slotId,
      });
    }
  }
}

async function runPipeline(entry) {
  const user = entry.user;
  const userId = String(user.id);
  const text = entry.texts.filter(Boolean).join('\n').trim();
  if (!text) return;
  if (isCatalogListMessage(text)) {
    logger.info('PIX MAESTRA: skip lista catálogo', { userId });
    return;
  }

  const companyId = entry.companyId || user.company_id || null;
  const slotId = entry.slotId || user.slot_id || 'slot-1';

  logger.info('PIX MAESTRA: flush texto plano', { userId, n: entry.texts.length, chars: text.length });

  let products = [];
  try {
    products = await fetchFirebaseProducts(companyId, slotId);
  } catch (err) {
    logger.warn('PIX MAESTRA: firebase', err?.message || err);
  }
  if (!products.length) {
    products = await fetchNeonProducts(companyId);
  }

  const draft = composeReply(products, text);
  const named = namedProducts(products, text);
  const memory = await loadRawMemory(userId);
  const raw = buildPixRaw(text, products, memory, draft.slice(0, 180));
  await saveRawMemory({
    userId,
    companyId,
    contactName: user.name || user.phone || '',
    userMessage: text,
    pixRaw: raw,
  });

  const history = await recentHistory(userId);
  let polished = draft;
  try {
    const nicer = await polish(draft, text, history);
    if (nicer && !looksLikeCatalogDump(nicer, named)) polished = nicer;
  } catch (err) {
    logger.warn('PIX MAESTRA: pulidor', err?.message || err);
  }
  if (!polished) polished = draft;

  const parts = await splitForWhatsApp(polished, text);
  const send = parts.length ? parts : [polished];
  await sendParts(user, companyId, slotId, send);
  logger.info('PIX MAESTRA: enviado', { userId, bubbles: send.length, named: named.length });
}

/**
 * Encola texto corrido. Agrupa 15s y luego corre PIX → memoria → pulidor → splitter.
 */
export async function enqueuePixPlainText(opts) {
  const user = opts.user;
  if (!user || !user.is_bot_enabled) return;
  const text = String(opts.text || '').trim();
  if (!text) return;
  if (isCatalogListMessage(text)) return;
  if (/^COBROS_PAY\b/i.test(text)) return;
  if (isCatalogShortcut(text)) return;

  const userId = String(user.id);
  const existing = buffers.get(userId);
  if (existing) {
    clearTimeout(existing.timer);
    existing.texts.push(text);
    existing.timer = setTimeout(() => {
      const buf = buffers.get(userId);
      buffers.delete(userId);
      if (buf) runPipeline(buf).catch((e) => logger.error('PIX MAESTRA flush', e));
    }, BUFFER_MS);
    buffers.set(userId, existing);
    logger.info('PIX MAESTRA: buffer reset 15s', { userId, n: existing.texts.length });
    return;
  }

  const entry = {
    timer: setTimeout(() => {
      const buf = buffers.get(userId);
      buffers.delete(userId);
      if (buf) runPipeline(buf).catch((e) => logger.error('PIX MAESTRA flush', e));
    }, BUFFER_MS),
    texts: [text],
    user,
    companyId: opts.companyId || user.company_id || null,
    slotId: opts.slotId || user.slot_id || 'slot-1',
  };
  buffers.set(userId, entry);
  logger.info('PIX MAESTRA: buffer start 15s', { userId });
}

