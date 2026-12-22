/** Bloquea respuestas que filtran inventario interno o listados masivos al cliente. */
export function sanitizeCustomerFacingReply(answer) {
    if (!answer?.trim())
        return null;
    const text = answer.trim();
    const lower = text.toLowerCase();
    // Formato interno que nunca debe verse en WhatsApp
    if (lower.includes('precio unitario:') ||
        lower.includes('presentaciones:') ||
        /^cat[aá]logo\s*:/i.test(text)) {
        return null;
    }
    const stockHits = (text.match(/\bstock\s*:/gi) || []).length;
    const bulletLines = (text.match(/^\s*[-•]/gm) || []).length;
    if (stockHits >= 1 || bulletLines >= 3 || text.length > 600) {
        return null;
    }
    return text;
}
export function isBroadProductInquiry(messageText) {
    const t = messageText
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    return /\b(catalogo|productos|que venden|que tienen|lista|precios|menu|menú|ver todo|mostrar todo)\b/.test(t);
}
//# sourceMappingURL=aiReplySanitizer.js.map