/**
 * Utilidades de validación
 */
/**
 * Valida formato de número de teléfono de WhatsApp
 * Formato esperado: código de país + número (ej: 51987654321)
 */
export const isValidPhoneNumber = (phone) => {
    if (!phone)
        return false;
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.length >= 10 && cleaned.length <= 15;
};
/**
 * Normaliza número de teléfono a formato estándar (solo dígitos).
 * Para canal email, conservar la dirección (no son dígitos).
 */
export const normalizePhoneNumber = (phone, channel) => {
    const raw = String(phone || '').trim();
    if (String(channel || '').toLowerCase() === 'email') {
        return raw.toLowerCase();
    }
    // Si parece email, no destruirlo aunque el channel no venga.
    if (raw.includes('@')) {
        return raw.toLowerCase();
    }
    return raw.replace(/\D/g, '');
};
/**
 * Valida que el texto no esté vacío
 */
export const isValidMessage = (text) => {
    return text.trim().length > 0 && text.trim().length <= 4096;
};
/**
 * Valida formato de email (opcional)
 */
export const isValidEmail = (email) => {
    if (!email)
        return true; // Email es opcional
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};
//# sourceMappingURL=validators.js.map