import type { Message } from '../models/Message.js';
import { ParsedCatalogOrder } from '../utils/catalogOrderParser.js';
/**
 * Procesa un mensaje entrante con formato de pedido del catálogo público.
 * Retorna el pedido parseado si se detectó y procesó.
 */
export declare function handleIncomingCatalogOrder(message: Message): Promise<ParsedCatalogOrder | null>;
//# sourceMappingURL=catalogOrderService.d.ts.map