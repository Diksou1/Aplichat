import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  ChevronDown,
  Save,
  Check,
  RefreshCw,
  Loader2,
  Copy,
  Facebook,
} from 'lucide-react';
import { IntegrationChannelIcon } from './IntegrationChannelIcon';
import { useHasPreviousAccounts, useIsLightTheme } from './AccountSwitcher';

type IntegrationChannelId =
  | 'instagram'
  | 'messenger'
  | 'whatsapp'
  | 'telegram'
  | 'tiktok'
  | 'email'
  | 'sms'
  | 'leeme';

type ChannelConfig = {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  webhookOrFrom: string;
};

import { API_BASE_URL, PUBLIC_API_BASE } from '../constants/api';

type GmailConfigPayload = {
  configured?: boolean;
  clientId?: string;
  redirectUri?: string;
  scopes?: string;
  hasClientSecret?: boolean;
  hasRefreshToken?: boolean;
  connected?: boolean;
};

/** API devuelve `{ success, data: { configured, clientId, ... } }` o el payload plano. */
function extractGmailConfigPayload(json: unknown): GmailConfigPayload | null {
  if (!json || typeof json !== 'object') return null;
  const o = json as Record<string, unknown>;
  const inner = o.data;
  if (inner && typeof inner === 'object' && inner !== null && 'configured' in (inner as object)) {
    return inner as GmailConfigPayload;
  }
  if ('configured' in o || 'clientId' in o) return o as GmailConfigPayload;
  return null;
}

/** Mismos iconos que tienes en `public/images-redes`. */
const INTEGRATION_ITEMS: Array<{
  key: IntegrationChannelId;
  name: string;
  iconFile: string;
  brandColor: string;
  oauthHint?: string;
}> = [
  {
    key: 'instagram',
    name: 'Instagram',
    iconFile: 'instagram.png',
    brandColor: '#E4405F',
  },
  {
    key: 'messenger',
    name: 'Messenger',
    iconFile: 'messenger.png',
    brandColor: '#0084FF',
  },
  {
    key: 'whatsapp',
    name: 'WhatsApp',
    iconFile: 'whatsapp.png',
    brandColor: '#25D366',
  },
  {
    key: 'telegram',
    name: 'Telegram',
    iconFile: 'telegram.png',
    brandColor: '#26A5E4',
  },
  {
    key: 'tiktok',
    name: 'TikTok',
    iconFile: 'tiktok.png',
    brandColor: '#FE2C55',
  },
  {
    key: 'sms',
    name: 'SMS',
    iconFile: 'sms.png',
    brandColor: '#F22F46',
  },
  {
    key: 'email',
    name: 'Email',
    iconFile: 'email.png',
    brandColor: '#EA4335',
  },
  {
    key: 'leeme',
    name: 'Chatlive',
    iconFile: 'leeme.png',
    brandColor: '#8B5CF6',
  },
];

function useClipboard() {
  const [copied, setCopied] = useState<string | null>(null);
  const copyLine = async (tag: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(tag);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      // silently ignore; copy might be blocked by browser
    }
  };
  return { copied, copyLine };
}

export function SettingsIntegrationsPane() {
  const isLight = useIsLightTheme();
  const hasPreviousAccounts = useHasPreviousAccounts();
  const [selectedKey, setSelectedKey] = useState<IntegrationChannelId>(() => {
    try {
      const saved = window.localStorage.getItem('integrationSelectedKey');
      if (saved && (INTEGRATION_ITEMS as any[]).some((x) => x.key === saved)) {
        return saved as IntegrationChannelId;
      }
    } catch {
      // ignore
    }
    return 'instagram';
  });
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const [integrationsStatus, setIntegrationsStatus] = useState<{
    channels?: Record<string, { connected?: boolean }>;
    publicApiUrl?: string;
  } | null>(null);

  const [igStatus, setIgStatus] = useState<{
    connected: boolean;
    tokenExpired?: boolean;
    needsReconnect?: boolean;
    tokenError?: string;
    pageName?: string;
    instagramBusinessAccountId?: string;
    expiresAt?: string;
    updatedAt?: string;
  } | null>(null);

  const [metaAppIdInput, setMetaAppIdInput] = useState('1868394237179539');
  const [metaAppSecretInput, setMetaAppSecretInput] = useState('6f4c042d78e5dbf611bcd85b6a6ffd59');
  const [metaConfigIdInput, setMetaConfigIdInput] = useState('1083209567507083');
  const [hasAppSecretOnServer, setHasAppSecretOnServer] = useState(false);
  const [oauthReady, setOauthReady] = useState<boolean | null>(null);
  const [savingMetaCreds, setSavingMetaCreds] = useState(false);
  const [refreshingIg, setRefreshingIg] = useState(false);
  const [connectingMetaOAuth, setConnectingMetaOAuth] = useState(false);
  const [savingWhatsapp, setSavingWhatsapp] = useState(false);
  const [statusRefreshTick, setStatusRefreshTick] = useState(0);
  const [whatsappActionFeedback, setWhatsappActionFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [whatsappPhoneNumberId, setWhatsappPhoneNumberId] = useState('');
  const [whatsappAccessToken, setWhatsappAccessToken] = useState('');
  const [whatsappAppSecret, setWhatsappAppSecret] = useState('');
  const [whatsappVerifyToken, setWhatsappVerifyToken] = useState('');
  const [whatsappApiVersion, setWhatsappApiVersion] = useState('v21.0');
  const [whatsappHasAccessToken, setWhatsappHasAccessToken] = useState(false);
  const [whatsappHasAppSecret, setWhatsappHasAppSecret] = useState(false);
  const [whatsappHasVerifyToken, setWhatsappHasVerifyToken] = useState(false);
  const [telegramStatus, setTelegramStatus] = useState<{
    connected: boolean;
    botUsername?: string;
    botFirstName?: string;
    webhookUrl?: string;
  } | null>(null);
  const [telegramBotToken, setTelegramBotToken] = useState('');
  const [telegramWebhookUrl, setTelegramWebhookUrl] = useState(`${PUBLIC_API_BASE}/webhook/telegram`);
  const [savingTelegram, setSavingTelegram] = useState(false);
  const [gmailConfig, setGmailConfig] = useState<{
    configured: boolean;
    clientId?: string;
    redirectUri?: string;
    scopes?: string;
    hasClientSecret?: boolean;
  } | null>(null);
  const [gmailClientId, setGmailClientId] = useState('');
  const [gmailClientSecret, setGmailClientSecret] = useState('');
  const [gmailRedirectUri, setGmailRedirectUri] = useState(
    `${PUBLIC_API_BASE}/api/public/gmail/oauth/callback`
  );
  const [gmailScopes, setGmailScopes] = useState(
    'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.modify'
  );
  const [savingGmail, setSavingGmail] = useState(false);
  const [savingManualToken, setSavingManualToken] = useState(false);
  const [manualUserToken, setManualUserToken] = useState('');
  const [manualFacebookPageId, setManualFacebookPageId] = useState('');
  const [manualInstagramBusinessId, setManualInstagramBusinessId] = useState('');
  const [connectionMode, setConnectionMode] = useState<'easy' | 'manual'>('easy');
  const [manualExpiresAtIso, setManualExpiresAtIso] = useState('');
  const [manualExpiresInDays, setManualExpiresInDays] = useState('60');
  const [twilioAccountSid, setTwilioAccountSid] = useState('');
  const [twilioAuthToken, setTwilioAuthToken] = useState('');
  const [twilioPhoneNumber, setTwilioPhoneNumber] = useState('');
  const [savingTwilio, setSavingTwilio] = useState(false);
  const [twilioStatus, setTwilioStatus] = useState<{ connected: boolean; phoneNumber?: string } | null>(null);
  const [testingTwilio, setTestingTwilio] = useState(false);
  const [testTwilioRecipient, setTestTwilioRecipient] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [tiktokStatus, setTiktokStatus] = useState<{
    connected?: boolean;
    displayName?: string;
    oauthConfigured?: boolean;
    messagingNote?: string;
    tokenExpired?: boolean;
  } | null>(null);
  const [tiktokClientKey, setTiktokClientKey] = useState('');
  const [tiktokClientSecret, setTiktokClientSecret] = useState('');
  const [tiktokBusinessId, setTiktokBusinessId] = useState('');
  const [savingTiktok, setSavingTiktok] = useState(false);
  const [connectingTiktok, setConnectingTiktok] = useState(false);

  const { copied, copyLine } = useClipboard();

  const getAuthHeaders = () => {
    const auth = JSON.parse(localStorage.getItem('crm_auth') || '{}');
    const slotId = localStorage.getItem('activeSlotId') || 'slot-1';
    return {
      Authorization: `Bearer ${auth.token}`,
      'x-slot-id': slotId,
    };
  };

  const readJsonSafe = async (r: Response) => {
    const raw = await r.text();
    try {
      return { data: raw ? JSON.parse(raw) : null, raw };
    } catch {
      return { data: null, raw };
    }
  };

  const currentPublicApiBase = useMemo(() => {
    if (integrationsStatus?.publicApiUrl) {
      return integrationsStatus.publicApiUrl.replace(/\/$/, '') + '/api';
    }
    return PUBLIC_API_BASE;
  }, [integrationsStatus, PUBLIC_API_BASE]);

  const webhookPublicUrl = `${currentPublicApiBase}/webhook/instagram`;
  const whatsappWebhookPublicUrl = `${currentPublicApiBase}/webhook/whatsapp`;
  const twilioWebhookPublicUrl = `${currentPublicApiBase}/webhook/twilio`;
  const oauthCallbackUrl = `${currentPublicApiBase}/instagram/oauth/callback`;

  const isWhatsAppConnected = useMemo(() => {
    const chan = integrationsStatus?.channels?.whatsapp;
    // Solo mostramos conectado si hay un ID externo real y está activo
    return chan?.connected && !chan?.externalId?.includes('pending');
  }, [integrationsStatus]);

  const channelConnected = useMemo(() => {
    const ms = integrationsStatus?.channels?.messenger?.connected === true;
    const ig = integrationsStatus?.channels?.instagram?.connected === true;
    switch (selectedKey) {
      case 'messenger':
        return Boolean(ms);
      case 'instagram':
        return Boolean(ig);
      case 'whatsapp':
        return isWhatsAppConnected;
      case 'sms':
        return Boolean(twilioStatus?.connected);
      default:
        return Boolean(integrationsStatus?.channels?.[selectedKey]?.connected);
    }
  }, [integrationsStatus, selectedKey, twilioStatus]);

  const selectedConnected = Boolean(
    selectedKey === 'sms' ? twilioStatus?.connected : integrationsStatus?.channels?.[selectedKey]?.connected === true
  );

  const advancedWebhookUrl = useMemo(() => {
    if (selectedKey === 'whatsapp') return whatsappWebhookPublicUrl;
    if (selectedKey === 'sms') return twilioWebhookPublicUrl;
    if (selectedKey === 'instagram' || selectedKey === 'messenger') return webhookPublicUrl;
    return webhookPublicUrl;
  }, [selectedKey, whatsappWebhookPublicUrl, twilioWebhookPublicUrl, webhookPublicUrl]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const headers = getAuthHeaders();
        const [integ, meta, st, waCfg] = await Promise.all([
          fetch(`${API_BASE_URL}/integrations/status`, { headers }).then((r) => r.json()),
          fetch(`${API_BASE_URL}/instagram/meta`, { headers }).then((r) => r.json()),
          fetch(`${API_BASE_URL}/instagram/status`, { headers }).then((r) => r.json()),
          fetch(`${API_BASE_URL}/integrations/whatsapp/config`, { headers }).then((r) => r.json()).catch(() => null),
        ]);
        if (cancelled) return;
        setIntegrationsStatus(integ);
        setOauthReady(Boolean(meta?.oauthConfigured));
        setMetaAppIdInput(String(meta?.appId ?? ''));
        setHasAppSecretOnServer(Boolean(meta?.hasAppSecret));
        setIgStatus(st);
        if (waCfg?.success && waCfg?.data) {
          setWhatsappPhoneNumberId(String(waCfg.data.phoneNumberId || ''));
          setWhatsappApiVersion(String(waCfg.data.apiVersion || 'v21.0'));
          setWhatsappHasAccessToken(Boolean(waCfg.data.hasAccessToken));
          setWhatsappHasAppSecret(Boolean(waCfg.data.hasAppSecret));
          setWhatsappHasVerifyToken(Boolean(waCfg.data.hasVerifyToken));
        }
        try {
          const tgRes = await fetch(`${API_BASE_URL}/integrations/telegram/status`, { headers: getAuthHeaders() });
          const tgParsed = await readJsonSafe(tgRes);
          if (tgRes.ok && tgParsed.data) {
            setTelegramStatus(tgParsed.data);
            if (tgParsed.data?.webhookUrl) setTelegramWebhookUrl(String(tgParsed.data.webhookUrl));
          }
        } catch {
          // ignore
        }
        try {
          const gmRes = await fetch(`${API_BASE_URL}/integrations/gmail/config`, { headers: getAuthHeaders() });
          const gmParsed = await readJsonSafe(gmRes);
          const gp = extractGmailConfigPayload(gmParsed.data);
          if (gmRes.ok && gp) {
            setGmailConfig(gp);
            setGmailClientId(String(gp.clientId || ''));
            if (gp.redirectUri) setGmailRedirectUri(String(gp.redirectUri));
            if (gp.scopes) setGmailScopes(String(gp.scopes));
          }
        } catch {
          // ignore
        }
        try {
          const twRes = await fetch(`${API_BASE_URL}/integrations/twilio/config`, { headers: getAuthHeaders() });
          const twParsed = await readJsonSafe(twRes);
          if (twRes.ok && twParsed.data) {
            setTwilioStatus({
              connected: twParsed.data.connected,
              phoneNumber: twParsed.data.phoneNumber
            });
            setTwilioAccountSid(twParsed.data.accountSid || '');
            setTwilioPhoneNumber(twParsed.data.phoneNumber || '');
          }
        } catch {
          // ignore
        }
        try {
          const ttRes = await fetch(`${API_BASE_URL}/tiktok/status`, { headers: getAuthHeaders() });
          const ttParsed = await readJsonSafe(ttRes);
          if (ttRes.ok && ttParsed.data) setTiktokStatus(ttParsed.data);
          const tmRes = await fetch(`${API_BASE_URL}/tiktok/meta`, { headers: getAuthHeaders() });
          const tmParsed = await readJsonSafe(tmRes);
          if (tmRes.ok && tmParsed.data) {
            setTiktokStatus((prev) => ({
              ...(prev || {}),
              oauthConfigured: Boolean(tmParsed.data.oauthConfigured),
            }));
          }
        } catch {
          // ignore
        }
      } catch {
        // ignore; will show disconnected UI
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [statusRefreshTick]);

  const [pendingTransfer, setPendingTransfer] = useState<{
    account: any;
    message: string;
    creds: {
      phoneNumberId: string;
      accessToken: string;
      appSecret: string;
      verifyToken: string;
      apiVersion: string;
    };
  } | null>(null);

  const submitWhatsAppConfig = async (transferExisting: boolean, overrideCreds?: any) => {
    const creds = overrideCreds || {
      phoneNumberId: whatsappPhoneNumberId.trim(),
      accessToken: whatsappAccessToken.trim(),
      appSecret: whatsappAppSecret.trim(),
      verifyToken: whatsappVerifyToken.trim(),
      apiVersion: whatsappApiVersion.trim() || 'v21.0',
    };

    setSavingWhatsapp(true);
    let saveStatus = 0;
    let saveParsed: any = null;
    try {
      const r = await fetch(`${API_BASE_URL}/integrations/whatsapp/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ ...creds, transferExisting }),
      });
      saveStatus = r.status;
      const parsed = await readJsonSafe(r);
      saveParsed = parsed.data || null;
      if (!r.ok) throw new Error(parsed.data?.error || parsed.raw || 'Error guardando WhatsApp');

      setPendingTransfer(null);
      // Limpia inputs sensibles (quedan guardados en servidor)
      setWhatsappAccessToken('');
      setWhatsappAppSecret('');
      setWhatsappVerifyToken('');

      // Refrescar flags de servidor
      try {
        const waRes = await fetch(`${API_BASE_URL}/integrations/whatsapp/config`, { headers: getAuthHeaders() });
        const waParsed = await readJsonSafe(waRes);
        if (waRes.ok && waParsed.data?.success && waParsed.data?.data) {
          const d = waParsed.data.data;
          setWhatsappPhoneNumberId(String(d.phoneNumberId || ''));
          setWhatsappApiVersion(String(d.apiVersion || 'v21.0'));
          setWhatsappHasAccessToken(Boolean(d.hasAccessToken));
          setWhatsappHasAppSecret(Boolean(d.hasAppSecret));
          setWhatsappHasVerifyToken(Boolean(d.hasVerifyToken));
        }
      } catch {
        // ignore
      }

      setStatusRefreshTick((n) => n + 1);
      window.dispatchEvent(new CustomEvent('bot_profile_refresh_request'));
      window.dispatchEvent(new CustomEvent('open_accounts_changed'));
      window.alert(
        saveParsed?.transferred
          ? 'Cuenta abierta en tu empresa con su historial de WhatsApp.'
          : 'Credenciales de WhatsApp guardadas.'
      );
    } catch (e: any) {
      if (saveStatus === 409 && saveParsed?.code === 'PHONE_NUMBER_ID_IN_USE' && saveParsed?.canTransfer) {
        // En vez de dejar el panel vacío, ofrecer abrir la cuenta aquí de forma explícita
        setPendingTransfer({
          account: saveParsed.account || null,
          message: saveParsed.error || 'Esta cuenta ya está abierta en otra empresa del CRM.',
          creds,
        });
        return;
      }
      if (saveStatus === 402 || saveParsed?.code === 'EXTRA_ACCOUNT_REQUIRES_PAY_PER_USE') {
        window.dispatchEvent(new CustomEvent('open_ecosystem_status'));
      }
      window.alert(e?.message || 'Error guardando WhatsApp');
    } finally {
      setSavingWhatsapp(false);
    }
  };

  const handleSaveWhatsAppConfig = async () => {
    if (!whatsappPhoneNumberId.trim()) {
      window.alert('Introduce el Phone Number ID.');
      return;
    }
    if (!whatsappAccessToken.trim()) {
      window.alert('Introduce el Access Token.');
      return;
    }
    if (!whatsappAppSecret.trim()) {
      window.alert('Introduce el App Secret.');
      return;
    }
    if (!whatsappVerifyToken.trim()) {
      window.alert('Introduce el Verify Token.');
      return;
    }
    await submitWhatsAppConfig(false);
  };

  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<{ selectedKey?: IntegrationChannelId }>;
      const next = ce.detail?.selectedKey;
      if (next) {
        setSelectedKey(next);
        try {
          window.localStorage.setItem('integrationSelectedKey', next);
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('integration_selected_key', handler as EventListener);
    return () => {
      window.removeEventListener('integration_selected_key', handler as EventListener);
    };
  }, []);

  useEffect(() => {
    if (selectedKey !== 'whatsapp') setWhatsappActionFeedback(null);
  }, [selectedKey]);

  const handleSaveMetaCredentials = async () => {
    if (!metaAppIdInput.trim()) {
      window.alert('Introduce el App ID de Meta.');
      return;
    }
    if (!metaAppSecretInput.trim() && !hasAppSecretOnServer) {
      window.alert(
        'Introduce la clave secreta de la app (primera vez) o carga desde server/.env reiniciando el servidor.'
      );
      return;
    }
    setSavingMetaCreds(true);
    try {
      const r = await fetch(`${API_BASE_URL}/instagram/credentials`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          metaAppId: metaAppIdInput.trim(),
          metaAppSecret: metaAppSecretInput.trim(),
        }),
      });
      const parsed = await readJsonSafe(r);
      const raw = parsed.raw || '';
      if (raw.trimStart().startsWith('<')) {
        throw new Error(
          'El servidor respondió HTML (no JSON): suele ser backend antiguo (404 "Cannot POST") o el API no está en marcha. En la raíz del proyecto ejecuta: npm run dev:all (levanta servidor :3006 y Vite :3005). O solo backend: cd server → npm run dev. Luego recarga el CRM.'
        );
      }
      if (parsed.data === null) {
        throw new Error(raw ? `Respuesta no válida (HTTP ${r.status})` : 'Respuesta vacía del servidor');
      }
      const j = parsed.data as { error?: string };
      if (!r.ok) throw new Error(j.error || 'Error al guardar');
      setMetaAppSecretInput('');
      setHasAppSecretOnServer(true);
      setOauthReady(true);
      window.alert('Credenciales guardadas en el servidor.');
    } catch (e: any) {
      window.alert(e?.message || 'No se pudo guardar.');
    } finally {
      setSavingMetaCreds(false);
    }
  };

  const ensureFacebookSdk = (appId: string, onReady: () => void) => {
    const initAndRun = () => {
      try {
        (window as any).FB.init({
          appId,
          cookie: true,
          xfbml: true,
          version: 'v21.0',
        });
      } catch (e) {
        console.warn('FB init:', e);
      }
      onReady();
    };

    if (typeof (window as any).FB === 'undefined') {
      const script = document.createElement('script');
      script.src = 'https://connect.facebook.net/es_LA/sdk.js';
      script.async = true;
      script.defer = true;
      script.onload = initAndRun;
      document.body.appendChild(script);
      return;
    }

    initAndRun();
  };

  const launchMetaBusinessLogin = async (
    channel: 'instagram' | 'messenger',
    onCode: (code: string) => Promise<void>
  ) => {
    try {
      const r = await fetch(`${API_BASE_URL}/instagram/meta`);
      const j = await r.json();
      if (!j.oauthConfigured) {
        window.alert('Guarda primero App ID y clave secreta.');
        return;
      }

      const finalAppId = metaAppIdInput || j.appId || '1868394237179539';
      const configId = metaConfigIdInput || j.businessLoginConfigId || '1083209567507083';

      const instagramScopes = [
        'pages_show_list',
        'pages_messaging',
        'pages_read_engagement',
        'pages_read_user_content',
        'pages_manage_posts',
        'pages_manage_engagement',
        'pages_manage_metadata',
        'instagram_basic',
        'instagram_manage_messages',
        'instagram_manage_comments',
        'instagram_content_publish',
      ].join(',');

      const messengerScopes = [
        'pages_show_list',
        'pages_messaging',
        'pages_read_engagement',
        'pages_read_user_content',
        'pages_manage_posts',
        'pages_manage_engagement',
        'pages_manage_metadata',
      ].join(',');

      setConnectingMetaOAuth(true);
      ensureFacebookSdk(finalAppId, () => {
        (window as any).FB.login(
          (response: any) => {
            void (async () => {
              try {
                const accessToken = response?.authResponse?.accessToken;
                if (!accessToken) {
                  if (!response?.authResponse) {
                    console.log(`Meta OAuth ${channel}: usuario canceló o no autorizó.`);
                  }
                  return;
                }
                const r = await fetch(`${API_BASE_URL}/integrations/meta/link`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                  body: JSON.stringify({ type: channel, accessToken }),
                });
                const parsed = await readJsonSafe(r);
                if (!r.ok) {
                  throw new Error(parsed.data?.error || `HTTP ${r.status}`);
                }
                await refreshIntegrationsAndProfile();
                if (channel === 'instagram') await refreshIgStatus();
                window.alert(`${channel === 'instagram' ? 'Instagram' : 'Messenger'} conectado correctamente.`);
              } catch (e: any) {
                window.alert(e?.message || `Error conectando ${channel}`);
              } finally {
                setConnectingMetaOAuth(false);
              }
            })();
          },
          {
            scope: channel === 'instagram' ? instagramScopes : messengerScopes,
            return_scopes: true,
          }
        );
      });
    } catch {
      setConnectingMetaOAuth(false);
      window.alert('No se pudo contactar al servidor.');
    }
  };

  const handleInstagramOAuthSuccess = async (code: string) => {
    const r = await fetch(`${API_BASE_URL}/instagram/oauth/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ code }),
    });
    const parsed = await readJsonSafe(r);
    if (!r.ok) {
      throw new Error(parsed.data?.error || `HTTP ${r.status}`);
    }
    await refreshIntegrationsAndProfile();
    await refreshIgStatus();
    window.alert('Instagram conectado con la configuración Aplichat (permisos completos).');
  };

  const handleMessengerOAuthSuccess = async (code: string) => {
    const r = await fetch(`${API_BASE_URL}/messenger/oauth/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ code }),
    });
    const parsed = await readJsonSafe(r);
    if (!r.ok) {
      throw new Error(parsed.data?.error || `HTTP ${r.status}`);
    }
    await refreshIntegrationsAndProfile();
    window.alert('Messenger conectado con la configuración Aplichat (permisos completos).');
  };

  const handleInstagramConnect = () => {
    void launchMetaBusinessLogin('instagram', async (code) => {
      try {
        await handleInstagramOAuthSuccess(code);
      } catch (e: any) {
        window.alert(e?.message || 'Error conectando Instagram');
      }
    });
  };

  const handleMessengerConnect = () => {
    void launchMetaBusinessLogin('messenger', async (code) => {
      try {
        await handleMessengerOAuthSuccess(code);
      } catch (e: any) {
        window.alert(e?.message || 'Error conectando Messenger');
      }
    });
  };

  const refreshIgStatus = async () => {
    setRefreshingIg(true);
    try {
      const r = await fetch(`${API_BASE_URL}/instagram/status`, { headers: getAuthHeaders() });
      const st = await r.json();
      setIgStatus(st);
    } catch {
      // ignore
    } finally {
      setRefreshingIg(false);
    }
  };

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(t);
  }, []);

  const formatRemainingTime = (expiresAt?: string) => {
    if (!expiresAt) return null;
    const expiresMs = Date.parse(expiresAt);
    if (!Number.isFinite(expiresMs)) return null;
    const diff = expiresMs - nowMs;
    if (diff <= 0) return 'Token caducado';

    const totalMinutes = Math.floor(diff / 60000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const handleSaveManualToken = async () => {
    if (!manualUserToken.trim()) {
      window.alert('Pega el User Access Token de Graph API.');
      return;
    }

    const expiresInDaysNum = Number.parseInt(manualExpiresInDays || '0', 10);
    const payload: Record<string, any> = {
      userAccessToken: manualUserToken.trim(),
    };

    if (manualFacebookPageId.trim()) payload.facebookPageId = manualFacebookPageId.trim();
    if (manualInstagramBusinessId.trim()) payload.instagramBusinessAccountId = manualInstagramBusinessId.trim();
    if (manualExpiresAtIso.trim()) payload.expiresAtIso = manualExpiresAtIso.trim();
    if (Number.isFinite(expiresInDaysNum) && expiresInDaysNum > 0) payload.expiresInDays = expiresInDaysNum;

    setSavingManualToken(true);
    try {
      const r = await fetch(`${API_BASE_URL}/instagram/connection/manual`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(payload),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || 'No se pudo guardar el token manual');

      setManualUserToken('');
      await refreshIgStatus();
      const integ = await fetch(`${API_BASE_URL}/integrations/status`, { headers: getAuthHeaders() }).then((res) => res.json());
      setIntegrationsStatus(integ);
      window.dispatchEvent(new CustomEvent('bot_profile_refresh_request'));
      window.alert('Token manual guardado correctamente.');
    } catch (e: any) {
      window.alert(e?.message || 'Error guardando token manual');
    } finally {
      setSavingManualToken(false);
    }
  };

  const renderChannelRail = () => (
    <aside className="w-full lg:w-[260px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#252524] bg-[#111111] flex flex-col lg:max-h-[calc(100vh-220px)]">
      <div className="p-3 lg:p-4 border-b border-[#252524] shrink-0">
        <h3 className="text-[#00ff00] font-bold text-xs uppercase tracking-wider">Conectar canales</h3>
        <p className="text-[10px] text-[#8696a0] mt-1 leading-snug hidden sm:block">
          Elige una red y sigue los pasos.
        </p>
      </div>

      <nav className="flex flex-row lg:flex-col p-2 lg:p-3 gap-1 min-w-0 overflow-x-auto lg:overflow-y-auto custom-scrollbar lg:flex-1">
        {INTEGRATION_ITEMS.map((ch) => {
          const active = ch.key === selectedKey;
          const connected = Boolean(integrationsStatus?.channels?.[ch.key]?.connected);
          return (
            <button
              key={ch.key}
              type="button"
              onClick={() => {
                setSelectedKey(ch.key);
                try {
                  window.localStorage.setItem('integrationSelectedKey', ch.key);
                  const u = new URL(window.location.href);
                  u.searchParams.set('integrationSelectedKey', ch.key);
                  window.history.replaceState(
                    {},
                    '',
                    `${u.pathname}${u.search}${u.hash}`
                  );
                  window.dispatchEvent(
                    new CustomEvent('integration_selected_key', {
                      detail: { selectedKey: ch.key },
                    })
                  );
                } catch {
                  // ignore
                }
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all shrink-0 lg:shrink lg:w-full border ${
                active
                  ? 'bg-[#00ff00]/10 border-[#00ff00]/50 shadow-[0_0_20px_rgba(0,255,0,0.08)]'
                  : 'border-transparent hover:bg-white/5 hover:border-[#2a2a2a]'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center border overflow-hidden shrink-0 ${
                  active ? 'border-[#00ff00]/40 bg-[#1a1a1a]' : 'border-[#252524] bg-[#161616]'
                }`}
              >
                <div className="w-8 h-8">
                  <IntegrationChannelIcon
                    label={ch.name}
                    file={ch.iconFile}
                    fallbackEmoji={ch.name.slice(0, 1)}
                  />
                </div>
              </div>
              <div className="min-w-0 pr-1">
                <div className={`font-bold text-sm truncate ${active ? 'text-white' : 'text-[#d1d7db]'}`}>
                  {ch.name}
                </div>
                {connected && (
                  <div className="text-[10px] font-semibold text-[#00ff00] flex items-center gap-0.5 mt-1">
                    <Check className="w-3 h-3" /> Conectado
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </nav>
    </aside>
  );

  const StepShell: React.FC<{ n: number; title: string; children: React.ReactNode }> = ({
    n,
    title,
    children,
  }) => (
    <div className="rounded-2xl border border-[#2a2a2a] bg-[#101010] overflow-hidden shadow-sm">
      <div className="flex items-center gap-3 px-4 py-3 bg-[#1a1a1a] border-b border-[#2a2a2a]">
        <span className="w-9 h-9 rounded-full bg-[#00ff00] text-black font-black text-sm flex items-center justify-center shrink-0">
          {n}
        </span>
        <h3 className="font-bold text-white text-[15px] leading-snug">{title}</h3>
      </div>
      <div className="p-4 space-y-3 text-sm">{children}</div>
    </div>
  );

  const CopyRow: React.FC<{ label: string; value: string; tag: string }> = ({ label, value, tag }) => (
    <div className="rounded-xl bg-black/50 border border-[#2a2a2a] p-3">
      <div className="text-[10px] text-[#8696a0] uppercase font-bold tracking-wider mb-1">{label}</div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <code className="text-[11px] text-[#00ff00]/90 break-all flex-1">{value}</code>
        <button
          type="button"
          onClick={() => copyLine(tag, value)}
          className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#252524] text-white text-xs font-bold hover:bg-[#313d45] border border-[#313d45]"
        >
          {copied === tag ? (
            <Check className="w-3.5 h-3.5 text-[#00ff00]" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          {copied === tag ? 'Copiado' : 'Copiar'}
        </button>
      </div>
    </div>
  );

  const renderMetaCreds = (accent: 'green' | 'blue') => {
    const border = accent === 'blue' ? 'border-[#313d45]' : 'border-[#313d45]';
    const btnBg = accent === 'blue' ? 'bg-[#0084FF] text-white' : 'bg-[#00ff00] text-black';
    const btnHover = accent === 'blue' ? 'hover:bg-[#006edc]' : 'hover:bg-[#00cc00]';
    const titleColor = accent === 'blue' ? 'text-[#b8d4f0]' : 'text-white';

    return (
      <div className={`rounded-xl ${border} bg-[#111b21]/80 px-4 py-4 space-y-3`}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className={`text-white font-bold text-sm ${titleColor}`}>Credenciales de la app Meta</h3>
            <p className="text-[11px] text-[#8696a0] mt-0.5">
              developers.facebook.com → tu app → <strong className="text-[#d1d7db]">Configuración → Básico</strong>
            </p>
          </div>
          {oauthReady && <span className="text-[11px] font-bold text-[#00ff00] shrink-0">OAuth listo</span>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">App ID</span>
            <input
              type="text"
              value={metaAppIdInput}
              onChange={(e) => setMetaAppIdInput(e.target.value)}
              placeholder="Pega el App ID (Configuración → Básico en Meta)"
              className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#00ff00]/50"
              autoComplete="off"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Clave secreta</span>
            <input
              type="password"
              value={metaAppSecretInput}
              onChange={(e) => setMetaAppSecretInput(e.target.value)}
              placeholder={hasAppSecretOnServer ? 'Dejar vacío para no cambiar' : 'Pega la clave secreta'}
              className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#00ff00]/50"
              autoComplete="new-password"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSaveMetaCredentials()}
            disabled={savingMetaCreds}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl ${btnBg} font-bold text-sm ${btnHover} disabled:opacity-50`}
          >
            {savingMetaCreds ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Guardar credenciales
          </button>
          <span className="text-[10px] text-[#8696a0] max-w-md">
            Se almacenan en la base de datos del servidor.
          </span>
        </div>
      </div>
    );
  };

  const renderInstagramPanel = () => {
    return (
      <div className="space-y-5 animate-in fade-in duration-200">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Conectar Instagram</h2>
            <p className="text-[#8696a0] text-sm mt-2 max-w-2xl leading-relaxed">
              Para que Instagram funcione en este CRM, usa OAuth de Meta y suscribe los mensajes con webhook.
            </p>
          </div>
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl shrink-0 flex items-center justify-center border-2 border-[#E4405F]/40 bg-[#111b21]">
            <div className="w-10 h-10 sm:w-12 sm:h-12">
              <IntegrationChannelIcon label="Instagram" file="instagram.png" fallbackEmoji="📸" />
            </div>
          </div>
        </div>

        {renderMetaCreds('green')}

        <div className="rounded-xl border border-[#313d45] bg-[#111b21]/80 px-4 py-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
            <div>
              <h3 className="text-white font-bold text-sm">Token manual de Graph API</h3>
              <p className="text-[11px] text-[#8696a0] mt-0.5">
                Pega un <strong className="text-[#d1d7db]">User Access Token</strong> para restaurar conexión y contador sin OAuth.
              </p>
            </div>
            {igStatus?.expiresAt && (
              <div className="text-[11px] text-right">
                <div className="text-[#8696a0]">Caduca en</div>
                <div className="font-bold text-[#00ff00]">{formatRemainingTime(igStatus.expiresAt) || '—'}</div>
              </div>
            )}
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">User Access Token</span>
            <textarea
              value={manualUserToken}
              onChange={(e) => setManualUserToken(e.target.value)}
              placeholder="EAA... (Graph API Explorer)"
              className="w-full min-h-[92px] rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-xs text-white placeholder:text-white/30 outline-none focus:border-[#00ff00]/50"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Facebook Page ID (opcional)</span>
              <input
                type="text"
                value={manualFacebookPageId}
                onChange={(e) => setManualFacebookPageId(e.target.value)}
                placeholder="ID de página"
                className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#00ff00]/50"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Instagram Business ID (opcional)</span>
              <input
                type="text"
                value={manualInstagramBusinessId}
                onChange={(e) => setManualInstagramBusinessId(e.target.value)}
                placeholder="ID de cuenta IG business"
                className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#00ff00]/50"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Caduca en días (opcional)</span>
              <input
                type="number"
                min={1}
                value={manualExpiresInDays}
                onChange={(e) => setManualExpiresInDays(e.target.value)}
                placeholder="60"
                className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#00ff00]/50"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Fecha exacta ISO (opcional)</span>
              <input
                type="text"
                value={manualExpiresAtIso}
                onChange={(e) => setManualExpiresAtIso(e.target.value)}
                placeholder="2026-12-31T23:59:59.000Z"
                className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#00ff00]/50"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSaveManualToken()}
              disabled={savingManualToken}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00ff00] text-black font-bold text-sm hover:bg-[#00cc00] disabled:opacity-50"
            >
              {savingManualToken ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Guardar token manual
            </button>
            {igStatus?.expiresAt && (
              <span className="text-[11px] text-[#8696a0]">
                Expira: <span className="text-[#d1d7db]">{new Date(igStatus.expiresAt).toLocaleString()}</span>
              </span>
            )}
          </div>
        </div>

        <StepShell n={1} title="Configura el webhook en Meta">
          <p className="text-[#8696a0] text-[13px] leading-relaxed">
            En Meta, añade la suscripción de eventos del campo <strong>messages</strong> para tu página.
            El servidor recibirá esos DMs.
          </p>
          <CopyRow label="URL del webhook (backend)" value={webhookPublicUrl} tag="ig-webhook" />
          <div className="rounded-xl bg-black/50 border border-[#2a2a2a] p-3">
            <div className="text-[10px] text-[#8696a0] uppercase font-bold tracking-wider mb-1">Verify token</div>
            <div className="text-[11px] text-[#d1d7db] leading-relaxed">
              Mismo valor que <code className="text-[#00ff00]/90">WHATSAPP_VERIFY_TOKEN</code> o{' '}
              <code className="text-[#00ff00]/90">INSTAGRAM_VERIFY_TOKEN</code> en <code className="text-[#00ff00]/90">server/.env</code>.
            </div>
          </div>
        </StepShell>

        <StepShell n={2} title="Conecta con Meta (OAuth)">
          <p className="text-[#8696a0] text-[13px] leading-relaxed">
            Se abrirá el diálogo de Meta con la configuración Aplichat (mismos permisos que WhatsApp).
            Debes ver comentarios, publicaciones y mensajes de Instagram.
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={handleInstagramConnect}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-bold text-sm text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: `linear-gradient(135deg, #f09433 0%, #e6683c 35%, #dc2743 65%, #bc1888 100%)` }}
              disabled={Boolean(channelConnected) || connectingMetaOAuth}
            >
              {connectingMetaOAuth ? 'Conectando…' : 'Continuar con Instagram'}
            </button>
            <button
              type="button"
              onClick={() => void refreshIgStatus()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#252524] text-white text-xs font-bold border border-[#313d45] hover:bg-[#2a2a2a]"
              disabled={refreshingIg}
            >
              <RefreshCw className={`w-4 h-4 ${refreshingIg ? 'animate-spin' : ''}`} />
              Actualizar estado
            </button>
          </div>
          {channelConnected && (
            <div className="text-[11px] text-[#d1f7d5] mt-2">
              <Check className="inline-block w-3.5 h-3.5 mr-1 text-[#00ff00]" /> Instagram conectado
            </div>
          )}
        </StepShell>

        <StepShell n={3} title="URL de retorno OAuth (callback)">
          <p className="text-[11px] text-[#8696a0] leading-relaxed">
            En Meta → Facebook Login → Configuración, registra esta URI exacta.
          </p>
          <CopyRow label="OAuth callback" value={oauthCallbackUrl} tag="ig-oauth" />
        </StepShell>
      </div>
    );
  };

  const renderMessengerPanel = () => {
    return (
      <div className="space-y-5 animate-in fade-in duration-200">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Conectar Facebook Messenger</h2>
            <p className="text-[#8696a0] text-sm mt-2 max-w-2xl leading-relaxed">
              Messenger usa la misma sesión Meta que Instagram. Los mensajes entran por el mismo webhook del backend.
            </p>
          </div>
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl shrink-0 flex items-center justify-center border-2 border-[#0084FF]/40 bg-[#111b21]">
            <div className="w-10 h-10 sm:w-12 sm:h-12">
              <IntegrationChannelIcon label="Messenger" file="messenger.png" fallbackEmoji="💬" />
            </div>
          </div>
        </div>

        {renderMetaCreds('blue')}

        <div
          className={`rounded-xl px-4 py-3 text-sm flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between ${
            channelConnected ? 'border border-[#00ff00]/35 bg-[#00ff00]/10 text-[#d1f7d5]' : 'border border-amber-500/35 bg-amber-950/40 text-amber-100'
          }`}
        >
          <span>
            <strong className="text-white">
              {channelConnected ? 'Messenger listo en el servidor' : 'Aún falta conexión'}
            </strong>{' '}
            — verify token + token de página deben estar en el servidor.
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedKey('messenger');
              // refresh from next mount cycle
              window.location.reload();
            }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1a1a1a] text-[#d1f7d5] text-xs font-bold border border-[#00ff00]/30 hover:bg-[#252524]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Comprobar de nuevo
          </button>
        </div>

        <StepShell n={1} title="Configura el webhook + suscripciones en Meta">
          <p className="text-[#8696a0] text-[13px] leading-relaxed">
            En tu app de Meta (Messenger) asegúrate de suscribirte a <strong>messages</strong> para la página.
          </p>
          <CopyRow label="URL del webhook (backend)" value={webhookPublicUrl} tag="ms-webhook" />
        </StepShell>

        <StepShell n={2} title="Conecta con Meta (OAuth)">
          <p className="text-[#8696a0] text-[13px] leading-relaxed">
            El CRM abrirá login de Facebook con permisos de mensajería.
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={handleMessengerConnect}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-bold text-sm text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
              style={{ backgroundColor: '#0084FF' }}
            >
              {channelConnected ? 'Reconectar Messenger' : 'Continuar con Messenger'}
            </button>
          </div>
          {channelConnected && (
            <div className="text-[11px] text-[#d1f7d5] mt-2">
              <Check className="inline-block w-3.5 h-3.5 mr-1 text-[#00ff00]" /> Messenger conectado
            </div>
          )}
        </StepShell>

        <StepShell n={3} title="URL de retorno OAuth (callback)">
          <p className="text-[11px] text-[#8696a0] leading-relaxed">
            En Meta → Facebook Login → Configuración, registra esta URI exacta.
          </p>
          <CopyRow label="OAuth callback" value={oauthCallbackUrl} tag="ms-oauth-callback" />
        </StepShell>

        <StepShell n={3} title="Prueba">
          <p className="text-[#8696a0] text-[13px] leading-relaxed">
            Entra a Messenger como usuario normal y escribe a tu página. Luego recarga el CRM.
          </p>
        </StepShell>
      </div>
    );
  };

  const renderGenericPanel = () => {
    return (
      <div className="flex flex-col items-center justify-center py-12 opacity-40">
        <Loader2 className="w-12 h-12 animate-spin mb-4" />
        <p className="text-sm font-bold italic">Cargando configuración...</p>
      </div>
    );
  };

  const renderChannelPanel = () => {
    const item = INTEGRATION_ITEMS.find((x) => x.key === selectedKey);
    const connected = integrationsStatus?.channels?.[selectedKey]?.connected === true;
    const showEasyMode = ['whatsapp', 'messenger', 'instagram'].includes(selectedKey);
    
    // Nueva ubicación para que todos la vean
    const isConnected = isWhatsAppConnected;

    const ContinueButton = () => {
      const baseBtn =
        'inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-bold text-sm text-white shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98]';

      if (showEasyMode && connectionMode === 'easy') {
        // WhatsApp usa la tarjeta Embedded Signup (enlace Meta + Facebook) en Checklist
        if (selectedKey === 'whatsapp') return null;
        if (selectedKey === 'instagram' || selectedKey === 'messenger') {
          const isIg = selectedKey === 'instagram';
          return (
            <button
              type="button"
              onClick={isIg ? handleInstagramConnect : handleMessengerConnect}
              disabled={connectingMetaOAuth}
              className={`${baseBtn} ${isIg ? '' : 'bg-[#0084FF] hover:bg-[#0073e0] ring-4 ring-[#0084FF]/10'}`}
              style={isIg ? { background: 'linear-gradient(135deg, #f09433 0%, #e6683c 35%, #dc2743 65%, #bc1888 100%)' } : undefined}
            >
              {connectingMetaOAuth ? 'Conectando…' : isIg ? 'Conectar Instagram' : 'Conectar Messenger'}
            </button>
          );
        }
        return null;
      }

      if (selectedKey === 'whatsapp') {
        // En WhatsApp ahora usamos la tarjeta dentro de <Checklist />
        // No necesitamos botón extra al final
        return null;
      }

      const docUrl = {
        telegram: 'https://core.telegram.org/bots',
        sms: 'https://www.twilio.com/docs/sms',
        email: 'https://console.cloud.google.com/apis/library/gmail.googleapis.com',
        tiktok: 'https://developers.tiktok.com/',
        leeme: '',
      }[selectedKey] || '';

      return (
        <button
          type="button"
          onClick={() => docUrl && window.open(docUrl, '_blank')}
          className={baseBtn}
          style={{ backgroundColor: item?.brandColor ?? '#666' }}
          disabled={!docUrl || connected}
        >
          {connected ? 'Ya configurado' : selectedKey === 'leeme' ? 'Pendiente' : `Continuar con ${item?.name ?? selectedKey}`}
        </button>
      );
    };

    const Checklist = () => {
      if (selectedKey === 'whatsapp') {
        if (connectionMode === 'easy') {
          if (isConnected) {
          return (
            <div className="space-y-6 pt-2 animate-in fade-in duration-300">
              {/* Tarjeta de Estado Conectado (Estilo SendPulse) */}
              <div className={`p-6 rounded-3xl border flex flex-col items-center text-center ${
                isLight ? 'bg-green-50/60 border-green-200' : 'bg-green-500/5 border-green-500/10'
              }`}>
                <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4 shadow-lg shadow-green-500/20">
                  <Check className="w-8 h-8 text-green-500" />
                </div>
                <h4 className={`font-bold text-lg ${isLight ? 'text-gray-900' : 'text-white'}`}>WhatsApp conectado</h4>
                <p className={`text-sm mt-1 max-w-sm ${isLight ? 'text-gray-600' : 'text-[#8696a0]'}`}>
                  Tu cuenta está vinculada y lista. Solo se permite <span className={`font-semibold ${isLight ? 'text-gray-900' : 'text-white'}`}>1 cuenta incluida</span> por ahora.
                </p>

                <div className="mt-6 w-full grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Estado', value: 'Activo', valueClass: 'text-green-600 dark:text-green-400' },
                    { label: 'Plan', value: '1 cuenta incluida', valueClass: isLight ? 'text-gray-900' : 'text-white' },
                    { label: 'Número ID', value: whatsappPhoneNumberId || 'Vinculado', valueClass: isLight ? 'text-gray-900' : 'text-white' },
                  ].map((stat) => (
                    <div key={stat.label} className={`p-3 rounded-2xl border text-left overflow-hidden ${
                      isLight ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10'
                    }`}>
                      <div className={`text-[10px] uppercase font-bold tracking-wider ${isLight ? 'text-gray-500' : 'text-[#8696a0]'}`}>{stat.label}</div>
                      <div className={`text-sm font-semibold truncate ${stat.valueClass}`}>{stat.value}</div>
                    </div>
                  ))}
                </div>

                <div className={`mt-4 w-full p-4 rounded-2xl border text-left ${
                  isLight ? 'bg-white border-gray-200' : 'bg-[#0f1418] border-white/10'
                }`}>
                  <p className={`text-[11px] uppercase tracking-wider font-bold ${isLight ? 'text-gray-500' : 'text-[#8696a0]'}`}>Añadir más cuentas</p>
                  <p className={`text-sm mt-1 leading-relaxed ${isLight ? 'text-gray-700' : 'text-[#d1d7db]'}`}>
                    Para agregar otra cuenta de WhatsApp se habilita por <span className="text-[#128c4a] dark:text-[#25D366] font-semibold">consumo</span> (costo real de Meta por uso).
                    Consulta el detalle en <span className={`font-semibold ${isLight ? 'text-gray-900' : 'text-white'}`}>Estatus de ecosistema</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => { try { window.dispatchEvent(new CustomEvent('open_ecosystem_status')); } catch {} }}
                    className={`mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold transition-colors ${
                      isLight
                        ? 'bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-800'
                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
                    }`}
                  >
                    Ver consumo / agregar por uso
                  </button>
                </div>
              </div>

                <div className="mt-8 flex flex-col sm:flex-row gap-3 w-full justify-center">
                  <button
                    type="button"
                    onClick={handleRegisterWhatsAppPhone}
                    disabled={savingWhatsapp}
                    className="px-8 py-3 rounded-2xl bg-[#25D366]/15 border border-[#25D366]/30 text-[#25D366] text-sm font-bold hover:bg-[#25D366]/25 transition-all active:scale-[0.98] disabled:opacity-60"
                  >
                    {savingWhatsapp ? 'Registrando...' : 'Registrar número en Meta'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDisconnectWhatsApp}
                    disabled={savingWhatsapp}
                    className="px-8 py-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm font-bold hover:bg-red-500/20 transition-all active:scale-[0.98]"
                  >
                    {savingWhatsapp ? 'Desconectando...' : 'Desvincular Cuenta de Meta'}
                  </button>
                </div>
            </div>
          );
        }

        return (
          <div className="space-y-6 pt-2">
             <div className="flex items-start gap-4 p-5 bg-blue-500/5 border border-blue-500/10 rounded-2xl">
                <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                   <Check className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                   <h4 className="text-white font-bold text-sm">Método recomendado (1-Click)</h4>
                   <p className="text-xs text-[#8696a0] mt-1 leading-relaxed">
                      Usa el flujo oficial de Meta para conectar tu número de negocio automáticamente.
                      Sin configurar webhooks, ni copiar tokens manuales.
                   </p>
                </div>
             </div>

             <div className="grid grid-cols-1 gap-4">
                {[
                  "Inicia sesión con tu cuenta de Facebook Business.",
                  "Selecciona tu cuenta de WhatsApp Business (WABA).",
                  "Vincula el número y ¡listo! El CRM se configurará solo."
                ].map((step, i) => (
                  <div key={i} className="flex items-center gap-3 text-xs text-[#d1d7db]">
                     <div className="w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center font-bold text-[10px]">{i+1}</div>
                     <span>{step}</span>
                  </div>
                ))}
             </div>

             <button
               onClick={handleFacebookLogin}
               className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold text-sm transition-all shadow-lg hover:shadow-blue-500/20 active:scale-[0.98]"
             >
                <Facebook className="w-5 h-5 fill-current" />
                Iniciar sesión con Facebook
             </button>
          </div>
        );
      }

      // MODO MANUAL
      return (
        <div className="space-y-4">
          <div className={`p-4 rounded-xl border ${isLight ? 'border-gray-200 bg-white' : 'border-white/10 bg-black/20'}`}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
              <div className={`font-semibold text-sm ${isLight ? 'text-gray-900' : 'text-[#d1d7db]'}`}>Registro Manual de Credenciales</div>
              <a
                href="https://developers.facebook.com/?no_redirect=true"
                target="_blank"
                className={`inline-flex shrink-0 items-center justify-center gap-2 px-4 py-2 rounded-xl font-semibold text-[11px] border transition-colors ${
                  isLight
                    ? 'text-gray-700 border-gray-200 bg-gray-50 hover:bg-gray-100'
                    : 'text-[#d1d7db] border-white/10 bg-white/5 hover:bg-white/10'
                }`}
              >
                <ExternalLink className="w-3 h-3" />
                Meta for Developers
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label: "Phone Number ID", value: whatsappPhoneNumberId, setter: setWhatsappPhoneNumberId, placeholder: "Ej: 123456789012345" },
                { label: "Meta Configuration ID", value: metaConfigIdInput, setter: setMetaConfigIdInput, placeholder: "Obtenlo en Meta Developers > Login for Business" },
                { label: "API Version", value: whatsappApiVersion, setter: setWhatsappApiVersion, placeholder: "v21.0" },
                { label: "Access Token", value: whatsappAccessToken, setter: setWhatsappAccessToken, placeholder: whatsappHasAccessToken ? 'Reemplazar token...' : 'Pega tu token aquí', has: whatsappHasAccessToken },
                { label: "App Secret", value: whatsappAppSecret, setter: setWhatsappAppSecret, placeholder: whatsappHasAppSecret ? 'Reemplazar app secret...' : 'Pega la clave secreta de tu App Meta', has: whatsappHasAppSecret },
                { label: "Verify Token", value: whatsappVerifyToken, setter: setWhatsappVerifyToken, placeholder: whatsappHasVerifyToken ? 'Reemplazar verify token...' : 'Crea un string secreto', has: whatsappHasVerifyToken },
              ].map((input, i) => (
                <label key={i} className={`text-[11px] font-bold uppercase tracking-wider ${isLight ? 'text-gray-500' : 'text-[#8696a0]'}`}>
                  {input.label} {input.has && <span className="text-blue-500 capitalize">(Guardado)</span>}
                  <input
                    value={input.value}
                    onChange={(e) => input.setter(e.target.value)}
                    className={`mt-1.5 w-full px-4 py-3 rounded-xl border text-[13px] outline-none transition-colors ${
                      isLight
                        ? 'bg-gray-50 border-gray-200 text-gray-900 focus:border-blue-500/60'
                        : 'bg-black/40 border-white/10 text-[#d1d7db] focus:border-blue-500/50'
                    }`}
                    placeholder={input.placeholder}
                  />
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={handleSaveWhatsAppConfig}
              disabled={savingWhatsapp}
              className="mt-5 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm text-white shadow-lg transition-all active:scale-[0.98] bg-[#25D366] hover:bg-[#20bd5c]"
            >
              {savingWhatsapp ? 'Guardando...' : 'Guardar credenciales manuales'}
            </button>

            {pendingTransfer && (
              <div
                className={`mt-4 p-4 rounded-2xl border text-left space-y-3 ${
                  isLight
                    ? 'border-amber-300 bg-amber-50 text-gray-800'
                    : 'border-amber-400/30 bg-amber-500/10 text-[#d1d7db]'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Check className="w-4 h-4 text-amber-500 shrink-0" />
                  Esta cuenta ya está abierta en otra empresa del CRM
                </div>
                <p className={`text-xs leading-relaxed ${isLight ? 'text-gray-600' : 'text-[#8696a0]'}`}>
                  {pendingTransfer.account?.name
                    ? `${pendingTransfer.account.name}${
                        pendingTransfer.account.phoneNumber ? ` · ${pendingTransfer.account.phoneNumber}` : ''
                      }`
                    : pendingTransfer.creds.phoneNumberId}
                  . Para abrirla aquí y que el panel deje de estar vacío, se validará tu Access Token ante Meta
                  y se trasladará el canal junto con sus chats de WhatsApp a tu empresa (sin duplicar el número).
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    disabled={savingWhatsapp}
                    onClick={() => void submitWhatsAppConfig(true, pendingTransfer.creds)}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5c] text-black font-extrabold text-xs transition-all disabled:opacity-60"
                  >
                    {savingWhatsapp ? 'Abriendo cuenta...' : 'Abrir esta cuenta aquí'}
                  </button>
                  <button
                    type="button"
                    disabled={savingWhatsapp}
                    onClick={() => setPendingTransfer(null)}
                    className={`px-4 py-2.5 rounded-xl border font-bold text-xs transition-colors ${
                      isLight
                        ? 'bg-white hover:bg-gray-100 border-gray-300 text-gray-700'
                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
                    }`}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            {isConnected && (
              <button
                onClick={handleDisconnectWhatsApp}
                disabled={savingWhatsapp}
                className="mt-4 w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 font-bold text-xs hover:bg-red-500/20 transition-all"
              >
                {savingWhatsapp ? 'Desconectando...' : 'Desconectar WhatsApp'}
              </button>
            )}
          </div>
        </div>
      );
    }

      if (['messenger', 'instagram'].includes(selectedKey) && connectionMode === 'easy') {
          return (
            <div className="space-y-6 pt-2 text-[#d1d7db]">
               <div className="flex items-start gap-4 p-5 bg-blue-500/5 border border-blue-500/10 rounded-2xl">
                  <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                     <Check className="w-5 h-5 text-blue-500" />
                  </div>
                  <div>
                     <h4 className="text-white font-bold text-sm">Conexión Instantánea</h4>
                     <p className="text-xs text-[#8696a0] mt-1 leading-relaxed">
                        Conecta tu página de Facebook o cuenta Business de Instagram en un clic.
                        Gestiona múltiples perfiles desde un solo centro de control.
                     </p>
                  </div>
               </div>
            </div>
          );
      }

      return (
        <ul className="list-disc list-inside space-y-2 text-[#d1d7db] text-xs">
          <li>Crea la app/bot en el proveedor oficial.</li>
          <li>Obtén credenciales y permisos necesarios.</li>
          <li>Integra con este CRM según la documentación.</li>
          <li>Prueba con un mensaje de ejemplo.</li>
        </ul>
      );
    };

    return (
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold text-white tracking-tight">
              Conectar {item?.name ?? selectedKey}
            </h2>
            <p className="text-[#8696a0] text-sm max-w-2xl leading-relaxed">
              {showEasyMode && connectionMode === 'easy'
                ? 'Flujo simplificado para usuarios finales. Conecta tu canal en menos de 1 minuto.'
                : 'Configuración avanzada para desarrolladores y control total de la integración.'}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {selectedKey === 'whatsapp' && hasPreviousAccounts && (
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('open_account_switcher'))}
                className={`rounded-2xl border px-3.5 py-3 text-left transition-colors shadow-sm ${
                  isLight
                    ? 'border-gray-200 bg-white hover:bg-gray-50 text-gray-900'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-white'
                }`}
                title="Ver y cambiar entre cuentas ya abiertas"
              >
                <div className="text-[10px] font-black uppercase tracking-[0.16em] text-[#128c4a] dark:text-[#25D366]">Cuentas abiertas</div>
                <div className={`text-[11px] mt-1 font-semibold ${isLight ? 'text-gray-700' : 'text-[#d1d7db]'}`}>Cambiar / añadir</div>
                <div className={`text-[9px] mt-0.5 ${isLight ? 'text-gray-500' : 'text-[#8696a0]'}`}>Foto, nombre y número</div>
              </button>
            )}
            {selectedKey === 'whatsapp' && !isConnected && connectionMode === 'easy' && (
              <div
                className={`rounded-2xl border p-3 sm:p-4 min-w-[200px] max-w-[250px] shadow-sm ${
                  isLight
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-[#25D366]/25 bg-[#0f1a12]'
                }`}
              >
                <div className={`text-[10px] font-black uppercase tracking-[0.18em] mb-2 ${
                  isLight ? 'text-emerald-700' : 'text-[#25D366]/80'
                }`}>Inicio rápido</div>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('open_account_switcher'))}
                  className="w-full text-left px-3 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5c] text-black font-extrabold text-sm transition-all active:scale-[0.98] shadow-md shadow-[#25D366]/10"
                >
                  Click a mi cuenta
                </button>
                <button
                  type="button"
                  onClick={handleFacebookLogin}
                  className={`w-full mt-2 text-left px-3 py-2 rounded-xl border font-semibold text-[12px] transition-colors ${
                    isLight
                      ? 'bg-white hover:bg-gray-100 border-gray-200 text-gray-800'
                      : 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
                  }`}
                >
                  Entrar ahora / añadir más
                </button>
                <p className={`mt-2 text-[10px] leading-relaxed ${isLight ? 'text-gray-500' : 'text-[#8696a0]'}`}>
                  1 cuenta incluida. Cuentas extra por consumo (Meta).
                </p>
              </div>
            )}
            <div className="w-20 h-20 rounded-3xl shrink-0 flex items-center justify-center border border-white/5 bg-white/5 shadow-2xl overflow-hidden">
              <IntegrationChannelIcon
                label={item?.name ?? 'Channel'}
                file={item?.iconFile ?? 'instagram.png'}
                fallbackEmoji="🔌"
              />
            </div>
          </div>
        </div>

        {showEasyMode && (
          <div className="flex p-1.5 bg-black/40 rounded-2xl border border-white/5 w-fit">
             <button 
               onClick={() => setConnectionMode('easy')}
               className={`px-8 py-2.5 rounded-xl text-xs font-bold transition-all ${connectionMode === 'easy' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-neutral-500 hover:text-white'}`}
             >
                Fácil (Recomendado)
             </button>
             <button 
               onClick={() => setConnectionMode('manual')}
               className={`px-8 py-2.5 rounded-xl text-xs font-bold transition-all ${connectionMode === 'manual' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-neutral-500 hover:text-white'}`}
             >
                Avanzado (Manual)
             </button>
          </div>
        )}

        <div className="rounded-3xl border border-white/5 bg-white/5 p-8 space-y-4">
          <h3 className="text-white font-bold text-sm tracking-wide uppercase opacity-50">Configuración del Canal</h3>
          <Checklist />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:justify-between pt-4">
          {!channelConnected && <ContinueButton />}
          <div className="text-xs text-[#8696a0] min-h-[1.25rem]">
            {selectedKey === 'whatsapp' && whatsappActionFeedback ? (
              <div className={`px-4 py-2 rounded-xl border ${whatsappActionFeedback.ok ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'} font-bold`}>
                {whatsappActionFeedback.message}
              </div>
            ) : channelConnected ? (
              <div className="px-4 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 font-bold">
                Canal Activo y Sincronizado
              </div>
            ) : (
              <span className="italic opacity-50">
                {showEasyMode && connectionMode === 'easy' && (selectedKey === 'instagram' || selectedKey === 'messenger')
                  ? 'Pulsa el botón para conectar tu cuenta de Meta.'
                  : 'Esperando finalización del flujo de conexión...'}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  // --- WHATSAPP EMBEDDED SIGNUP (ESTILO SENDPULSE) ---
  const META_WA_APP_ID = '1868394237179539';
  const META_WA_CONFIG_ID = '1083209567507083';

  const waSignupPendingRef = useRef<{
    code: string | null;
    phoneNumberId: string | null;
    wabaId: string | null;
  }>({ code: null, phoneNumberId: null, wabaId: null });

  const submitWhatsAppEmbeddedSignup = async () => {
    const pending = waSignupPendingRef.current;
    if (!pending.code) return;
    setSavingWhatsapp(true);
    try {
      const r = await fetch(`${API_BASE_URL}/integrations/whatsapp/embedded-signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          code: pending.code,
          phoneNumberId: pending.phoneNumberId || undefined,
          wabaId: pending.wabaId || undefined,
        }),
      });
      const parsed = await readJsonSafe(r);
      if (!r.ok) {
        const err: any = new Error(parsed.data?.error || 'Error al procesar el registro automático.');
        err.status = r.status;
        err.code = parsed.data?.code;
        throw err;
      }
      waSignupPendingRef.current = { code: null, phoneNumberId: null, wabaId: null };
      await refreshIntegrationsAndProfile();
      setWhatsappActionFeedback({
        ok: true,
        message: '¡Conexión exitosa! WhatsApp quedó vinculado en tu CRM.',
      });
    } catch (e: any) {
      if (e?.status === 409 || e?.code === 'PHONE_NUMBER_ID_IN_USE') {
        window.dispatchEvent(
          new CustomEvent('open_account_switcher', {
            detail: {
              account: parsed.data?.account || null,
              message:
                parsed.data?.error ||
                'Esta cuenta ya está abierta. Selecciónala para entrar sin volver a vincularla.',
            },
          })
        );
      } else if (e?.status === 402 || e?.code === 'EXTRA_ACCOUNT_REQUIRES_PAY_PER_USE') {
        setWhatsappActionFeedback({
          ok: false,
          message:
            'Solo se incluye 1 cuenta de WhatsApp. Para añadir otra por consumo real (Meta), actívalo en "Estatus de Ecosistema".',
        });
        window.dispatchEvent(new CustomEvent('open_ecosystem_status'));
      } else {
        window.alert(e.message);
      }
    } finally {
      setSavingWhatsapp(false);
    }
  };

  const handleFacebookLogin = async () => {
    // Embedded Signup oficial: FB.login (code) + postMessage (phone/waba) → CRM
    try {
      sessionStorage.setItem('apli_wa_embedded_pending', '1');
    } catch {
      // ignore
    }
    waSignupPendingRef.current = { code: null, phoneNumberId: null, wabaId: null };

    const appId = (metaAppIdInput || META_WA_APP_ID).trim();
    const configId = (metaConfigIdInput || META_WA_CONFIG_ID).trim();

    const onMessage = (ev: MessageEvent) => {
      const origin = String(ev.origin || '');
      if (!/facebook\.com|facebook\.net|instagram\.com/i.test(origin)) return;
      try {
        const data = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        if (!data || data.type !== 'WA_EMBEDDED_SIGNUP') return;
        const evName = String(data.event || '');
        if (
          evName !== 'FINISH' &&
          evName !== 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING' &&
          evName !== 'FINISH_ONLY_WABA'
        ) {
          return;
        }
        const d = data.data || {};
        if (d.phone_number_id) waSignupPendingRef.current.phoneNumberId = String(d.phone_number_id);
        if (d.waba_id) waSignupPendingRef.current.wabaId = String(d.waba_id);
        window.setTimeout(() => {
          void submitWhatsAppEmbeddedSignup();
        }, waSignupPendingRef.current.phoneNumberId ? 200 : 1200);
      } catch {
        // ignore
      }
    };

    window.addEventListener('message', onMessage);
    ensureFacebookSdk(appId, () => {
      (window as any).FB.login(
        (response: any) => {
          const code = response?.authResponse?.code;
          if (!code) {
            window.removeEventListener('message', onMessage);
            return;
          }
          waSignupPendingRef.current.code = String(code);
          window.setTimeout(() => {
            void submitWhatsAppEmbeddedSignup().finally(() => {
              window.removeEventListener('message', onMessage);
            });
          }, waSignupPendingRef.current.phoneNumberId ? 200 : 1200);
        },
        {
          config_id: configId,
          response_type: 'code',
          override_default_response_type: true,
          extras: {
            setup: {},
            featureType: 'whatsapp_business_app_onboarding',
            sessionInfoVersion: '3',
          },
        }
      );
    });
  };

  // Llamado cuando Meta nos da directamente el phone_number_id via evento FINISH
  const handleEmbeddedSignupWithIds = async (phoneNumberId: string, wabaId: string) => {
    waSignupPendingRef.current.phoneNumberId = phoneNumberId;
    waSignupPendingRef.current.wabaId = wabaId;
    if (waSignupPendingRef.current.code) {
      await submitWhatsAppEmbeddedSignup();
      return;
    }
    window.alert('Abre de nuevo “Iniciar Asistente Meta” para completar el código OAuth.');
  };

  const handleEmbeddedSignupSuccess = async (code: string) => {
    if (!code) return;
    waSignupPendingRef.current.code = code;
    await submitWhatsAppEmbeddedSignup();
  };

  // Permite que el selector de cuentas (o Estatus) lance el asistente de Meta
  const fbLoginRef = useRef(handleFacebookLogin);
  fbLoginRef.current = handleFacebookLogin;
  useEffect(() => {
    const onStartMeta = () => {
      void fbLoginRef.current();
    };
    window.addEventListener('start_whatsapp_embedded_signup', onStartMeta);
    return () => window.removeEventListener('start_whatsapp_embedded_signup', onStartMeta);
  }, []);

  // Callback del registro alojado de Meta (redirect_uri → apli-chats.web.app/?code=…)
  useEffect(() => {
    let cancelled = false;
    try {
      const u = new URL(window.location.href);
      const code = u.searchParams.get('code');
      if (!code) return;

      const key =
        (u.searchParams.get('integrationSelectedKey') ||
          window.localStorage.getItem('integrationSelectedKey') ||
          '').toLowerCase();
      let pending = false;
      try {
        pending = sessionStorage.getItem('apli_wa_embedded_pending') === '1';
      } catch {
        pending = false;
      }

      if (key !== 'whatsapp' && !pending) return;

      try {
        sessionStorage.removeItem('apli_wa_embedded_pending');
      } catch {
        // ignore
      }

      u.searchParams.delete('code');
      u.searchParams.delete('state');
      if (!u.searchParams.get('integrationSelectedKey')) {
        u.searchParams.set('integrationSelectedKey', 'whatsapp');
      }
      window.history.replaceState({}, '', u.toString());
      setSelectedKey('whatsapp');
      setConnectionMode('easy');

      if (!cancelled) {
        void handleEmbeddedSignupSuccess(code);
      }
    } catch {
      // ignore
    }
    return () => {
      cancelled = true;
    };
    // Solo al montar / al volver del redirect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConnectTelegram = async () => {
    if (!telegramBotToken.trim()) {
      window.alert('Pega el token del bot de Telegram.');
      return;
    }
    if (!telegramWebhookUrl.trim()) {
      window.alert('Indica la URL pública del webhook para Telegram.');
      return;
    }
    setSavingTelegram(true);
    try {
      const r = await fetch(`${API_BASE_URL}/integrations/telegram/connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          botToken: telegramBotToken.trim(),
          webhookUrl: telegramWebhookUrl.trim(),
        }),
      });
      const parsed = await readJsonSafe(r);
      if (!r.ok) {
        const serverMsg =
          parsed.data?.error ||
          parsed.data?.message ||
          (parsed.raw?.startsWith('<!DOCTYPE') ? 'El backend devolvió HTML. Reinicia el backend para cargar las rutas de Telegram.' : '') ||
          `HTTP ${r.status}`;
        throw new Error(serverMsg);
      }
      if (!parsed.data) {
        throw new Error('Respuesta inválida del servidor al conectar Telegram.');
      }
      setTelegramBotToken('');
      const [tg, integ] = await Promise.all([
        fetch(`${API_BASE_URL}/integrations/telegram/status`, { headers: getAuthHeaders() }).then((x) => x.json()),
        fetch(`${API_BASE_URL}/integrations/status`, { headers: getAuthHeaders() }).then((x) => x.json()),
      ]);
      setTelegramStatus(tg);
      setIntegrationsStatus(integ);
      window.alert('Telegram conectado correctamente.');
    } catch (e: any) {
      window.alert(e?.message || 'Error conectando Telegram');
    } finally {
      setSavingTelegram(false);
    }
  };

  const refreshIntegrationsAndProfile = async () => {
    const integ = await fetch(`${API_BASE_URL}/integrations/status?refresh=true`, {
      headers: getAuthHeaders(),
    }).then((x) => x.json());
    setIntegrationsStatus(integ);
    window.dispatchEvent(new CustomEvent('bot_profile_refresh_request'));
  };

  const handleConnectWhatsApp = async () => {
    setWhatsappActionFeedback(null);
    setSavingWhatsapp(true);
    try {
      const r = await fetch(`${API_BASE_URL}/integrations/whatsapp/connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({}),
      });
      const parsed = await readJsonSafe(r);
      if (!r.ok) {
        const serverMsg =
          parsed.data?.error ||
          parsed.data?.message ||
          (parsed.raw?.startsWith('<!DOCTYPE')
            ? 'El backend devolvió HTML. Reinicia el backend.'
            : `HTTP ${r.status}`);
        throw new Error(serverMsg);
      }

      await refreshIntegrationsAndProfile();
      setWhatsappActionFeedback({
        ok: true,
        message:
          'Ingreso correcto. WhatsApp activo; el perfil se actualizó (pestaña General) sin recargar la página.',
      });
    } catch (e: any) {
      setWhatsappActionFeedback({
        ok: false,
        message: e?.message || 'Error al activar WhatsApp. Revisa credenciales y el backend.',
      });
    } finally {
      setSavingWhatsapp(false);
    }
  };

  const handleRegisterWhatsAppPhone = async () => {
    setWhatsappActionFeedback(null);
    setSavingWhatsapp(true);
    try {
      const r = await fetch(`${API_BASE_URL}/integrations/whatsapp/register-phone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({}),
      });
      const parsed = await readJsonSafe(r);
      if (!r.ok) {
        throw new Error(parsed.data?.error || parsed.data?.message || `HTTP ${r.status}`);
      }
      await refreshIntegrationsAndProfile();
      setWhatsappActionFeedback({
        ok: true,
        message: 'Número registrado en Meta. En WhatsApp Manager debería pasar de Pendiente a Conectado.',
      });
    } catch (e: any) {
      setWhatsappActionFeedback({
        ok: false,
        message: e?.message || 'No se pudo registrar el número en Meta.',
      });
    } finally {
      setSavingWhatsapp(false);
    }
  };

  const handleDisconnectWhatsApp = async () => {
    setWhatsappActionFeedback(null);
    setSavingWhatsapp(true);
    try {
      const r = await fetch(`${API_BASE_URL}/integrations/whatsapp/disconnect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({}),
      });
      const parsed = await readJsonSafe(r);
      if (!r.ok) {
        const serverMsg =
          parsed.data?.error ||
          parsed.data?.message ||
          (parsed.raw?.startsWith('<!DOCTYPE')
            ? 'El backend devolvió HTML. Reinicia el backend.'
            : `HTTP ${r.status}`);
        throw new Error(serverMsg);
      }

      await refreshIntegrationsAndProfile();
      setWhatsappActionFeedback({
        ok: true,
        message: 'WhatsApp desconectado en el CRM. El perfil se limpió en pantalla.',
      });
    } catch (e: any) {
      setWhatsappActionFeedback({
        ok: false,
        message: e?.message || 'No se pudo desconectar WhatsApp.',
      });
    } finally {
      setSavingWhatsapp(false);
    }
  };

  const renderTelegramPanel = () => {
    const connected = telegramStatus?.connected === true;
    return (
      <div className="space-y-5 animate-in fade-in duration-200">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Conectar Telegram</h2>
            <p className="text-[#8696a0] text-sm mt-2 max-w-2xl leading-relaxed">
              Pega el token de @BotFather y registra un webhook público para recibir mensajes en el CRM.
            </p>
          </div>
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl shrink-0 flex items-center justify-center border-2 border-[#26A5E4]/40 bg-[#111b21]">
            <div className="w-10 h-10 sm:w-12 sm:h-12">
              <IntegrationChannelIcon label="Telegram" file="telegram.png" fallbackEmoji="✈️" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#313d45] bg-[#111b21]/80 p-4 space-y-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Bot token</span>
            <input
              type="password"
              value={telegramBotToken}
              onChange={(e) => setTelegramBotToken(e.target.value)}
              placeholder="123456789:AA..."
              className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#26A5E4]"
              autoComplete="new-password"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Webhook URL pública</span>
            <input
              type="text"
              value={telegramWebhookUrl}
              onChange={(e) => setTelegramWebhookUrl(e.target.value)}
              placeholder="https://TU-NGROK.ngrok-free.app/api/webhook/telegram"
              className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#26A5E4]"
            />
          </label>
          <div className="text-[11px] text-[#8696a0]">
            Usa una URL pública HTTPS (por ejemplo ngrok), no `localhost`.
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void handleConnectTelegram()}
              disabled={savingTelegram}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-bold text-sm text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              style={{ backgroundColor: '#26A5E4' }}
            >
              {savingTelegram ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {connected ? 'Reconectar Telegram' : 'Conectar Telegram'}
            </button>
            {connected && (
              <span className="text-[11px] text-[#d1f7d5]">
                <Check className="inline-block w-3.5 h-3.5 mr-1 text-[#00ff00]" />
                @{telegramStatus?.botUsername || 'bot'} conectado
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  const handleSaveTikTokCredentials = async () => {
    if (!tiktokClientKey.trim()) {
      window.alert('Pega el Client Key de tu app en developers.tiktok.com');
      return;
    }
    setSavingTiktok(true);
    try {
      const r = await fetch(`${API_BASE_URL}/tiktok/credentials`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientKey: tiktokClientKey.trim(),
          clientSecret: tiktokClientSecret.trim() || undefined,
          businessId: tiktokBusinessId.trim() || undefined,
        }),
      });
      const parsed = await readJsonSafe(r);
      if (!r.ok) throw new Error(parsed.data?.error || 'No se pudo guardar');
      setTiktokStatus((prev) => ({ ...(prev || {}), oauthConfigured: true }));
      window.alert('Credenciales TikTok guardadas. Ahora pulsa Conectar TikTok.');
    } catch (e: any) {
      window.alert(e?.message || 'Error al guardar TikTok');
    } finally {
      setSavingTiktok(false);
    }
  };

  const handleConnectTikTok = async () => {
    setConnectingTiktok(true);
    try {
      const r = await fetch(`${API_BASE_URL}/tiktok/oauth/login`, { headers: getAuthHeaders() });
      const parsed = await readJsonSafe(r);
      if (!r.ok || !parsed.data?.url) {
        throw new Error(parsed.data?.error || 'No se pudo iniciar OAuth de TikTok');
      }
      window.location.href = parsed.data.url;
    } catch (e: any) {
      window.alert(e?.message || 'Error al conectar TikTok');
      setConnectingTiktok(false);
    }
  };

  const handleDisconnectTikTok = async () => {
    if (!window.confirm('¿Desconectar TikTok?')) return;
    setSavingTiktok(true);
    try {
      await fetch(`${API_BASE_URL}/tiktok/disconnect`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      setTiktokStatus({ connected: false, oauthConfigured: tiktokStatus?.oauthConfigured });
    } catch (e: any) {
      window.alert(e?.message || 'Error al desconectar');
    } finally {
      setSavingTiktok(false);
    }
  };

  const renderTikTokPanel = () => {
    const connected = tiktokStatus?.connected === true;
    return (
      <div className="space-y-5 animate-in fade-in duration-200">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Conectar TikTok</h2>
            <p className="text-[#8696a0] text-sm mt-2 max-w-2xl leading-relaxed">
              Publica videos (Content Posting) e inbox de mensajes (Business Messaging, requiere aprobación de TikTok).
              Crea una app en developers.tiktok.com y registra el Redirect URI del backend.
            </p>
          </div>
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl shrink-0 flex items-center justify-center border-2 border-[#FE2C55]/40 bg-[#111b21]">
            <div className="w-10 h-10 sm:w-12 sm:h-12">
              <IntegrationChannelIcon label="TikTok" file="tiktok.png" fallbackEmoji="🎵" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#313d45] bg-[#111b21]/80 p-4 space-y-3">
          <p className="text-[11px] text-[#8696a0] leading-relaxed">
            Redirect URI a registrar en TikTok:
            <br />
            <code className="text-[#d1d7db] break-all">
              {PUBLIC_API_BASE.replace(/\/api\/?$/, '')}/api/tiktok/oauth/callback
            </code>
          </p>
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Client Key</span>
            <input
              type="text"
              value={tiktokClientKey}
              onChange={(e) => setTiktokClientKey(e.target.value)}
              placeholder="Client key de la app TikTok"
              className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#FE2C55]"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Client Secret</span>
            <input
              type="password"
              value={tiktokClientSecret}
              onChange={(e) => setTiktokClientSecret(e.target.value)}
              placeholder="Client secret"
              className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#FE2C55]"
              autoComplete="new-password"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Business ID (mensajes, opcional)</span>
            <input
              type="text"
              value={tiktokBusinessId}
              onChange={(e) => setTiktokBusinessId(e.target.value)}
              placeholder="Solo si ya tienes Business Messaging aprobado"
              className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#FE2C55]"
            />
          </label>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleSaveTikTokCredentials()}
              disabled={savingTiktok}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm text-white border border-[#FE2C55]/50 disabled:opacity-50"
            >
              {savingTiktok ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Guardar credenciales
            </button>
            <button
              type="button"
              onClick={() => void handleConnectTikTok()}
              disabled={connectingTiktok}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full font-bold text-sm text-white shadow-lg disabled:opacity-50"
              style={{ backgroundColor: '#FE2C55' }}
            >
              {connectingTiktok ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {connected ? 'Reconectar TikTok' : 'Conectar TikTok'}
            </button>
            {connected && (
              <button
                type="button"
                onClick={() => void handleDisconnectTikTok()}
                className="text-xs text-red-400 underline px-2"
              >
                Desconectar
              </button>
            )}
          </div>
          {connected && (
            <p className="text-[12px] text-[#d1f7d5]">
              <Check className="inline-block w-3.5 h-3.5 mr-1 text-[#00ff00]" />
              Conectado{tiktokStatus?.displayName ? ` como ${tiktokStatus.displayName}` : ''}
            </p>
          )}
          {tiktokStatus?.messagingNote && (
            <p className="text-[11px] text-[#8696a0] leading-relaxed">{tiktokStatus.messagingNote}</p>
          )}
        </div>
      </div>
    );
  };

  const handleSaveTwilioConfig = async () => {
    if (!twilioAccountSid.trim()) {
      window.alert('Account SID es requerido.');
      return;
    }
    if (!twilioPhoneNumber.trim()) {
      window.alert('Número de teléfono de Twilio es requerido.');
      return;
    }
    if (!twilioAuthToken.trim() && !twilioStatus?.connected) {
      window.alert('Auth Token es requerido la primera vez.');
      return;
    }

    setSavingTwilio(true);
    try {
      const r = await fetch(`${API_BASE_URL}/integrations/twilio/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountSid: twilioAccountSid.trim(),
          authToken: twilioAuthToken.trim(),
          phoneNumber: twilioPhoneNumber.trim(),
        }),
      });
      const parsed = await readJsonSafe(r);
      if (!r.ok) throw new Error(parsed.data?.error || `HTTP ${r.status}`);

      setTwilioAuthToken(''); // Limpiar token local por seguridad
      
      const [tw, integ] = await Promise.all([
        fetch(`${API_BASE_URL}/integrations/twilio/config`).then(res => res.json()),
        fetch(`${API_BASE_URL}/integrations/status`).then(res => res.json()),
      ]);

      if (tw.success && tw.data) {
        setTwilioStatus({
          connected: tw.data.connected,
          phoneNumber: tw.data.phoneNumber
        });
      }
      setIntegrationsStatus(integ);
      window.dispatchEvent(new CustomEvent('bot_profile_refresh_request'));
      window.alert('Credenciales de Twilio guardadas correctamente.');
    } catch (e: any) {
      window.alert(e?.message || 'Error guardando config de Twilio');
    } finally {
      setSavingTwilio(false);
    }
  };

  const handleTestTwilio = async () => {
    if (!testTwilioRecipient.trim()) {
      window.alert('Introduce un número de destino para la prueba.');
      return;
    }
    setTestingTwilio(true);
    try {
      const r = await fetch(`${API_BASE_URL}/integrations/twilio/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: testTwilioRecipient.trim() }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Error en prueba de Twilio');
      window.alert(`✅ Mensaje de prueba enviado. SID: ${j.sid}`);
    } catch (e: any) {
      window.alert(`❌ Error en prueba: ${e.message}`);
    } finally {
      setTestingTwilio(false);
    }
  };

  const handleSaveGmailConfig = async () => {
    if (!gmailClientId.trim()) {
      window.alert('Client ID es requerido.');
      return;
    }
    if (!gmailRedirectUri.trim()) {
      window.alert('Redirect URI es requerida.');
      return;
    }
    if (!gmailClientSecret.trim() && !gmailConfig?.hasClientSecret) {
      window.alert('Client Secret es requerido la primera vez.');
      return;
    }
    setSavingGmail(true);
    try {
      const r = await fetch(`${API_BASE_URL}/integrations/gmail/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          clientId: gmailClientId.trim(),
          clientSecret: gmailClientSecret.trim(),
          redirectUri: gmailRedirectUri.trim(),
          scopes: gmailScopes.trim(),
        }),
      });
      const parsed = await readJsonSafe(r);
      if (!r.ok) throw new Error(parsed.data?.error || parsed.data?.message || `HTTP ${r.status}`);
      setGmailClientSecret('');
      const [gm, integ] = await Promise.all([
        fetch(`${API_BASE_URL}/integrations/gmail/config`, { headers: getAuthHeaders() }).then((x) => x.json()),
        fetch(`${API_BASE_URL}/integrations/status`, { headers: getAuthHeaders() }).then((x) => x.json()),
      ]);
      const gp = extractGmailConfigPayload(gm);
      if (gp) setGmailConfig(gp);
      setIntegrationsStatus(integ);
      window.alert('Credenciales Gmail guardadas desde el CRM.');
    } catch (e: any) {
      window.alert(e?.message || 'No se pudo guardar Gmail');
    } finally {
      setSavingGmail(false);
    }
  };

  const handleConnectGmail = () => {
    if (!gmailConfig?.configured) {
      window.alert('Primero guarda las credenciales Gmail (Client ID/Secret).');
      return;
    }
    try {
      const auth = JSON.parse(localStorage.getItem('crm_auth') || '{}');
      const token = auth?.token || '';
      if (!token) {
        window.alert('Sesión no encontrada. Vuelve a iniciar sesión.');
        return;
      }
      window.location.href = `${API_BASE_URL}/gmail/oauth/login?token=${encodeURIComponent(token)}`;
    } catch {
      window.alert('Sesión no encontrada. Vuelve a iniciar sesión.');
    }
  };

  const renderEmailPanel = () => {
    const configured = gmailConfig?.configured === true;
    const emailConnected = integrationsStatus?.channels?.email?.connected === true;
    return (
      <div className="space-y-5 animate-in fade-in duration-200">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Conectar Gmail</h2>
            <p className="text-[#8696a0] text-sm mt-2 max-w-2xl leading-relaxed">
              Inserta Client ID y Client Secret desde el CRM para activar OAuth de Gmail.
            </p>
          </div>
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl shrink-0 flex items-center justify-center border-2 border-[#EA4335]/40 bg-[#111b21]">
            <div className="w-10 h-10 sm:w-12 sm:h-12">
              <IntegrationChannelIcon label="Email" file="email.png" fallbackEmoji="✉️" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#313d45] bg-[#111b21]/80 p-4 space-y-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Gmail Client ID</span>
            <input
              type="text"
              value={gmailClientId}
              onChange={(e) => setGmailClientId(e.target.value)}
              placeholder="xxxxxxxx.apps.googleusercontent.com"
              className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#EA4335]"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Gmail Client Secret</span>
            <input
              type="password"
              value={gmailClientSecret}
              onChange={(e) => setGmailClientSecret(e.target.value)}
              placeholder={gmailConfig?.hasClientSecret ? 'Dejar vacío para no cambiar' : 'GOCSPX-...'}
              className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#EA4335]"
              autoComplete="new-password"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Redirect URI</span>
            <input
              type="text"
              value={gmailRedirectUri}
              onChange={(e) => setGmailRedirectUri(e.target.value)}
              className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#EA4335]"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Scopes</span>
            <textarea
              value={gmailScopes}
              onChange={(e) => setGmailScopes(e.target.value)}
              className="w-full min-h-[80px] rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-xs text-white placeholder:text-white/30 outline-none focus:border-[#EA4335]"
            />
          </label>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void handleSaveGmailConfig()}
              disabled={savingGmail}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-bold text-sm text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              style={{ backgroundColor: '#EA4335' }}
            >
              {savingGmail ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Guardar Gmail
            </button>
            {configured && (
              <span className="text-[11px] text-[#d1f7d5]">
                <Check className="inline-block w-3.5 h-3.5 mr-1 text-[#00ff00]" />
                Gmail configurado desde CRM
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap pt-1">
            <button
              type="button"
              onClick={() => handleConnectGmail()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-bold text-sm text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              style={{ backgroundColor: '#EA4335' }}
              disabled={!configured}
            >
              {emailConnected ? 'Reconectar Gmail' : 'Conectar Gmail (OAuth)'}
            </button>
            {emailConnected && (
              <span className="text-[11px] text-[#d1f7d5]">
                <Check className="inline-block w-3.5 h-3.5 mr-1 text-[#00ff00]" />
                Gmail conectado
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderSMSPanel = () => {
    const connected = twilioStatus?.connected === true;
    return (
      <div className="space-y-5 animate-in fade-in duration-200">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Conectar Twilio (SMS)</h2>
            <p className="text-[#8696a0] text-sm mt-2 max-w-2xl leading-relaxed">
              Configura las credenciales de Twilio para enviar y recibir mensajes SMS en el CRM.
            </p>
          </div>
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl shrink-0 flex items-center justify-center border-2 border-[#F22F46]/40 bg-[#111b21]">
            <div className="w-10 h-10 sm:w-12 sm:h-12">
              <IntegrationChannelIcon label="SMS" file="sms.png" fallbackEmoji="💬" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#313d45] bg-[#111b21]/80 p-4 space-y-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Twilio Account SID</span>
            <input
              type="text"
              value={twilioAccountSid}
              onChange={(e) => setTwilioAccountSid(e.target.value)}
              placeholder="AC..."
              className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#F22F46]"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Twilio Auth Token</span>
            <input
              type="password"
              value={twilioAuthToken}
              onChange={(e) => setTwilioAuthToken(e.target.value)}
              placeholder={twilioStatus?.connected ? 'Dejar vacío para no cambiar' : 'Token de Twilio'}
              className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#F22F46]"
              autoComplete="new-password"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-[#8696a0] font-semibold uppercase">Twilio Phone Number</span>
            <input
              type="text"
              value={twilioPhoneNumber}
              onChange={(e) => setTwilioPhoneNumber(e.target.value)}
              placeholder="+1..."
              className="w-full rounded-lg bg-black/50 border border-[#313d45] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-[#F22F46]"
            />
          </label>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void handleSaveTwilioConfig()}
              disabled={savingTwilio}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-bold text-sm text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              style={{ backgroundColor: '#F22F46' }}
            >
              {savingTwilio ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Guardar Twilio
            </button>
            {connected && (
              <span className="text-[11px] text-[#d1f7d5]">
                <Check className="inline-block w-3.5 h-3.5 mr-1 text-[#00ff00]" />
                Twilio conectado ({twilioStatus?.phoneNumber})
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#313d45] bg-[#111b21]/80 p-4 space-y-3 text-xs text-[#8696a0]">
          <h3 className="text-white font-bold text-sm">Configuración del Webhook</h3>
          <p>Para recibir mensajes, configura la siguiente URL en tu panel de Twilio (Phone Number → Messaging):</p>
          <CopyRow label="Webhook URL" value={twilioWebhookPublicUrl} tag="twilio_webhook" />
        </div>

        {twilioStatus?.connected && (
          <div className="rounded-xl border border-[#00ff00]/20 bg-[#111b21]/80 p-4 space-y-3">
            <h3 className="text-white font-bold text-sm">Prueba de envío</h3>
            <p className="text-xs text-[#8696a0]">Envía un mensaje de prueba para verificar tu conexión.</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={testTwilioRecipient}
                onChange={(e) => setTestTwilioRecipient(e.target.value)}
                placeholder="Número destino (+51...)"
                className="flex-1 rounded-lg bg-black/50 border border-[#313d45] px-3 py-2 text-sm text-white outline-none focus:border-[#00ff00]/50"
              />
              <button
                type="button"
                onClick={() => void handleTestTwilio()}
                disabled={testingTwilio || !testTwilioRecipient.trim()}
                className="px-4 py-2 bg-[#F22F46] text-white rounded-lg font-bold text-xs hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center gap-2"
              >
                {testingTwilio ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                Enviar prueba
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="settings-integrations-root flex flex-col lg:flex-row gap-0 min-h-[min(70vh,640px)] animate-in fade-in duration-300 rounded-2xl border border-[#252524] overflow-hidden bg-[#0d0d0d]">
      {renderChannelRail()}

      {/* Panel derecho */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#161616]">
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-6 lg:p-8">
          {['whatsapp', 'messenger', 'instagram'].includes(selectedKey)
            ? renderChannelPanel()
            : selectedKey === 'telegram'
            ? renderTelegramPanel()
            : selectedKey === 'tiktok'
            ? renderTikTokPanel()
            : selectedKey === 'email'
            ? renderEmailPanel()
            : selectedKey === 'sms'
            ? renderSMSPanel()
            : renderGenericPanel()}
        </div>

        {/* Configuración avanzada */}
        <div className="border-t border-[#252524] bg-[#141414]">
          <button
            type="button"
            onClick={() => setAdvancedOpen((o) => !o)}
            className="w-full flex items-center justify-between px-4 md:px-6 py-3 text-left text-sm font-bold text-[#8696a0] hover:text-[#d1d7db] transition-colors"
          >
            <span>Configuración avanzada (API / webhook)</span>
            <ChevronDown className={`w-5 h-5 transition-transform ${advancedOpen ? 'rotate-180' : ''}`} />
          </button>

          {advancedOpen && (
            <div className="px-4 md:px-6 pb-6 space-y-4 animate-in slide-in-from-top-2 duration-200">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] text-[#8696a0] mb-1 uppercase font-bold">Base URL</label>
                  <input
                    type="text"
                    value="https://graph.facebook.com/v21.0"
                    readOnly
                    className="w-full bg-black border border-[#252524] rounded-lg p-2 text-xs text-white outline-none focus:border-[#00ff00]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#8696a0] mb-1 uppercase font-bold">API Key / Token</label>
                  <input
                    type="text"
                    value=""
                    readOnly
                    className="w-full bg-black border border-[#252524] rounded-lg p-2 text-xs text-white outline-none focus:border-[#00ff00]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#8696a0] mb-1 uppercase font-bold">
                    Webhook URL
                  </label>
                  <input
                    type="text"
                    value={advancedWebhookUrl}
                    readOnly
                    className="w-full bg-black border border-[#252524] rounded-lg p-2 text-xs text-white outline-none focus:border-[#00ff00]"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#2a2a2a] bg-[#101010] p-4 text-xs text-[#8696a0] space-y-2">
                <p>
                  Usa esta URL en Meta. Los mensajes entran por webhook y se guardan en la BD.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

