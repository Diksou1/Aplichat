/**
 * Regla de capacidad del ecosistema:
 * - 1 cuenta incluida por canal (independientemente del slot).
 * - Cuentas adicionales (en otros slots del mismo canal) requieren haber
 *   aceptado el modo "cuentas extra por consumo real" en Estatus de Ecosistema.
 * Todas las consultas se filtran por company_id del tenant.
 */
import { query } from '../config/database.js';
import { SettingsModel } from '../models/Settings.js';
import { INCLUDED_ACCOUNTS_PER_CHANNEL, MAX_SLOTS_PER_COMPANY } from './ecosystemPricing.js';

export const PAY_PER_USE_ENABLED_KEY = 'ecosystem_pay_per_use_enabled';
export const PAY_PER_USE_ACCEPTED_AT_KEY = 'ecosystem_pay_per_use_accepted_at';

export type CapacityResult = {
  allowed: boolean;
  isExtra: boolean;
  connectedInOtherSlots: number;
  code?: 'EXTRA_ACCOUNT_REQUIRES_PAY_PER_USE' | 'MAX_SLOTS_REACHED';
  error?: string;
};

export async function isPayPerUseAccepted(companyId: string): Promise<{
  enabled: boolean;
  acceptedAt: string | null;
}> {
  const cid = String(companyId || '').trim();
  if (!cid) return { enabled: false, acceptedAt: null };
  const [enabled, acceptedAt] = await Promise.all([
    SettingsModel.get(PAY_PER_USE_ENABLED_KEY, cid).catch(() => null),
    SettingsModel.get(PAY_PER_USE_ACCEPTED_AT_KEY, cid).catch(() => null),
  ]);
  return {
    enabled: String(enabled || '').toLowerCase() === 'true',
    acceptedAt: acceptedAt || null,
  };
}

export async function setPayPerUseAccepted(companyId: string, accepted: boolean = true): Promise<{
  enabled: boolean;
  acceptedAt: string | null;
}> {
  const acceptedAt = accepted ? new Date().toISOString() : '';
  await Promise.all([
    SettingsModel.set(
      PAY_PER_USE_ENABLED_KEY,
      accepted ? 'true' : 'false',
      'Cuentas extra por consumo real (Meta / Neon)',
      companyId,
      'slot-1'
    ),
    SettingsModel.set(
      PAY_PER_USE_ACCEPTED_AT_KEY,
      acceptedAt,
      'Fecha de aceptación de consumo por cuenta extra',
      companyId,
      'slot-1'
    ),
  ]);
  return { enabled: accepted, acceptedAt: acceptedAt || null };
}

/** Cuentas WhatsApp activas de la empresa en slots distintos a slotId. */
export async function countWhatsAppConnectionsOtherSlots(
  companyId: string,
  slotId: string
): Promise<number> {
  const res = await query(
    `SELECT COUNT(*)::int AS c
     FROM channels
     WHERE company_id = $1
       AND type = 'whatsapp'
       AND slot_id <> $2
       AND status = 'active'
       AND external_id IS NOT NULL
       AND external_id <> ''
       AND external_id <> 'pending_id'
       AND access_token IS NOT NULL
       AND access_token <> ''`,
    [companyId, slotId]
  );
  return Number(res.rows[0]?.c || 0);
}

export async function checkWhatsAppAccountCapacity(
  companyId: string,
  slotId: string,
  alreadyConnectedInCurrentSlot: boolean = false
): Promise<CapacityResult> {
  const cid = String(companyId || '').trim();
  if (!cid) {
    return { allowed: false, isExtra: false, connectedInOtherSlots: 0, error: 'Empresa no identificada' };
  }
  if (alreadyConnectedInCurrentSlot) {
    return { allowed: true, isExtra: false, connectedInOtherSlots: 0 };
  }
  const [connectedInOtherSlots, payPerUse] = await Promise.all([
    countWhatsAppConnectionsOtherSlots(cid, slotId),
    isPayPerUseAccepted(cid),
  ]);
  // La primera cuenta (cualquiera sea el slot) está incluida; las siguientes son extra.
  const isExtra = connectedInOtherSlots >= INCLUDED_ACCOUNTS_PER_CHANNEL;
  if (isExtra && !payPerUse.enabled) {
    return {
      allowed: false,
      isExtra: true,
      connectedInOtherSlots,
      code: 'EXTRA_ACCOUNT_REQUIRES_PAY_PER_USE',
      error:
        'Solo se incluye 1 cuenta por red. Para agregar otra cuenta debes activar el modo por consumo (costo real de Meta) en "Estatus de Ecosistema".',
    };
  }
  return { allowed: true, isExtra, connectedInOtherSlots };
}

export function slotIndex(slotId: string): number {
  const m = /^slot-(\d+)$/.exec(String(slotId || ''));
  return m ? Number(m[1]) : 1;
}

export function maxSlotIndex(): number {
  return MAX_SLOTS_PER_COMPANY;
}
