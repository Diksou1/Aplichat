import { query } from "../config/database.js";
import { SettingsModel } from "../models/Settings.js";
import { INCLUDED_ACCOUNTS_PER_CHANNEL, MAX_SLOTS_PER_COMPANY } from "./ecosystemPricing.js";
const PAY_PER_USE_ENABLED_KEY = "ecosystem_pay_per_use_enabled";
const PAY_PER_USE_ACCEPTED_AT_KEY = "ecosystem_pay_per_use_accepted_at";
async function isPayPerUseAccepted(companyId) {
  const cid = String(companyId || "").trim();
  if (!cid) return { enabled: false, acceptedAt: null };
  const [enabled, acceptedAt] = await Promise.all([
    SettingsModel.get(PAY_PER_USE_ENABLED_KEY, cid).catch(() => null),
    SettingsModel.get(PAY_PER_USE_ACCEPTED_AT_KEY, cid).catch(() => null)
  ]);
  return {
    enabled: String(enabled || "").toLowerCase() === "true",
    acceptedAt: acceptedAt || null
  };
}
async function setPayPerUseAccepted(companyId, accepted = true) {
  const acceptedAt = accepted ? (/* @__PURE__ */ new Date()).toISOString() : "";
  await Promise.all([
    SettingsModel.set(
      PAY_PER_USE_ENABLED_KEY,
      accepted ? "true" : "false",
      "Cuentas extra por consumo real (Meta / Neon)",
      companyId,
      "slot-1"
    ),
    SettingsModel.set(
      PAY_PER_USE_ACCEPTED_AT_KEY,
      acceptedAt,
      "Fecha de aceptaci\xF3n de consumo por cuenta extra",
      companyId,
      "slot-1"
    )
  ]);
  return { enabled: accepted, acceptedAt: acceptedAt || null };
}
async function countWhatsAppConnectionsOtherSlots(companyId, slotId) {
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
async function checkWhatsAppAccountCapacity(companyId, slotId, alreadyConnectedInCurrentSlot = false) {
  const cid = String(companyId || "").trim();
  if (!cid) {
    return { allowed: false, isExtra: false, connectedInOtherSlots: 0, error: "Empresa no identificada" };
  }
  if (alreadyConnectedInCurrentSlot) {
    return { allowed: true, isExtra: false, connectedInOtherSlots: 0 };
  }
  const [connectedInOtherSlots, payPerUse] = await Promise.all([
    countWhatsAppConnectionsOtherSlots(cid, slotId),
    isPayPerUseAccepted(cid)
  ]);
  const isExtra = connectedInOtherSlots >= INCLUDED_ACCOUNTS_PER_CHANNEL;
  if (isExtra && !payPerUse.enabled) {
    return {
      allowed: false,
      isExtra: true,
      connectedInOtherSlots,
      code: "EXTRA_ACCOUNT_REQUIRES_PAY_PER_USE",
      error: 'Solo se incluye 1 cuenta por red. Para agregar otra cuenta debes activar el modo por consumo (costo real de Meta) en "Estatus de Ecosistema".'
    };
  }
  return { allowed: true, isExtra, connectedInOtherSlots };
}
function slotIndex(slotId) {
  const m = /^slot-(\d+)$/.exec(String(slotId || ""));
  return m ? Number(m[1]) : 1;
}
function maxSlotIndex() {
  return MAX_SLOTS_PER_COMPANY;
}
export {
  PAY_PER_USE_ACCEPTED_AT_KEY,
  PAY_PER_USE_ENABLED_KEY,
  checkWhatsAppAccountCapacity,
  countWhatsAppConnectionsOtherSlots,
  isPayPerUseAccepted,
  maxSlotIndex,
  setPayPerUseAccepted,
  slotIndex
};
