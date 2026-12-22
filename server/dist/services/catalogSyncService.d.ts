type ErpLinkType = 'company' | 'store';
export interface CatalogSyncResult {
    success: boolean;
    count: number;
    error?: string;
    linkType?: ErpLinkType;
    erpId?: string;
    source?: string;
}
export declare class CatalogSyncService {
    private static firestoreBase;
    private static getDocument;
    private static listCollection;
    private static runQuery;
    private static readStringField;
    /** String o lista (edad/género a veces vienen como array de opciones). */
    private static readLabelField;
    private static readNumberField;
    private static resolveErpContext;
    private static fetchErpProducts;
    private static fetchStockMap;
    private static extractImages;
    private static productBelongsToStore;
    /**
     * Sincroniza el catálogo desde el ERP (Firestore REST API)
     */
    static syncFromERP(companyId: string, slotId?: string): Promise<CatalogSyncResult>;
    private static processImages;
    private static mapFirestoreValue;
}
export {};
//# sourceMappingURL=catalogSyncService.d.ts.map