/**
 * Tras un pedido de catálogo: botones de métodos Met-pago (Bolsa de Cobros).
 * Al elegir: imagen del método + botón URL de la bolsa.
 *
 * Instagram/Messenger rechazan web_url muy largas (~500 chars) y caen a texto plano.
 * Si la URL de la bolsa es larga, usamos un redirect corto en nuestro API.
 */
import { User } from '../models/User.js';
import { type ErpMetPago } from './erpMetPagoService.js';
export declare const COBROS_PAY_PREFIX = "COBROS_PAY|";
export declare function isCobrosPayPayload(text: string | null | undefined): boolean;
export declare function parseCobrosPayPayload(text: string): string | null;
/** URL corta pública → redirige a la bolsa real (evita fallos de template en IG). */
export declare function buildCobrosPayShortLink(companyId: string, metPagoId: string, slotId?: string): string;
/**
 * URL segura para botones Meta/WhatsApp.
 * Si shortUrl/longUrl es corta, se usa tal cual; si no, redirect corto.
 */
export declare function metaSafePayUrl(companyId: string, method: ErpMetPago, slotId?: string): string;
/** Envía botones para elegir método de pago (máx. 3). */
export declare function sendCobrosPaymentChooser(user: User, slotId?: string): Promise<boolean>;
/** Tras elegir Yape/BCP: imagen del método + botón URL de la bolsa. */
export declare function sendCobrosPaymentMethodCard(user: User, metPagoId: string, slotId?: string): Promise<boolean>;
/** Procesa payload COBROS_PAY|Met-pagoN (postback / button_reply / texto). */
export declare function handleCobrosPaySelection(user: User, rawPayload: string, slotId?: string): Promise<boolean>;
//# sourceMappingURL=cobrosPaymentService.d.ts.map