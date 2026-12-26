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
  computePerCuHour: 0.106,
  storagePerGbMonth: 0.35,
  instantRestorePerGbMonth: 0.2,
  includedBranches: 10,
  includedTransferGb: 500,
  maxAutoscaleCu: 16,
  scaleToZeroMinutes: 5,
} as const;

export const INCLUDED_ACCOUNTS_PER_CHANNEL = 1;
export const MAX_SLOTS_PER_COMPANY = 10;

export const ECOSYSTEM_CHANNEL_META = [
  { key: 'whatsapp', label: 'WhatsApp', color: '#25D366', iconFile: 'whatsapp.png', pricingModel: 'Meta Cloud API (Perú +51)' },
  { key: 'instagram', label: 'Instagram', color: '#E4405F', iconFile: 'instagram.png', pricingModel: 'Meta Graph API (sin costo por msg)' },
  { key: 'messenger', label: 'Messenger', color: '#0084FF', iconFile: 'messenger.png', pricingModel: 'Meta Graph API (sin costo por msg)' },
  { key: 'telegram', label: 'Telegram', color: '#26A5E4', iconFile: 'telegram.png', pricingModel: 'Bot API gratuita' },
  { key: 'tiktok', label: 'TikTok', color: '#FE2C55', iconFile: 'tiktok.png', pricingModel: 'Login Kit / API oficial' },
  { key: 'sms', label: 'SMS', color: '#F22F46', iconFile: 'sms.png', pricingModel: 'Twilio (~$0.045/SMS est.)' },
  { key: 'email', label: 'Email (Gmail)', color: '#EA4335', iconFile: 'email.png', pricingModel: 'Gmail OAuth API gratuita' },
] as const;

export type EcosystemAccountEntry = {
  channel: string;
  slotId: string;
  label: string;
  externalId: string;
  connected: boolean;
  isExtra: boolean;
  billingMode: 'incluido' | 'consumo';
  messagesSentMonth: number;
  messagesReceivedMonth: number;
  storageMb: number;
  contactsCount: number;
  estimatedMetaCostUsd: number;
  estimatedSmsCostUsd: number;
};

export type EcosystemChannelSummary = {
  channel: string;
  label: string;
  color: string;
  pricingModel: string;
  connectedCount: number;
  includedCount: number;
  extraCount: number;
  messagesSentMonth: number;
  messagesReceivedMonth: number;
  storageMb: number;
  contactsCount: number;
  estimatedMessagingCostUsd: number;
  freeServiceRemaining: number | null;
  billableServiceMessages: number | null;
  accounts: EcosystemAccountEntry[];
};

export type EcosystemSlotSummary = {
  slotId: string;
  connectedChannels: string[];
  extraChannels: string[];
  messagesSentMonth: number;
  messagesReceivedMonth: number;
  storageMb: number;
  contactsCount: number;
  hasExtraAccounts: boolean;
  estimatedMessagingCostUsd: number;
};

export type EcosystemStatusResponse = {
  company: {
    id: string;
    name: string;
    planType: string;
    iaPlan: string;
    storageLimitMb: number;
    messageLimit: number;
    userLimit: number;
    userCount: number;
    storageUsedMb: number;
    messagesSentMonth: number;
    messagesReceivedMonth: number;
  };
  billing: {
    includedAccountsPerChannel: number;
    maxSlots: number;
    payPerUseEnabled: boolean;
    payPerUseAcceptedAt: string | null;
    totalConnectedAccounts: number;
    totalIncludedAccounts: number;
    totalExtraAccounts: number;
    activeSlotsCount: number;
    estimatedMetaUsd: number;
    estimatedSmsUsd: number;
    estimatedNeonStorageUsd: number;
    estimatedNeonComputeUsd: number;
    estimatedNeonTotalUsd: number;
    estimatedTotalMonthlyUsd: number;
    neonStorageGb: number;
    neonEstimatedComputeHours: number;
    currency: 'USD';
    rates: {
      metaWhatsappPe: typeof META_WHATSAPP_RATES_PE_USD;
      smsTwilioPerMsg: number;
      neonLaunch: typeof NEON_LAUNCH_RATES_USD;
    };
  };
  channels: EcosystemChannelSummary[];
  slots: EcosystemSlotSummary[];
  updatedAt: string;
};
