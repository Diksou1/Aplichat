/**
 * Texto listo para WhatsApp (móvil): líneas claras y bloques monoespaciados
 * para que Cuenta / CCI se seleccionen y copien con menos esfuerzo.
 */
export interface BankPaymentTextInput {
    name: string;
    bank: string;
    cci?: string;
    accountNumber?: string;
    mode?: 'text' | 'url';
    linkType?: 'banca' | 'yape' | 'plin' | 'otros' | 'custom';
    phoneNumber?: string;
    /** Alias si el JSON llega en snake_case */
    phone_number?: string;
    /** Deep link alternativo p. ej. yape://send/51999999999 */
    url?: string;
    otherDetails?: string;
}
/** Un solo salto antes del pie (sin línea en blanco extra). */
export declare const BANK_TRANSFER_WHATSAPP_FOOTER = "\n_Cuando transfieras, env\u00EDa tu comprobante por aqu\u00ED._";
/** Parte 2 — Encabezado, beneficiario y banco (mensaje aparte). */
export declare function formatBankPaymentPart2Header(data: BankPaymentTextInput): string;
/** Parte 3 — Solo número de cuenta en bloque monoespaciado. */
export declare function formatBankPaymentPart3Account(data: BankPaymentTextInput): string;
/** Parte 4 — Solo CCI en bloque monoespaciado. */
export declare function formatBankPaymentPart4Cci(data: BankPaymentTextInput): string;
/**
 * Dígitos Yape/Plin: phoneNumber, phone_number, cuenta (mismo campo a veces), o url yape://send/…
 */
export declare function resolveYapePlinPhoneDigits(data: BankPaymentTextInput): string;
/** Asegura phoneNumber y modo texto cuando hay enlace Yape/Plin con datos dispersos. */
export declare function normalizeYapePlinPaymentData(data: BankPaymentTextInput): BankPaymentTextInput;
/** Construye los trozos de texto a enviar como mensajes separados (sin pie final). */
export declare function buildBankTransferTextParts(data: BankPaymentTextInput): string[];
/**
 * Un solo mensaje (legacy / pruebas). Preferir `buildBankTransferTextParts` + varios envíos.
 */
export declare function formatBankTransferWhatsAppText(data: BankPaymentTextInput): string;
/** Para guardar en BD el mismo mensaje sin repetir la imagen en la burbuja de texto. */
export declare function paymentFormatDataOnly(paymentFormat: {
    enabled: boolean;
    media?: {
        type: string;
        url: string;
        mime?: string;
    };
    data: BankPaymentTextInput;
}): {
    enabled: boolean;
    data: BankPaymentTextInput;
};
//# sourceMappingURL=paymentText.d.ts.map