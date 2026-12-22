/**
 * Utilidades de validación
 */
/**
 * Valida formato de número de teléfono de WhatsApp
 * Formato esperado: código de país + número (ej: 51987654321)
 */
export declare const isValidPhoneNumber: (phone: string) => boolean;
/**
 * Normaliza número de teléfono a formato estándar (solo dígitos).
 * Para canal email, conservar la dirección (no son dígitos).
 */
export declare const normalizePhoneNumber: (phone: string, channel?: string) => string;
/**
 * Valida que el texto no esté vacío
 */
export declare const isValidMessage: (text: string) => boolean;
/**
 * Valida formato de email (opcional)
 */
export declare const isValidEmail: (email: string) => boolean;
//# sourceMappingURL=validators.d.ts.map