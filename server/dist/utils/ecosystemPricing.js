const META_WHATSAPP_RATES_PE_USD = {
  inbound: 0,
  serviceFreePerNumberMonth: 1e3,
  serviceAfterFree: 0.03,
  utility: 0.03,
  authentication: 0.03,
  marketing: 0.0703
};
const SMS_TWILIO_EST_USD_PER_MSG = 0.045;
const NEON_LAUNCH_RATES_USD = {
  planName: "Launch",
  computePerCuHour: 0.106,
  // 5.19 compute hours = $0.55 en Neon billing
  storagePerGbMonth: 0.35,
  // $0.35 / GB-month
  instantRestorePerGbMonth: 0.2,
  // $0.20 / GB-month
  includedBranches: 10,
  includedTransferGb: 500,
  maxAutoscaleCu: 16,
  scaleToZeroMinutes: 5
};
const INCLUDED_ACCOUNTS_PER_CHANNEL = 1;
const MAX_SLOTS_PER_COMPANY = 10;
function estimateWhatsAppMetaCostUsd(params) {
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
    totalUsd
  };
}
function estimateNeonLaunchCostUsd(params) {
  const storageGb = Math.max(0, params.storageBytes || 0) / (1024 * 1024 * 1024);
  const storageCostUsd = storageGb * NEON_LAUNCH_RATES_USD.storagePerGbMonth;
  const activityHours = params.activeChannelsCount > 0 || params.totalMessagesMonth > 0 ? Math.max(0.05, params.totalMessagesMonth / 1e3 * 0.25 + params.activeChannelsCount * 0.08) : 0;
  const computeCostUsd = activityHours * NEON_LAUNCH_RATES_USD.computePerCuHour;
  return {
    storageGb: round6(storageGb),
    storageCostUsd: round4(storageCostUsd),
    estimatedComputeHours: round2(activityHours),
    computeCostUsd: round4(computeCostUsd),
    totalUsd: round4(storageCostUsd + computeCostUsd)
  };
}
function round2(n) {
  return Math.round(n * 100) / 100;
}
function round4(n) {
  return Math.round(n * 1e4) / 1e4;
}
function round6(n) {
  return Math.round(n * 1e6) / 1e6;
}
export {
  INCLUDED_ACCOUNTS_PER_CHANNEL,
  MAX_SLOTS_PER_COMPANY,
  META_WHATSAPP_RATES_PE_USD,
  NEON_LAUNCH_RATES_USD,
  SMS_TWILIO_EST_USD_PER_MSG,
  estimateNeonLaunchCostUsd,
  estimateWhatsAppMetaCostUsd
};
