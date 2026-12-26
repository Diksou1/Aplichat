/**
 * Tarifas reales de referencia (USD) para estimación de consumo por empresa.
 * - Meta WhatsApp Cloud API (Perú +51, modelo por mensaje entregado).
 * - Neon PostgreSQL Plan Launch (según facturación real en consola Neon).
 */
export const META_WHATSAPP_RATES_PE_USD = {
  inbound: 0,
  serviceFreePerNumberMonth: 1000,
  serviceAfterFree: 0.03,
  utility: 0.03,
  authentication: 0.03,
  marketing: 0.0703,
} as const;

export const SMS_TWILIO_EST_USD_PER_MSG = 0.045;

export const NEON_LAUNCH_RATES_USD = {
  planName: 'Launch',
  computePerCuHour: 0.106, // 5.19 compute hours = $0.55 en Neon billing
  storagePerGbMonth: 0.35, // $0.35 / GB-month
  instantRestorePerGbMonth: 0.20, // $0.20 / GB-month
  includedBranches: 10,
  includedTransferGb: 500,
  maxAutoscaleCu: 16,
  scaleToZeroMinutes: 5,
} as const;

export const INCLUDED_ACCOUNTS_PER_CHANNEL = 1;
export const MAX_SLOTS_PER_COMPANY = 10;

export function estimateWhatsAppMetaCostUsd(params: {
  sentMonth: number;
  connectedNumbers: number;
  marketingSentMonth?: number;
}): {
  billableServiceMessages: number;
  freeServiceRemaining: number;
  serviceCostUsd: number;
  marketingCostUsd: number;
  totalUsd: number;
} {
  const numbers = Math.max(1, params.connectedNumbers || 1);
  const marketing = Math.max(0, params.marketingSentMonth || 0);
  const serviceSent = Math.max(0, (params.sentMonth || 0) - marketing);
  const freeQuota = numbers * META_WHATSAPP_RATES_PE_USD.serviceFreePerNumberMonth;
  const billableServiceMessages = Math.max(0, serviceSent - freeQuota);
  const freeServiceRemaining = Math.max(0, freeQuota - serviceSent);
  const serviceCostUsd = billableServiceMessages * META_WHATSAPP_RATES_PE_USD.serviceAfterFree;
  const marketingCostUsd = marketing * META_WHATSAPP_RATES_PE_USD.marketing;
  const totalUsd = round4(serviceCostUsd + marketingCostUsd);
  return {
    billableServiceMessages,
    freeServiceRemaining,
    serviceCostUsd: round4(serviceCostUsd),
    marketingCostUsd: round4(marketingCostUsd),
    totalUsd,
  };
}

export function estimateNeonLaunchCostUsd(params: {
  storageBytes: number;
  totalMessagesMonth: number;
  activeChannelsCount: number;
}): {
  storageGb: number;
  storageCostUsd: number;
  estimatedComputeHours: number;
  computeCostUsd: number;
  totalUsd: number;
} {
  const storageGb = Math.max(0, params.storageBytes || 0) / (1024 * 1024 * 1024);
  const storageCostUsd = storageGb * NEON_LAUNCH_RATES_USD.storagePerGbMonth;
  // Estimación conservadora de CU-hours según actividad mensual (mensajes + canales activos)
  const activityHours =
    params.activeChannelsCount > 0 || params.totalMessagesMonth > 0
      ? Math.max(0.05, (params.totalMessagesMonth / 1000) * 0.25 + params.activeChannelsCount * 0.08)
      : 0;
  const computeCostUsd = activityHours * NEON_LAUNCH_RATES_USD.computePerCuHour;
  return {
    storageGb: round6(storageGb),
    storageCostUsd: round4(storageCostUsd),
    estimatedComputeHours: round2(activityHours),
    computeCostUsd: round4(computeCostUsd),
    totalUsd: round4(storageCostUsd + computeCostUsd),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function round6(n: number): number {
  return Math.round(n * 1000000) / 1000000;
}
