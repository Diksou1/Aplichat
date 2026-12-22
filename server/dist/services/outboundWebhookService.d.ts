import { User } from '../models/User.js';
import { Message } from '../models/Message.js';
import type { ParsedCatalogOrder, ParsedCatalogOrderLine } from '../utils/catalogOrderParser.js';
/**
 * Servicio para reenviar mensajes y eventos al ERP
 */
export declare class OutboundWebhookService {
    /**
     * Envía un mensaje recién creado al ERP
     */
    static forwardMessage(message: Message): Promise<void>;
    /**
     * Notifica cambios de estado en el Kanban al ERP
     */
    /**
     * Envía un pedido estructurado del catálogo público al ERP.
     */
    static forwardCatalogOrder(message: Message, order: ParsedCatalogOrder, matchedItems: ParsedCatalogOrderLine[], user: User): Promise<void>;
    static notifyStatusChange(userId: string, status: string): Promise<void>;
}
//# sourceMappingURL=outboundWebhookService.d.ts.map