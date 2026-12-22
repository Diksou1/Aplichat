export type WhatsAppRuntimeConfig = {
    phoneNumberId: string;
    accessToken: string;
    appSecret: string;
    verifyToken: string;
    apiVersion: string;
    disabled: boolean;
};
/**
 * Config dinámica: primero BD (Settings), fallback a ENV.
 * Permite registrar credenciales desde el CRM sin tocar `.env`.
 */
export declare function getWhatsAppRuntimeConfig(companyId?: string): Promise<WhatsAppRuntimeConfig>;
export declare function validateWhatsAppRuntimeConfig(): Promise<{
    ok: boolean;
    missing: Array<keyof Pick<WhatsAppRuntimeConfig, 'phoneNumberId' | 'accessToken' | 'appSecret' | 'verifyToken'>>;
}>;
//# sourceMappingURL=whatsappConfigService.d.ts.map