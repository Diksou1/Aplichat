export type ErpMetPago = {
    id: string;
    entityName: string;
    method?: string;
    shortUrl?: string;
    longUrl?: string;
    avatarUrl?: string;
};
export declare function extractMetPagosFromCobrosDoc(data: Record<string, any> | null | undefined): ErpMetPago[];
export declare function fetchErpCobrosDoc(companyId?: string, slotId?: string): Promise<{
    erpId: string;
    data: Record<string, any> | null;
}>;
export declare function listErpMetPagos(companyId?: string, slotId?: string, opts?: {
    force?: boolean;
}): Promise<{
    ready: boolean;
    methods: ErpMetPago[];
    erpId: string;
}>;
/** True si el ERP tiene al menos un Met-pago / Met-pagoN. Si no hay erpId, usa flag local. */
export declare function hasErpMetPago(companyId?: string, slotId?: string, opts?: {
    force?: boolean;
}): Promise<boolean>;
//# sourceMappingURL=erpMetPagoService.d.ts.map