/**
 * Redirección pública corta para URLs de Bolsa de Cobros (Met-pago).
 * Meta (Instagram/Messenger) rechaza web_url demasiado largas (~500 chars).
 */
import { Request, Response } from 'express';
import { listErpMetPagos } from '../services/erpMetPagoService.js';
import { normalizeWhatsAppCtaUrl } from '../utils/ctaUrl.js';
import { logger } from '../utils/logger.js';

function resolvePayUrl(method: {
  shortUrl?: string;
  longUrl?: string;
}): string {
  return normalizeWhatsAppCtaUrl(String(method.shortUrl || method.longUrl || '').trim());
}

export const redirectPublicCobrosPay = async (req: Request, res: Response): Promise<void> => {
  try {
    const companyId = String(req.params.companyId || '').trim();
    const metPagoId = String(req.params.metPagoId || '').trim();
    const slotId = String(req.query.slotId || 'slot-1').trim() || 'slot-1';

    if (!companyId || !metPagoId) {
      res.status(400).type('text').send('Parámetros inválidos');
      return;
    }

    const { methods } = await listErpMetPagos(companyId, slotId, { force: true });
    const method =
      methods.find((m) => m.id.toLowerCase() === metPagoId.toLowerCase()) ||
      methods.find(
        (m) =>
          m.entityName.toLowerCase() === metPagoId.toLowerCase() ||
          String(m.method || '').toLowerCase() === metPagoId.toLowerCase()
      );

    const target = method ? resolvePayUrl(method) : '';
    if (!target || !/^https?:\/\//i.test(target)) {
      res.status(404).type('text').send('Método de pago no encontrado');
      return;
    }

    res.redirect(302, target);
  } catch (err: any) {
    logger.error('redirectPublicCobrosPay', { message: err?.message });
    res.status(500).type('text').send('Error al abrir el pago');
  }
};
