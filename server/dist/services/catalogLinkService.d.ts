import { User } from '../models/User.js';
/** Foto de la tienda: prioriza banner/fondo, luego icono del catálogo. */
export declare function getStoreBrandImageUrl(companyId: string, slotId: string): Promise<string>;
/**
 * Si el mensaje expresa intención de ver catálogo, envía imagen + botón URL
 * (WhatsApp CTA, Messenger generic/button, Telegram inline, Instagram best-effort).
 */
export declare function sendCatalogLinkForIntent(user: User, messageText: string, slotId?: string): Promise<boolean>;
//# sourceMappingURL=catalogLinkService.d.ts.map