export interface ParsedCatalogOrderLine {
    name: string;
    variantLabel?: string;
    qty: number;
    lineTotal: number;
}
export interface ParsedCatalogOrder {
    storeName: string;
    items: ParsedCatalogOrderLine[];
    total: number;
    rawText: string;
}
/** WhatsApp suele degradar — y • a "?" al recibir el mensaje. */
export declare function normalizeCatalogOrderText(text: string): string;
/** Detecta y parsea mensajes generados por el menú público (`buildOrderMessage`). */
export declare function parseCatalogOrderMessage(text: string): ParsedCatalogOrder | null;
export declare function isCatalogOrderMessage(text: string): boolean;
//# sourceMappingURL=catalogOrderParser.d.ts.map