export declare function getPublicMesasData(crmCompanyId: string, slotId?: string, locationId?: string): Promise<{
    brand: {
        name: any;
        iconUrl: any;
        backgroundUrl: any;
    };
    mesas: any;
    zonas: unknown[];
    erpCompanyId: string;
    tiendaId: string | null;
    horarios: {
        text: string;
        open: string;
        close: string;
        todayLabel: string;
        isOpenNow: boolean | null;
    };
    updatedAt: string;
} | null>;
/** Perfil tienda/almacén para PIX (horarios, teléfono, etc.) — misma resolución ID que mesas en vivo. */
export declare function fetchStoreProfileForPix(crmCompanyId: string, slotId?: string): Promise<{
    tienda: Record<string, any>;
    almacen: Record<string, any>;
    company: Record<string, any>;
    companyName: any;
    tiendaNombre: any;
    erpCompanyId: string;
} | null>;
//# sourceMappingURL=publicMesasService.d.ts.map