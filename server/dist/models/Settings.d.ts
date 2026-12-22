export interface Setting {
    key: string;
    value: string;
    description: string | null;
    updated_at: Date;
}
export declare class SettingsModel {
    /**
     * Obtiene el valor de una configuración
     */
    static get(key: string, companyId?: string, slotId?: string): Promise<string | null>;
    /**
     * Establece el valor de una configuración
     */
    static set(key: string, value: string, description?: string, companyId?: string, slotId?: string): Promise<Setting>;
    /**
     * Elimina una configuración de la empresa/slot (o global si no hay companyId).
     */
    static delete(key: string, companyId?: string, slotId?: string): Promise<boolean>;
    /**
     * Obtiene todas las configuraciones
     */
    static getAll(): Promise<Record<string, string>>;
    /**
     * Obtiene mensaje de bienvenida
     */
    static getWelcomeMessage(companyId?: string, slotId?: string): Promise<string>;
    /**
     * Obtiene mensaje de ausencia
     */
    static getAwayMessage(companyId?: string, slotId?: string): Promise<string>;
    /**
     * Obtiene horario de negocio
     */
    static getBusinessHours(companyId?: string, slotId?: string): Promise<{
        start: string;
        end: string;
        days: number[];
        timezone: string;
    }>;
    /**
     * Verifica si el bot está habilitado para una empresa específica
     */
    static isBotEnabled(companyId?: string): Promise<boolean>;
    /** Método de pago listo: existe al menos un Met-pagoN en el ERP (Bolsa de Cobros). */
    static isPaymentMethodReady(companyId?: string, slotId?: string): Promise<boolean>;
    static setPaymentMethodReady(ready: boolean, companyId?: string, slotId?: string): Promise<void>;
}
//# sourceMappingURL=Settings.d.ts.map