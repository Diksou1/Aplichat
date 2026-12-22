import axios from 'axios';
import { query } from '../config/database.js';
import { logger } from '../utils/logger.js';
import { sanitizeCustomerFacingReply } from '../utils/aiReplySanitizer.js';
const AI_MODEL = 'openai/gpt-oss-120b';
const GROQ_API_KEY = String(process.env.GROQ_API_KEY || process.env.GROQ_API_KEYS || '').trim();
const API_BASE_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MAX_PRODUCTS_IN_CONTEXT = 8;
function tokenize(text) {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3);
}
function scoreProduct(name, tokens) {
    const n = name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    let score = 0;
    for (const t of tokens) {
        if (n.includes(t))
            score += 1;
    }
    return score;
}
function compactProductContext(products) {
    const items = products.slice(0, MAX_PRODUCTS_IN_CONTEXT).map((p) => {
        const variations = Array.isArray(p.variations)
            ? p.variations.map((v) => ({
                label: v.presentacion,
                qty: v.cantidad,
                price: v.precioVenta ?? v.precioUnitario,
            }))
            : [];
        return {
            name: p.name,
            price: Number(p.price) || 0,
            available: (Number(p.stock) || 0) > 0,
            variations,
        };
    });
    return JSON.stringify(items);
}
export class AiBotService {
    /**
     * Responde consultas puntuales de producto/precio. Nunca devuelve listados masivos.
     */
    static async handleMessage(messageText, companyId) {
        try {
            if (!companyId)
                return null;
            const tokens = tokenize(messageText);
            const allRes = await query(`SELECT name, price, stock, variations FROM products WHERE company_id = $1 ORDER BY name ASC`, [companyId]);
            const all = allRes.rows;
            if (all.length === 0)
                return null;
            const ranked = all
                .map((p) => ({ p, score: scoreProduct(String(p.name || ''), tokens) }))
                .sort((a, b) => b.score - a.score);
            const relevant = tokens.length === 0 || ranked[0]?.score === 0
                ? all.slice(0, MAX_PRODUCTS_IN_CONTEXT)
                : ranked.filter((r) => r.score > 0).slice(0, MAX_PRODUCTS_IN_CONTEXT).map((r) => r.p);
            const catalogContext = compactProductContext(relevant);
            const systemPrompt = `Eres un asistente de ventas por WhatsApp. Datos INTERNOS (no copies este JSON al cliente):
${catalogContext}

REGLAS OBLIGATORIAS:
1. NUNCA listes el catálogo completo ni varios productos a la vez.
2. NUNCA uses formato "Precio Unitario", "Stock:", "Presentaciones:" ni encabezado "Catálogo:".
3. NUNCA reveles cantidades exactas de inventario. Solo di "hay disponible" o "por el momento no hay".
4. Responde UNA sola cosa concreta sobre el producto que el cliente mencionó (precio o disponibilidad).
5. Si el cliente pide ver todo el catálogo, ver productos en general, o no menciona un producto claro: responde EXACTAMENTE: IGNORE_MESSAGE
6. Si pregunta algo que no es producto/precio/disponibilidad: IGNORE_MESSAGE
7. NO saludes (sin hola, buenos días, etc.).

Responde SOLO JSON válido:
{"answer":"texto corto para el cliente","send_image_of":"nombre exacto del producto si pidió foto, si no null"}`;
            const response = await axios.post(API_BASE_URL, {
                model: AI_MODEL,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: messageText },
                ],
                temperature: 0.1,
                max_tokens: 280,
                response_format: { type: 'json_object' },
            }, {
                headers: {
                    Authorization: `Bearer ${GROQ_API_KEY}`,
                    'Content-Type': 'application/json',
                },
            });
            let aiResponse = response.data?.choices?.[0]?.message?.content?.trim();
            if (!aiResponse || aiResponse.includes('IGNORE_MESSAGE'))
                return null;
            try {
                const parsed = JSON.parse(aiResponse);
                const answer = sanitizeCustomerFacingReply(parsed.answer || '');
                if (!answer)
                    return null;
                return {
                    answer,
                    send_image_of: parsed.send_image_of || null,
                };
            }
            catch {
                const answer = sanitizeCustomerFacingReply(aiResponse);
                if (!answer)
                    return null;
                return { answer, send_image_of: null };
            }
        }
        catch (error) {
            logger.error('Error en AiBotService:', error.response?.data || error.message);
            return null;
        }
    }
}
//# sourceMappingURL=aiBotService.js.map