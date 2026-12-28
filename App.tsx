import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  MessageSquare,
  MessageCircle,
  CircleDashed,
  Megaphone,
  Settings as SettingsIcon,
  LayoutDashboard,
  Layout,
  LogOut,
  Database,
  X,
  Users,
} from 'lucide-react';
import { ChatInterface } from './components/ChatInterface';
import { Dashboard } from './components/Dashboard';
import { Settings } from './components/Settings';
import { CampaignCreator } from './components/CampaignCreator';
import { GmailRemindersPanel } from './components/GmailRemindersPanel';
import { KanbanCRM } from './components/KanbanCRM';
import { WhatsAppProfileView } from './components/WhatsAppProfileView';
import Catalog from './components/Catalog';
import PopupsPush from './components/PopupsPush';
import { Login } from './components/Login';
import { Pricing } from './components/Pricing';
import CompanySetup from './components/CompanySetup';
import { EcosystemStatus } from './components/EcosystemStatus';
import { AccountSwitcher, rememberAccount, useHasPreviousAccounts, type OpenAccount } from './components/AccountSwitcher';
import { PlexusBackground } from './components/PlexusBackground';
import PublicCatalogPage from './components/PublicCatalogPage';
import PublicMesasLivePage from './components/PublicMesasLivePage';
import CatalogHostLanding from './components/CatalogHostLanding';
import {
  isCatalogPublicHost,
  parsePublicCatalogCompanyId,
  redirectCrmCatalogToPublicHost,
} from './constants/catalogPublic';
import { parsePublicMesasCompanyId } from './constants/mesasPublic';
import { BotUser, CRMStats } from './types';
import { API_BASE_URL } from './constants/api';

const BOT_PROFILE_PLACEHOLDER_AVATAR =
  'https://ui-avatars.com/api/?name=%E2%80%94&background=1f2937&color=6b7280&size=128';

const EMPTY_CHANNEL_STATS: CRMStats = {
  totalUsers: 0,
  activeChats: 0,
  botResolutionRate: 0,
  newLeadsToday: 0,
  totalDebtors: 0,
  totalAlerts: 0,
  interactivityData: [],
  leadData: [],
};

const CHANNEL_DISPLAY_NAMES: Record<string, string> = {
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  messenger: 'Messenger',
  telegram: 'Telegram',
  tiktok: 'TikTok',
  sms: 'SMS',
  email: 'Gmail',
  leeme: 'Lee.me',
};

type IntegrationChannelKey =
  | 'whatsapp'
  | 'messenger'
  | 'instagram'
  | 'telegram'
  | 'tiktok'
  | 'sms'
  | 'email'
  | 'leeme';

function appIntegrationKeyToProfileChannel(key: IntegrationChannelKey): string {
  switch (key) {
    case 'messenger':
      return 'messenger';
    case 'instagram':
      return 'instagram';
    case 'telegram':
      return 'telegram';
    case 'email':
      return 'email';
    default:
      return key;
  }
}

const isValidIntegrationKey = (key: string): key is IntegrationChannelKey =>
  key === 'whatsapp' ||
  key === 'messenger' ||
  key === 'instagram' ||
  key === 'telegram' ||
  key === 'tiktok' ||
  key === 'sms' ||
  key === 'email' ||
  key === 'leeme';

/** Canal del chat / lista (sidebar actividad). */
function readActiveIntegrationKeyFromEnv(): IntegrationChannelKey {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlKey = String(params.get('integrationSelectedKey') || '').toLowerCase();
    if (urlKey && isValidIntegrationKey(urlKey)) return urlKey;
  } catch {
    // ignore
  }
  try {
    const saved = window.localStorage.getItem('activeIntegrationKey');
    if (!saved) return 'whatsapp';
    const key = saved.toLowerCase();
    if (key && isValidIntegrationKey(key)) return key;
  } catch {
    // ignore
  }
  return 'whatsapp';
}

/**
 * Canal para avatar global + GET /bot/profile: misma prioridad que Ajustes (integración elegida),
 * no el chat. Así con ?integrationSelectedKey=email no se muestra la foto de WhatsApp abajo.
 */
function resolveIntegrationKeyForBotProfile(fallback: IntegrationChannelKey): IntegrationChannelKey {
  // Prioridad 1: Si hay un canal activo explícito pasando por el fallback, lo usamos si es válido
  if (fallback && isValidIntegrationKey(fallback)) return fallback;

  try {
    const params = new URLSearchParams(window.location.search);
    const urlKey = String(params.get('integrationSelectedKey') || '').toLowerCase();
    if (urlKey && isValidIntegrationKey(urlKey)) return urlKey;
  } catch {
    // ignore
  }
  try {
    const integ = window.localStorage.getItem('integrationSelectedKey');
    if (integ) {
      const k = integ.toLowerCase();
      if (isValidIntegrationKey(k)) return k;
    }
  } catch {
    // ignore
  }
  return fallback || 'whatsapp';
}

/** En vista Gmail del layout, nunca mostrar fotos CDN Meta / WhatsApp en la esquina (solo Gmail CRM o Google). */
function sidebarAvatarUrlForChannel(
  profileChannelApi: string,
  botProfile: { avatar?: string; channel?: string } | null
): string {
  if (
    !botProfile?.avatar?.trim() ||
    !botProfile.channel ||
    String(botProfile.channel) !== String(profileChannelApi)
  ) {
    return BOT_PROFILE_PLACEHOLDER_AVATAR;
  }
  const url = String(botProfile.avatar);
  if (String(profileChannelApi) !== 'email') return url;
  const u = url.toLowerCase();
  if (u.includes('fbcdn') || u.includes('facebook.com') || u.includes('whatsapp.net')) {
    return BOT_PROFILE_PLACEHOLDER_AVATAR;
  }
  if (u.includes('ui-avatars.com') && u.includes('00a884')) {
    return BOT_PROFILE_PLACEHOLDER_AVATAR;
  }
  if (u.includes('ui-avatars.com') && u.includes('ea4335')) return url;
  if (u.includes('googleusercontent.com')) return url;
  return BOT_PROFILE_PLACEHOLDER_AVATAR;
}

const WhatsAppLoader: React.FC<{ theme: 'dark' | 'light'; isClosing: boolean }> = ({ theme, isClosing }) => {
  return (
    <div className={`fixed inset-0 z-[9999] flex flex-col items-center justify-between bg-white transition-opacity duration-700 ease-in-out ${isClosing ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
      
      {/* Top spacer for exact centering */}
      <div className="flex-1" />

      {/* Center Logo */}
      <div className={`transition-transform duration-700 ease-in-out ${isClosing ? 'scale-90 opacity-0' : 'scale-100 opacity-100'}`}>
        <img src="/apli_chat.png?v=1789604000001" alt="Apli Chat" className="w-20 h-20 object-contain" />
      </div>

      {/* Bottom Footer */}
      <div className={`flex-1 flex flex-col justify-end items-center pb-12 transition-opacity duration-700 ${isClosing ? 'opacity-0' : 'opacity-100'}`}>
        <span className="text-[#8696a0] text-[13px] font-normal mb-1 tracking-wide">from</span>
        <div className="flex items-center gap-1.5 text-[#25D366]">
          <svg width="22" height="11" viewBox="0 0 24 12" fill="currentColor">
            <path d="M17.5,0C15.2,0 13.5,1.5 12.5,2.5C11.5,1.5 9.8,0 7.5,0C3.3,0 0,2.7 0,6C0,9.3 3.3,12 7.5,12C9.8,12 11.5,10.5 12.5,9.5C13.5,10.5 15.2,12 17.5,12C21.7,12 25,9.3 25,6C25,2.7 21.7,0 17.5,0ZM7.5,9.8C4.8,9.8 2.5,8.1 2.5,6C2.5,3.9 4.8,2.2 7.5,2.2C9.5,2.2 11.1,3.4 11.9,4.8C12,5.2 12.2,5.6 12.2,6C12.2,6.4 12,6.8 11.9,7.2C11.1,8.6 9.5,9.8 7.5,9.8ZM17.5,9.8C15.5,9.8 13.9,8.6 13.1,7.2C13,6.8 12.8,6.4 12.8,6C12.8,5.6 13,5.2 13.1,4.8C13.9,3.4 15.5,2.2 17.5,2.2C20.2,2.2 22.5,3.9 22.5,6C22.5,8.1 20.2,9.8 17.5,9.8Z" />
          </svg>
          <span className="font-semibold text-[17px] tracking-wide">Meta</span>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = String(window.localStorage.getItem('theme') || '').toLowerCase();
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [auth, setAuth] = useState<{ token: string; user: any; company: any } | null>(() => {
    try {
      const saved = window.localStorage.getItem('crm_auth');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState<'chats' | 'crm' | 'stats' | 'settings' | 'campaign' | 'catalog' | 'popups'>('chats');

  type AppTab = typeof activeTab;

  const navigateTab = useCallback((tab: AppTab, opts?: { replace?: boolean }) => {
    setActiveTab(tab);
    try {
      const url = new URL(window.location.href);
      if (tab === 'chats') url.searchParams.delete('tab');
      else url.searchParams.set('tab', tab);
      const state = { apliNav: true, tab, chatOpen: false };
      if (opts?.replace) window.history.replaceState(state, '', url.toString());
      else window.history.pushState(state, '', url.toString());
    } catch { /* ignore */ }
  }, []);

  // Historial Android/Chrome: atrás = pantalla anterior (no reiniciar).
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      const raw = String(url.searchParams.get('tab') || 'chats');
      const allowed: AppTab[] = ['chats', 'crm', 'stats', 'settings', 'campaign', 'catalog', 'popups'];
      const tab = (allowed.includes(raw as AppTab) ? raw : 'chats') as AppTab;
      setActiveTab(tab);
      window.history.replaceState({ apliNav: true, tab, chatOpen: false }, '', url.toString());
    } catch { /* ignore */ }

    const onPop = (e: PopStateEvent) => {
      const s = (e.state || {}) as { apliNav?: boolean; tab?: AppTab; chatOpen?: boolean };
      if (s?.apliNav) {
        if (s.chatOpen) {
          setActiveTab('chats');
          setIsMobileChatOpen(true);
          return;
        }
        window.dispatchEvent(new CustomEvent('apli_force_close_chat'));
        setIsMobileChatOpen(false);
        setActiveTab(s.tab || 'chats');
        return;
      }
      // Fuera del historial de la app → inicio; otro atrás ya sale/reinicia el WebView.
      try {
        window.history.replaceState({ apliNav: true, tab: 'chats', chatOpen: false }, '', window.location.pathname);
      } catch { /* ignore */ }
      window.dispatchEvent(new CustomEvent('apli_force_close_chat'));
      setIsMobileChatOpen(false);
      setActiveTab('chats');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [allUsers, setAllUsers] = useState<Record<string, BotUser[]>>({});
  const [allStats, setAllStats] = useState<Record<string, CRMStats>>({});
  const [channelConnectionMap, setChannelConnectionMap] = useState<
    Partial<Record<IntegrationChannelKey, boolean>>
  >({});
  const [primaryLoaded, setPrimaryLoaded] = useState(false);
  const [showSplash, setShowSplash] = useState(() => {
    // Si ya tenemos sesión guardada, mostramos splash mientras cargan los datos
    const saved = window.localStorage.getItem('crm_auth');
    return !!saved;
  });
  const [isSplashClosing, setIsSplashClosing] = useState(false);
  const [loadedChannels, setLoadedChannels] = useState<Set<string>>(new Set());
  const [showBotProfile, setShowBotProfile] = useState(false);
  const [showUsageModal, setShowUsageModal] = useState(false);
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);
  const hasPreviousAccounts = useHasPreviousAccounts();
  const [accountHighlight, setAccountHighlight] = useState<{
    account?: OpenAccount | null;
    message?: string | null;
  }>({ account: null, message: null });
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [isViewingPricing, setIsViewingPricing] = useState(false);
  const [botProfile, setBotProfile] = useState<any | null>(null);
  const [activeIntegrationKey, setActiveIntegrationKey] = useState<IntegrationChannelKey>(() =>
    readActiveIntegrationKeyFromEnv()
  );
  /** Integración para la que pedimos /bot/profile y el avatar inferior (alineado con Ajustes → Integraciones). */
  const [botProfileIntegrationKey, setBotProfileIntegrationKey] = useState<IntegrationChannelKey>(() =>
    resolveIntegrationKeyForBotProfile(readActiveIntegrationKeyFromEnv())
  );
  
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);
  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<{ isOpen: boolean }>;
      const open = ce.detail?.isOpen ?? false;
      setIsMobileChatOpen(open);
      try {
        const cur = window.history.state as { apliNav?: boolean; chatOpen?: boolean; tab?: string } | null;
        if (open) {
          if (!cur?.chatOpen) {
            window.history.pushState({ apliNav: true, tab: 'chats', chatOpen: true }, '');
          }
        } else if (cur?.chatOpen) {
          // Cierre desde UI: alinear historial sin disparar popstate raro
          window.history.replaceState({ apliNav: true, tab: 'chats', chatOpen: false }, '');
        }
      } catch { /* ignore */ }
    };
    window.addEventListener('chat_open_state_changed', handler);
    return () => window.removeEventListener('chat_open_state_changed', handler);
  }, []);

  const [activeSlotId, setActiveSlotId] = useState(() => {
    try {
      return window.localStorage.getItem('activeSlotId') || 'slot-1';
    } catch {
      return 'slot-1';
    }
  });

  const handleSlotChange = (slotId: string) => {
    setActiveSlotId(slotId);
    window.localStorage.setItem('activeSlotId', slotId);
    // Recargar para simular entrada a un nuevo entorno de trabajo
    window.location.reload();
  };

  // --- AUDIO NOTIFICATIONS ---
  const lastMessageIdsRef = useRef<Record<string, string>>({});
  const initialDataLoadedRef = useRef(false);
  const playedMessageIdsRef = useRef<Set<string>>(new Set());
  const globalLastSoundTimeRef = useRef<number>(0);
  const isPollingRef = useRef(false);

  const playNotificationSound = useCallback((channel: string) => {
    try {
      const now = Date.now();
      if (now - globalLastSoundTimeRef.current < 2000) return;
      globalLastSoundTimeRef.current = now;

      let soundFile = '';
      const c = String(channel).toLowerCase();

      if (c === 'whatsapp') soundFile = 'Whatsapp.mp3';
      else if (c === 'messenger' || c === 'facebook' || c === 'instagram') soundFile = 'Messenger_Instagram.mp3';
      else if (c === 'telegram') soundFile = 'Telegram.mp3';
      else if (c === 'email' || c === 'gmail') soundFile = 'GMAIL.mp3';
      else if (c === 'sms') soundFile = 'SMS.mp3';

      if (soundFile) {
        const audio = new Audio(`/Sonidos/${encodeURIComponent(soundFile)}`);
        audio.loop = false;
        audio.play().catch(e => console.warn('[Audio] Play blocked:', e));
      }
    } catch (err) {
      console.error('Error en playNotificationSound:', err);
    }
  }, []);

  // Sincronizar datos de usuario/empresa (incluye métricas de uso en tiempo real)
  const syncAuth = React.useCallback(async () => {
    if (!auth?.token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/saas/me`, {
        headers: {
          'Authorization': `Bearer ${auth.token}`,
          'x-slot-id': activeSlotId
        }
      });
      if (res.ok) {
        const data = await res.json();
        setAuth((prev: any) => {
          if (!prev) return prev;
          const updatedAuth = { ...prev, user: data.user, company: data.company };
          window.localStorage.setItem('crm_auth', JSON.stringify(updatedAuth));
          return updatedAuth;
        });
      } else if (res.status === 401) {
        handleLogout();
      }
    } catch (err) {
      console.error('Error syncing auth:', err);
    }
  }, [auth?.token, activeSlotId]);

  useEffect(() => {
    if (auth?.token) void syncAuth();
  }, [auth?.token, syncAuth]);

  useEffect(() => {
    if (showUsageModal && auth?.token) void syncAuth();
  }, [showUsageModal, auth?.token, syncAuth]);

  useEffect(() => {
    const openEcosystem = () => setShowUsageModal(true);
    window.addEventListener('open_ecosystem_status', openEcosystem);
    return () => window.removeEventListener('open_ecosystem_status', openEcosystem);
  }, []);

  useEffect(() => {
    const openSwitcher = (e: Event) => {
      const detail = (e as CustomEvent<{ account?: OpenAccount | null; message?: string | null }>)?.detail;
      setAccountHighlight({
        account: detail?.account || null,
        message: detail?.message || null,
      });
      setShowAccountSwitcher(true);
    };
    window.addEventListener('open_account_switcher', openSwitcher as EventListener);
    return () => window.removeEventListener('open_account_switcher', openSwitcher as EventListener);
  }, []);

  /** Cambia a otra cuenta abierta sin cerrar las demás (mantiene token/aislamiento por empresa). */
  const handleSwitchAccount = useCallback(async (account: OpenAccount) => {
    if (!auth?.token || !account.companyId) {
      throw new Error('No se pudo identificar la cuenta destino.');
    }
    const res = await fetch(`${API_BASE_URL}/accounts/switch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
        'x-slot-id': activeSlotId,
      },
      body: JSON.stringify({ companyId: account.companyId, slotId: account.slotId || 'slot-1' }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || !data?.token) {
      throw new Error(data?.error || 'No se pudo cambiar de cuenta.');
    }
    rememberAccount(account);
    const nextAuth = {
      token: data.token,
      user: data.user,
      company: data.company,
    };
    window.localStorage.setItem('crm_auth', JSON.stringify(nextAuth));
    window.localStorage.setItem('activeSlotId', data.slotId || account.slotId || 'slot-1');
    window.location.reload();
  }, [auth?.token, activeSlotId]);

  const handleLogin = (authData: any) => {
    setAuth(authData);
    window.localStorage.setItem('crm_auth', JSON.stringify(authData));
    setShowSplash(true); // Activar carga una vez autenticado
  };

  const handleLogout = () => {
    setAuth(null);
    window.localStorage.removeItem('crm_auth');
    setPrimaryLoaded(false);
    setLoadedChannels(new Set());
    setAllUsers({});
    setAllStats({});
    setChannelConnectionMap({});
    setBotProfile(null);
    setShowSplash(false);
    setShowSettingsModal(false);
  };

  const handleUpgrade = async (planData: any) => {
    if (!auth?.token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/saas/upgrade`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${auth.token}`,
          'x-slot-id': activeSlotId
        },
        body: JSON.stringify(planData)
      });
      if (res.ok) {
        // Refetch subscription info or just update locally
        const updatedAuth = {
          ...auth,
          company: {
            ...auth.company,
            ...planData,
            has_paid: true
          }
        };
        setAuth(updatedAuth);
        window.localStorage.setItem('crm_auth', JSON.stringify(updatedAuth));
        setIsViewingPricing(false);
      }
    } catch (err) {
      console.error('Error upgrading:', err);
    }
  };

  const handleSetupCompanyComplete = async (data: any) => {
    if (!auth?.token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/saas/setup-company`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${auth.token}`,
          'x-slot-id': activeSlotId
        },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        // Refetch o actualizar localmente
        const updatedAuth = {
          ...auth,
          company: {
            ...auth.company,
            ...data,
            onboarding_completed: true
          }
        };
        setAuth(updatedAuth);
        window.localStorage.setItem('crm_auth', JSON.stringify(updatedAuth));
      } else {
        const err = await res.json();
        throw new Error(err.error || 'Error al configurar la empresa');
      }
    } catch (err: any) {
      throw err;
    }
  };
  // ---------------------------

  // Navegación desde el chat hacia Settings -> Integrations
  React.useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<{ selectedKey?: string }>;
      const selectedKey = ce.detail?.selectedKey;

      navigateTab('settings');

      try {
        if (selectedKey) {
          window.localStorage.setItem('integrationSelectedKey', selectedKey);
        }
        window.localStorage.setItem('openIntegrationsTab', '1');
      } catch {
        // ignore
      }

      if (selectedKey) {
        // Re-lanzar el evento cuando ya está el componente montado
        window.setTimeout(() => {
          window.dispatchEvent(
            new CustomEvent('integration_selected_key', {
              detail: { selectedKey },
            })
          );
        }, 0);
      }
    };

    window.addEventListener('open_integrations_settings', handler as EventListener);

    const onChannelChanged = (e: Event) => {
      const ce = e as CustomEvent<{ selectedKey?: IntegrationChannelKey }>;
      const key = ce.detail?.selectedKey;
      if (key && isValidIntegrationKey(key) && key !== activeIntegrationKey) {
        console.log('[App] Canal cambiado via evento:', key);
        setActiveIntegrationKey(key);
      }
    };
    window.addEventListener('active_integration_channel_changed', onChannelChanged as EventListener);
    
    const onOpenCatalog = () => navigateTab('catalog');
    const onOpenPopups = () => navigateTab('popups');
    window.addEventListener('open_catalog', onOpenCatalog);
    window.addEventListener('open_popups', onOpenPopups);

    return () => {
      window.removeEventListener('open_integrations_settings', handler as EventListener);
      window.removeEventListener('active_integration_channel_changed', onChannelChanged as EventListener);
      window.removeEventListener('open_catalog', onOpenCatalog);
      window.removeEventListener('open_popups', onOpenPopups);
    };
  }, [activeIntegrationKey]);

  /** Tema global (Oscuro/Claro) */
  React.useEffect(() => {
    const apply = (t: 'dark' | 'light') => {
      try {
        window.localStorage.setItem('theme', t);
      } catch {
        // ignore
      }
      const isLight = t === 'light';
      document.documentElement.classList.toggle('theme-light', isLight);
      document.documentElement.classList.toggle('theme-dark', !isLight);
    };

    apply(theme);

    const onThemeChanged = (e: Event) => {
      const ce = e as CustomEvent<{ theme?: string }>;
      const next = String(ce.detail?.theme || '').toLowerCase();
      if (next === 'light' || next === 'dark') setTheme(next);
    };
    window.addEventListener('theme_changed', onThemeChanged as EventListener);
    return () => window.removeEventListener('theme_changed', onThemeChanged as EventListener);
  }, [theme]);

  /** Escape: cerrar modales globales y pedir a las vistas que cierren overlays (chat, difusión, etc.). */
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      setShowBotProfile(false);
      setShowSettingsModal(false);
      setShowUsageModal(false);
      window.dispatchEvent(new CustomEvent('crm_escape'));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  React.useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<{ selectedKey?: string }>;
      const raw = String(ce.detail?.selectedKey || '').toLowerCase();
      if (
        raw === 'whatsapp' ||
        raw === 'messenger' ||
        raw === 'instagram' ||
        raw === 'telegram' ||
        raw === 'tiktok' ||
        raw === 'sms' ||
        raw === 'email' ||
        raw === 'leeme'
      ) {
        setActiveIntegrationKey(raw as IntegrationChannelKey);
      }
    };
    window.addEventListener('active_integration_channel_changed', handler as EventListener);
    return () =>
      window.removeEventListener('active_integration_channel_changed', handler as EventListener);
  }, []);

  /** Ref actual del canal (evita aplicar perfiles de otra red si una fetch termina tarde). */
  const activeIntegrationKeyRef = useRef(activeIntegrationKey);
  activeIntegrationKeyRef.current = activeIntegrationKey;

  const botProfileIntegrationKeyRef = useRef(botProfileIntegrationKey);
  botProfileIntegrationKeyRef.current = botProfileIntegrationKey;

  /** Canal API para perfil del bot: según integración seleccionada en URL/Ajustes, no solo el chat. */
  const profileChannel = appIntegrationKeyToProfileChannel(botProfileIntegrationKey) as
    | 'whatsapp'
    | 'messenger'
    | 'instagram'
    | 'telegram'
    | 'email';

  const activeChannelConnected: boolean | null =
    Object.prototype.hasOwnProperty.call(channelConnectionMap, activeIntegrationKey)
      ? Boolean(channelConnectionMap[activeIntegrationKey])
      : null;
  const isActiveChannelConnected = activeChannelConnected === true;

  const sidebarAvatarSrc = React.useMemo(
    () =>
      isActiveChannelConnected
        ? sidebarAvatarUrlForChannel(profileChannel, botProfile)
        : BOT_PROFILE_PLACEHOLDER_AVATAR,
    [isActiveChannelConnected, profileChannel, botProfile]
  );

  useEffect(() => {
    // Si cambia el canal activo, forzamos limpieza inmediata del perfil para evitar datos residuales
    setBotProfile(null);
    const syncBotProfileKey = () => {
      const next = resolveIntegrationKeyForBotProfile(activeIntegrationKey);
      setBotProfileIntegrationKey(next);
    };
    syncBotProfileKey();
    window.addEventListener('integration_selected_key', syncBotProfileKey);
    window.addEventListener('popstate', syncBotProfileKey);
    return () => {
      window.removeEventListener('integration_selected_key', syncBotProfileKey);
      window.removeEventListener('popstate', syncBotProfileKey);
    };
  }, [activeIntegrationKey]);
  /** Delayed splash disappearance */
  useEffect(() => {
    // Si estamos en la carga y los datos primarios ya llegaron, cerramos el splash
    if (showSplash && primaryLoaded) {
      const timer = setTimeout(() => {
        setIsSplashClosing(true);
        setTimeout(() => {
          setShowSplash(false);
        }, 700);
      }, 1000); // 1s de splash es suficiente si ya cargó
      return () => clearTimeout(timer);
    }
  }, [showSplash, primaryLoaded]);

  /** Al entrar en Ajustes, re-leer URL/localStorage al instante (integración elegida). */
  useEffect(() => {
    if (activeTab !== 'settings') return;
    const next = resolveIntegrationKeyForBotProfile(activeIntegrationKeyRef.current);
    setBotProfileIntegrationKey((prev) => (prev === next ? prev : next));
  }, [activeTab]);

  /** 
   * Capturador de OAuth (Frontend Bridge):
   * Si la URL trae 'code' y 'state' de Instagram/Messenger, los enviamos al backend via AJAX.
   * Esto evita depender del redirect_uri del servidor que ha estado fallando por cache/localhost.
   */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    
    if (code && state && auth?.token) {
      console.log('[OAuth Bridge] Detectado código de retorno, vinculando con el servidor...');
      
      const finishOAuth = async () => {
        try {
          // Llamamos al callback del servidor como si fuera una API
          const res = await fetch(`${API_BASE_URL}/instagram/oauth/callback?code=${code}&state=${state}`, {
            headers: { 
              'Authorization': `Bearer ${auth.token}`,
              'x-slot-id': activeSlotId
            }
          });
          
          if (res.ok) {
            console.log('[OAuth Bridge] Vinculación exitosa detectada.');
            // Limpiar URL para no re-procesar
            const newUrl = window.location.origin + window.location.pathname + '?integrationSelectedKey=instagram';
            window.history.replaceState({}, '', newUrl);
            
            // Refrescar estado
            window.dispatchEvent(new CustomEvent('integration_selected_key', { detail: { selectedKey: 'instagram' } }));
            void fetchData('instagram');
          }
        } catch (err) {
          console.error('[OAuth Bridge] Error al finalizar vinculación:', err);
        }
      };
      
      void finishOAuth();
    }
  }, [auth?.token]);

  /** OAuth y enlaces con ?integrationSelectedKey= deben alinear la app con ese canal. */
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlKey = String(params.get('integrationSelectedKey') || '').toLowerCase();
      if (
        urlKey === 'whatsapp' ||
        urlKey === 'messenger' ||
        urlKey === 'instagram' ||
        urlKey === 'telegram' ||
        urlKey === 'tiktok' ||
        urlKey === 'sms' ||
        urlKey === 'email' ||
        urlKey === 'leeme'
      ) {
        setActiveIntegrationKey(urlKey as IntegrationChannelKey);
        window.localStorage.setItem('activeIntegrationKey', urlKey);
        window.localStorage.setItem('integrationSelectedKey', urlKey);
      }
    } catch {
      // ignore
    }
  }, []);

  // El backend ya devuelve conversaciones filtradas por `channel` y bloquea si no hay cuenta conectada.
  // Además, mientras la conexión de la red no esté confirmada (`true`), no mostramos nada.
  const users = isActiveChannelConnected ? allUsers[activeIntegrationKey] || [] : [];
  const stats = isActiveChannelConnected ? allStats[activeIntegrationKey] || EMPTY_CHANNEL_STATS : EMPTY_CHANNEL_STATS;
  const scopedUsers = users;
  const scopedStats = stats;

  /** Perfil alineado a la integración elegida (URL/Ajustes), no al chat si difieren. */
  const fetchBotProfile = React.useCallback(async (isManualRefresh = false, overrideKey?: IntegrationChannelKey) => {
    if (!auth?.token) return;
    const targetKey = overrideKey || botProfileIntegrationKey;
    try {
      const channel = appIntegrationKeyToProfileChannel(targetKey);
      if (!isManualRefresh) setBotProfile(null);

      // Solo agregar cache-buster en refresh manual para no bloquear HTTP cache
      const qs = new URLSearchParams({ channel });
      if (isManualRefresh) {
        qs.set('refresh', 'true');
        qs.set('_t', Date.now().toString());
      }
      const res = await fetch(`${API_BASE_URL}/bot/profile?${qs.toString()}`, {
        headers: { 
          'Authorization': `Bearer ${auth?.token}`,
          'x-slot-id': activeSlotId
        }
      });
      
      if (appIntegrationKeyToProfileChannel(botProfileIntegrationKeyRef.current) !== channel) {
        return;
      }
      if (res.ok) {
        const data = await res.json();
        const apiChannel = String(data.channel ?? channel);
        if (apiChannel !== channel) {
          setBotProfile(null);
          return;
        }
        if (typeof data.connected === 'boolean') {
          setChannelConnectionMap((prev) => ({ ...prev, [targetKey]: data.connected }));
          if (!data.connected) {
            setAllUsers((prev) => ({ ...prev, [targetKey]: [] }));
            setAllStats((prev) => ({ ...prev, [targetKey]: EMPTY_CHANNEL_STATS }));
          }
        }
        const avatarUrl = data.avatar ? (isManualRefresh ? `${data.avatar}?refresh=true&t=${Date.now()}` : data.avatar) : null;
        setBotProfile({
          name: data.name,
          avatar: avatarUrl,
          status: data.about,
          address: data.address,
          email: data.email,
          websites: data.websites,
          vertical: data.vertical,
          description: data.description,
          channel: apiChannel,
          connected: typeof data.connected === 'boolean' ? data.connected : undefined,
        });
      } else {
        setBotProfile(null);
        if (res.status === 404) {
          setChannelConnectionMap((prev) => ({ ...prev, [targetKey]: false }));
          setAllUsers((prev) => ({ ...prev, [targetKey]: [] }));
          setAllStats((prev) => ({ ...prev, [targetKey]: EMPTY_CHANNEL_STATS }));
        }
      }
    } catch (err) {
      console.error('Error fetching bot profile:', err);
      setBotProfile(null);
    }
  }, [auth?.token, botProfileIntegrationKey, activeSlotId]);

  // Recargar perfil del bot cuando cambie el canal o la sesión
  useEffect(() => {
    if (auth?.token) {
      fetchBotProfile();
    }
  }, [botProfileIntegrationKey, fetchBotProfile, auth?.token, activeSlotId]);


   // Cargar datos por canal (whatsapp/messenger/instagram/etc)
  const fetchData = React.useCallback(async (channel: IntegrationChannelKey, isBackground = false) => {
    if (!auth?.token) return;
    try {
      const [usersRes, statsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/conversations?channel=${encodeURIComponent(channel)}`, {
          headers: { 
            'Authorization': `Bearer ${auth?.token}`,
            'x-slot-id': activeSlotId
          }
        }),
        fetch(`${API_BASE_URL}/stats?channel=${encodeURIComponent(channel)}`, {
          headers: { 
            'Authorization': `Bearer ${auth?.token}`,
            'x-slot-id': activeSlotId
          }
        })
      ]);

      if (usersRes.ok) {
        const data = await usersRes.json();
        if (data.connected === false) {
          setChannelConnectionMap((prev) => ({ ...prev, [channel]: false }));
          setAllUsers((prev) => ({ ...prev, [channel]: [] }));
          setAllStats((prev) => ({ ...prev, [channel]: EMPTY_CHANNEL_STATS }));
          setLoadedChannels((prev) => new Set(prev).add(channel));
          if (channel === activeIntegrationKeyRef.current) {
            setPrimaryLoaded(true);
            if (!initialDataLoadedRef.current) initialDataLoadedRef.current = true;
          }
          return;
        }
        if (data.connected === true) {
          setChannelConnectionMap((prev) => ({ ...prev, [channel]: true }));
        }
        const incomingUsers = (data.conversations || [])
          .map((u: any) => ({
            ...u,
            messages: (u.messages || []).map((m: any) => ({
              ...m,
              whatsappMessageId: m.whatsappMessageId ?? m.whatsapp_message_id,
              interactive:
                typeof m.interactive === 'string' ? JSON.parse(m.interactive) : m.interactive,
              button: typeof m.button === 'string' ? JSON.parse(m.button) : m.button,
              paymentFormat:
                typeof m.paymentFormat === 'string' ? JSON.parse(m.paymentFormat) : m.paymentFormat,
              contact: typeof m.contact === 'string' ? JSON.parse(m.contact) : m.contact,
            })),
          }))

        setAllUsers((prevMap) => {
          const prevChannelUsers = prevMap[channel] || [];
          const prevById = new Map(prevChannelUsers.map((u) => [String(u.id), u]));
          
          const updatedUsers = incomingUsers.map((incoming: BotUser) => {
            const old = prevById.get(String(incoming.id)) as BotUser | undefined;
            const serverMsgs = (incoming.messages || []) as BotUser['messages'];
            const serverIds = new Set((serverMsgs || []).map((m) => String(m?.id ?? '')));
            const orphanLocals = (old?.messages || []).filter(
              (m) =>
                m.sender === 'user' &&
                String(m.id).startsWith('temp-') &&
                m?.id &&
                !serverIds.has(String(m.id))
            );
            const merged = {
              ...incoming,
              // No dejar que un poll en caché pise un bloqueo reciente
              isBlocked:
                incoming.isBlocked !== undefined
                  ? incoming.isBlocked
                  : old?.isBlocked,
            };
            if (orphanLocals.length === 0) return merged;
            return {
              ...merged,
              messages: [...(serverMsgs || []), ...orphanLocals].sort(
                (a, b) =>
                  new Date(a.timestamp as Date).getTime() - new Date(b.timestamp as Date).getTime()
              ),
            };
          });

          return { ...prevMap, [channel]: updatedUsers };
        });

        // --- ENTRADA DE MENSAJES: SONIDOS DE NOTIFICACIÓN ---
        let hasNewIncomingMessage = false;
        incomingUsers.forEach((u: BotUser) => {
          if (!u.messages || u.messages.length === 0) return;
          const lastM = u.messages[u.messages.length - 1];
          if (lastM.sender === 'user') {
            const mid = String(lastM.id);
            const channelKey = `${u.channel || channel}:${u.id}`;
            const prevId = lastMessageIdsRef.current[channelKey];

            if (mid) {
              if (!initialDataLoadedRef.current) {
                playedMessageIdsRef.current.add(mid);
              } else if (!playedMessageIdsRef.current.has(mid)) {
                if (prevId !== undefined && prevId !== mid) {
                  hasNewIncomingMessage = true;
                  playedMessageIdsRef.current.add(mid);
                }
              }
              lastMessageIdsRef.current[channelKey] = mid;
            }
          }
        });

        if (!initialDataLoadedRef.current) {
          // Si es la carga inicial del canal activo, marcamos listo
          if (channel === activeIntegrationKeyRef.current) {
             // initialDataLoadedRef.current = true; // Se maneja abajo
          }
        } else if (hasNewIncomingMessage) {
          playNotificationSound(channel);
        }
      }

      if (statsRes.ok) {
        const data = await statsRes.json();
        setAllStats(prev => ({
          ...prev,
          [channel]: data.connected === false ? EMPTY_CHANNEL_STATS : data,
        }));
      }

      setLoadedChannels(prev => new Set(prev).add(channel));
      if (channel === activeIntegrationKeyRef.current) {
        setPrimaryLoaded(true);
        if (!initialDataLoadedRef.current) initialDataLoadedRef.current = true;
      }

    } finally {
      // Done fetching
    }
  }, [auth?.token, playNotificationSound]);

  // --- POLLING UNIFICADO (ACTIVO Y SEGUNDO PLANO) ---
  // Intervalos diferenciados para reducir consumo de API / Cloud Run / Neon
  const POLL_ACTIVE_MS = 20000;
  const POLL_LIVE_MS = 5000;
  const POLL_BG_MS = 600000;       // 10min para canales secundarios
  const lastBgPollRef = React.useRef<number>(0);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;

    const unifiedTick = async (forceBg = false) => {
      if (!auth?.token) return;
      if (isPollingRef.current) return;
      // ⚡ Pausar si la pestaña está oculta — ahorro clave de Cloud Run
      if (document.hidden) return;

      const now = Date.now();
      const timeSinceLast = now - lastBgPollRef.current; // Usamos esto como referencia de tiempo total
      
      // 🧠 POLLING INTELIGENTE: Si la ventana no tiene foco, somos 2 veces más lentos (90s)
      // Excepto si es el primer poll o un cambio de canal
      const isWindowFocused = document.hasFocus();
      if (!isWindowFocused && timeSinceLast < POLL_ACTIVE_MS * 2 && !forceBg) {
        return; 
      }

      isPollingRef.current = true;
      try {
        const activeCh = activeIntegrationKeyRef.current;
        
        // 1. PRIORIDAD: Canal activo
        await fetchData(activeCh);
        
        // 2. SEGUNDO PLANO: Otros canales solo cada 5 minutos
        if (timeSinceLast >= POLL_BG_MS || forceBg) {
          lastBgPollRef.current = now;

          const statusRes = await fetch(`${API_BASE_URL}/integrations/status`, {
            headers: { 'Authorization': `Bearer ${auth?.token}`, 'x-slot-id': activeSlotId }
          });
          const status = statusRes.ok ? await statusRes.json() : { channels: {} };
          
          const allPossibleChannels: IntegrationChannelKey[] = ['whatsapp', 'messenger', 'instagram', 'telegram', 'email', 'sms', 'tiktok', 'leeme'];
          const otherChannels = allPossibleChannels.filter(ch => ch !== activeCh);

          await Promise.all(otherChannels.map(async (ch) => {
            const isConnected = status.channels?.[ch]?.connected === true;
            if (isConnected) {
              await fetchData(ch, true);
            }
          }));
        }
      } catch (err) {
        console.error('Error en polling unificado:', err);
      } finally {
        isPollingRef.current = false;
      }
    };

    void unifiedTick();
    const pollMs =
      activeIntegrationKey === 'instagram' || activeIntegrationKey === 'messenger'
        ? POLL_LIVE_MS
        : POLL_ACTIVE_MS;
    intervalId = setInterval(unifiedTick, pollMs);

    // Reanudar polling inmediatamente cuando el usuario vuelve a la pestaña
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        void unifiedTick();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [auth?.token, activeIntegrationKey, activeSlotId, playNotificationSound]);
  // --------------------------------------------------

  // Manejar eventos globales de eliminación y vaciado
  React.useEffect(() => {
    const handleUserDeleted = () => {
      void fetchData(activeIntegrationKey);
    };
    const handleChatEmptied = () => {
      void fetchData(activeIntegrationKey);
    };
    const handleRefreshConversations = () => {
      void fetchData(activeIntegrationKey);
    };
    window.addEventListener('user_deleted', handleUserDeleted);
    window.addEventListener('chat_emptied', handleChatEmptied);
    window.addEventListener('apli_refresh_conversations', handleRefreshConversations);
    return () => {
      window.removeEventListener('user_deleted', handleUserDeleted);
      window.removeEventListener('chat_emptied', handleChatEmptied);
      window.removeEventListener('apli_refresh_conversations', handleRefreshConversations);
    };
  }, [activeIntegrationKey]);

  // Efecto Maestro: Sincronización de Canal y Carga de Datos
  React.useEffect(() => {
    if (!activeIntegrationKey) return;

    // 1. Sincronizar botProfileIntegrationKey
    const profileKey = resolveIntegrationKeyForBotProfile(activeIntegrationKey);
    setBotProfileIntegrationKey(profileKey);

    // 2. Persistencia en LocalStorage y URL
    window.localStorage.setItem('activeIntegrationKey', activeIntegrationKey);
    window.localStorage.setItem('integrationSelectedKey', activeIntegrationKey);
    
    const url = new URL(window.location.href);
    if (url.searchParams.get('integrationSelectedKey') !== activeIntegrationKey) {
      url.searchParams.set('integrationSelectedKey', activeIntegrationKey);
      window.history.pushState({}, '', url.toString());
    }

    // 3. Carga inmediata de datos si hay sesión
    if (auth?.token) {
      console.log(`[App] Cargando datos inmediatamente para el canal: ${activeIntegrationKey} (perfil: ${profileKey})`);
      fetchData(activeIntegrationKey);
      fetchBotProfile(false, profileKey);
    }
  }, [activeIntegrationKey, auth?.token, fetchData, fetchBotProfile]);

  React.useEffect(() => {
    const onProfileRefreshRequest = () => void fetchBotProfile(true);
    const onAccountsChanged = () => {
      void fetchBotProfile(true);
      if (activeIntegrationKey) void fetchData(activeIntegrationKey);
    };
    window.addEventListener('bot_profile_refresh_request', onProfileRefreshRequest);
    window.addEventListener('open_accounts_changed', onAccountsChanged);
    return () => {
      window.removeEventListener('bot_profile_refresh_request', onProfileRefreshRequest);
      window.removeEventListener('open_accounts_changed', onAccountsChanged);
    };
  }, [fetchBotProfile, fetchData, activeIntegrationKey]);

  const handleUpdateUser = async (updatedUser: BotUser) => {
    const channel = (updatedUser.channel as IntegrationChannelKey) || activeIntegrationKey;
    if (channelConnectionMap[channel] !== true) return;
    
    setAllUsers(prev => {
      const currentChannelUsers = prev[channel] || [];
      const exists = currentChannelUsers.some(u => String(u.id) === String(updatedUser.id));
      let nextUsers;
      if (exists) {
        nextUsers = currentChannelUsers.map(u => String(u.id) === String(updatedUser.id) ? updatedUser : u);
      } else {
        nextUsers = [updatedUser, ...currentChannelUsers];
      }
      return { ...prev, [channel]: nextUsers };
    });

    try {
      // Solo enviar campos que el API de usuario acepta — nunca isBlocked aquí
      // (el bloqueo solo se cambia desde el menú Bloquear/Desbloquear)
      const response = await fetch(`${API_BASE_URL}/users/${encodeURIComponent(updatedUser.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${auth?.token}`,
          'x-slot-id': activeSlotId || 'slot-1',
        },
        body: JSON.stringify({
          name: updatedUser.name,
          phone: updatedUser.phone,
          status: updatedUser.status,
          kanbanStatus: updatedUser.kanbanStatus,
          tags: updatedUser.tags,
          isBotEnabled: updatedUser.isBotEnabled,
          channel: updatedUser.channel,
          avatar: updatedUser.avatar,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const savedUser = data.user;
        
        if (savedUser) {
          setAllUsers(prev => {
            const currentChannelUsers = prev[channel] || [];
            const nextUsers = currentChannelUsers.map(u =>
              String(u.id) === String(updatedUser.id)
                ? { ...u, ...savedUser, messages: u.messages }
                : u
            );
            return { ...prev, [channel]: nextUsers };
          });
        }

        // Si el ID cambió (ej: de teléfono a UUID), actualizarlo en el estado local
        if (savedUser && savedUser.id !== updatedUser.id) {
          console.log(`[APP] User ID updated from ${updatedUser.id} to ${savedUser.id}`);
          setAllUsers(prev => {
            const currentChannelUsers = prev[channel] || [];
            const nextUsers = currentChannelUsers.map(u => 
              String(u.id) === String(updatedUser.id) ? { ...u, id: savedUser.id } : u
            );
            return { ...prev, [channel]: nextUsers };
          });
          
          // Emitimos un evento personalizado para que ChatInterface sepa que el ID cambió
          window.dispatchEvent(new CustomEvent('user_id_updated', { 
            detail: { oldId: updatedUser.id, newId: savedUser.id } 
          }));
        }
      } else {
        console.error('Failed to update user on server');
        void fetchData(activeIntegrationKey);
      }
    } catch (error) {
      console.error('Error updating user:', error);
      void fetchData(activeIntegrationKey);
    }
  };

  const activeIntegrationColor = (() => {
    switch (activeIntegrationKey) {
      case 'instagram':
        return '#E4405F';
      case 'messenger':
        return '#0084FF';
      case 'telegram':
        return '#26A5E4';
      case 'email':
        return '#EA4335';
      case 'tiktok':
        return '#FE2C55';
      case 'sms':
        return '#F22F46';
      case 'leeme':
        return '#8B5CF6';
      default:
        return '#00A884';
    }
  })();

  // Al volver desde Ajustes hacia una vista de datos, re-verificar conexión del canal activo
  const prevTabRef = useRef(activeTab);
  useEffect(() => {
    if (prevTabRef.current === 'settings' && activeTab !== 'settings' && auth?.token) {
      const profileKey = resolveIntegrationKeyForBotProfile(activeIntegrationKey);
      void fetchBotProfile(true, profileKey);
      void fetchData(activeIntegrationKey);
    }
    prevTabRef.current = activeTab;
  }, [activeTab, activeIntegrationKey, auth?.token, fetchBotProfile, fetchData]);

  const openIntegrationsForActiveChannel = useCallback(() => {
    window.dispatchEvent(
      new CustomEvent('open_integrations_settings', {
        detail: { selectedKey: activeIntegrationKey },
      })
    );
  }, [activeIntegrationKey]);

  const activeChannelName = CHANNEL_DISPLAY_NAMES[activeIntegrationKey] || activeIntegrationKey;

  const renderDisconnectedChannelGate = () => (
    <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-[#f0f2f5] text-[#111b21] border-b-[6px] border-white">
      <img
        src="/apli_chat.png?v=1789604000001"
        alt="Apli Chat Logo"
        className="w-36 h-36 object-contain mb-6 drop-shadow-sm"
      />
      <h2
        className="text-[28px] font-bold tracking-tight mb-2"
        style={{ color: activeIntegrationKey === 'whatsapp' ? (theme === 'light' ? '#111b21' : '#25d366') : activeIntegrationColor }}
      >
        {activeChannelName}
      </h2>
      <p className="text-[#54656f] text-sm max-w-sm leading-relaxed mb-6">
        {activeChannelConnected === null
          ? `Verificando conexión de ${activeChannelName}...`
          : `Sin cuenta conectada. Inicia sesión en ${activeChannelName} para ver usuarios, chats y métricas.`}
      </p>
      {activeChannelConnected === false && (
        <button
          type="button"
          onClick={openIntegrationsForActiveChannel}
          className="px-7 py-3 rounded-full font-bold text-sm text-white uppercase tracking-wide shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-transform"
          style={{ backgroundColor: activeIntegrationColor }}
        >
          Conectar {activeChannelName}
        </button>
      )}
    </div>
  );

  const SidebarItem = ({
    icon: Icon,
    label,
    isActive,
    onClick
  }: {
    icon: any,
    label: string,
    isActive?: boolean,
    onClick?: () => void
  }) => (
    <div className="relative group flex flex-col md:flex-row items-center justify-center flex-1 md:flex-none shrink-0 min-w-0 overflow-hidden">
      <button
        type="button"
        onClick={onClick}
        className={`p-2.5 md:p-3 rounded-xl transition-all min-h-[44px] min-w-[44px] flex items-center justify-center overflow-hidden ${isActive ? '' : (isDarkTheme ? 'text-white/70 hover:bg-white/10' : 'text-neutral-500 hover:bg-neutral-100')}`}
        style={
          isActive
            ? {
                backgroundColor: `${activeIntegrationColor}22`,
                color: activeIntegrationColor,
              }
            : undefined
        }
      >
        <Icon className="w-5 h-5 md:w-6 md:h-6 shrink-0" />
      </button>
      {/* Tooltip - Desktop only */}
      <span
        className="hidden md:block absolute left-[64px] px-2 py-1 text-white text-[11px] rounded shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-[60] border border-[#1a1a1a]"
        style={{ backgroundColor: activeIntegrationColor }}
      >
        {label}
      </span>
      {/* Label - Mobile only */}
      <span
        className={`md:hidden text-[10px] leading-tight mt-0.5 font-bold truncate max-w-full px-0.5 ${isActive ? '' : (isDarkTheme ? 'text-white/70' : 'text-neutral-400')}`}
        style={isActive ? { color: activeIntegrationColor } : undefined}
      >
        {label === 'Envío Masivo' ? 'Masivo' : label}
      </span>
    </div>
  );

  if (typeof window !== 'undefined') {
    if (redirectCrmCatalogToPublicHost()) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
        </div>
      );
    }
    const publicMesasCompanyId = parsePublicMesasCompanyId();
    if (publicMesasCompanyId) {
      return <PublicMesasLivePage />;
    }
    const publicCompanyId = parsePublicCatalogCompanyId();
    if (publicCompanyId) {
      return <PublicCatalogPage />;
    }
    if (isCatalogPublicHost()) {
      return <CatalogHostLanding />;
    }
  }

  if (!auth) {
    return <Login onLogin={handleLogin} apiBaseUrl={API_BASE_URL} />;
  }

  if (showSplash) {
    return <WhatsAppLoader theme={theme} isClosing={isSplashClosing} />;
  }

  // SI NO HA PAGADO O ESTÁ VIENDO PRECIOS, MOSTRAR PRECIOS
  if (auth && (!auth.company?.has_paid || isViewingPricing)) {
    return (
      <div className="relative h-screen overflow-y-auto no-scrollbar bg-black">
        <PlexusBackground className="opacity-40" color="rgba(231,201,10,0.35)" />
        <Pricing 
          onPlanSelected={handleUpgrade} 
          onBack={auth.company?.has_paid ? () => setIsViewingPricing(false) : handleLogout}
        />
      </div>
    );
  }

  // 3. ONBOARDING / CONFIGURACIÓN OBLIGATORIA DE ICONOS (SI HA PAGADO PERO NO CONFIGURÓ)
  if (!auth.company?.onboarding_completed) {
    return (
      <CompanySetup 
        onComplete={handleSetupCompanyComplete} 
        companyName={auth.user?.name || auth.company?.name} 
        token={auth.token}
      />
    );
  }

  const isDarkTheme = theme === 'dark';

  return (
    <div className={`flex h-screen w-full overflow-hidden ${isDarkTheme ? 'bg-black' : 'bg-[#f8f9fa]'} flex-col md:flex-row`}>
      {/* Sidebar (Desktop) / Bottom Nav (Mobile) */}
      <nav className={`w-full md:w-[68px] flex flex-row md:flex-col items-center py-2 md:py-4 ${isDarkTheme ? 'bg-[#1a1a1a] border-[#1a1a1a]' : 'bg-white border-neutral-200'} border-t md:border-t-0 md:border-r shrink-0 order-2 md:order-1 px-1 md:px-0 safe-area-bottom shadow-[0_-4px_10px_rgba(0,0,0,0.02)] md:shadow-none ${isMobileChatOpen ? 'hidden md:flex' : ''}`}>
        <div className="flex flex-row md:flex-col items-center w-full justify-around md:justify-start md:gap-7 h-full min-h-[64px] md:min-h-0 md:overflow-y-auto no-scrollbar">
          <SidebarItem
            icon={MessageSquare}
            label="Chats"
            isActive={activeTab === 'chats'}
            onClick={() => navigateTab('chats')}
          />
          <SidebarItem
            icon={Layout}
            label="CRM"
            isActive={activeTab === 'crm'}
            onClick={() => navigateTab('crm')}
          />
          <SidebarItem
            icon={LayoutDashboard}
            label="Métricas"
            isActive={activeTab === 'stats'}
            onClick={() => navigateTab('stats')}
          />
          <SidebarItem
            icon={Megaphone}
            label={activeIntegrationKey === 'email' ? 'Recordatorios' : 'Envío Masivo'}
            isActive={activeTab === 'campaign'}
            onClick={() => navigateTab('campaign')}
          />
          <SidebarItem
            icon={SettingsIcon}
            label="Ajustes"
            isActive={activeTab === 'settings'}
            onClick={() => navigateTab('settings')}
          />
          {hasPreviousAccounts && (
            <SidebarItem
              icon={Users}
              label="Cambiar cuenta"
              isActive={showAccountSwitcher}
              onClick={() => {
                setAccountHighlight({ account: null, message: null });
                setShowAccountSwitcher(true);
              }}
            />
          )}
          
          <div className="hidden md:block">
            <SidebarItem
              icon={LogOut}
              label="Salir"
              onClick={handleLogout}
            />
          </div>

          {/* USAGE WIDGET EN EL SIDEBAR (VERSION COMPACTA) */}
          <div className="hidden md:flex flex-col items-center mt-auto pt-4 border-t border-white/5 w-full px-2">
            <div 
              className="group relative"
              onClick={() => {
                void syncAuth();
                setShowUsageModal(true);
              }}
            >
              <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center cursor-pointer hover:bg-white/10 transition-all text-white/40">
                <Database className={`w-4 h-4 ${(auth.company?.storage_used_mb / auth.company?.storage_limit_mb) >= 0.9 ? 'text-red-500 animate-pulse' : ''}`} />
              </div>
              {/* Mini Tooltip showing percentage */}
              <div className="absolute left-[44px] top-1/2 -translate-y-1/2 bg-black border border-white/10 px-2 py-1 rounded text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-[70]">
                {Math.round((auth.company?.storage_used_mb / auth.company?.storage_limit_mb) * 100)}% Almacenamiento
              </div>
            </div>
          </div>

          {/* Profile at the BOTTOM - As originally requested */}
          <div className="hidden md:flex flex-col items-center w-full mt-4 pb-6 gap-2 group">
             <div 
               className="relative w-11 h-11 rounded-full p-[1px] bg-white/10 cursor-pointer hover:scale-105 transition-all shadow-lg"
               onClick={() => {
                  fetchBotProfile();
                  setShowBotProfile(true);
               }}
             >
                <div className="w-full h-full rounded-full bg-[#1a1a1a] overflow-hidden border border-white/5 relative">
                   <img 
                     src={sidebarAvatarSrc} 
                     className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity" 
                     alt="Profile"
                   />
                </div>
                {/* Status Dot */}
                <div
                  className={`absolute bottom-0 right-0 w-3 h-3 border-[2px] border-[#1a1a1a] rounded-full ${
                    isActiveChannelConnected ? 'bg-[#00ff00]' : 'bg-neutral-500'
                  }`}
                ></div>
             </div>
             <div className="flex flex-col items-center w-full px-1 overflow-hidden pointer-events-none">
                <span className="text-[10px] font-bold text-white/60 truncate w-full text-center leading-tight uppercase tracking-tight">
                   {isActiveChannelConnected ? (botProfile?.name || 'Perfil') : 'Sin conectar'}
                </span>
             </div>
          </div>

        </div>
      </nav>
      {/* Main Content */}

      {/* Main Content */}
      <main className="flex-1 flex w-full min-w-0 overflow-hidden order-1 md:order-2 h-full text-white">
        {activeTab === 'chats' && (
          <ChatInterface 
            key={activeIntegrationKey}
            users={scopedUsers} 
            onUpdateUser={handleUpdateUser}
            activeIntegrationKey={activeIntegrationKey}
            onIntegrationChange={setActiveIntegrationKey}
            activeSlotId={activeSlotId}
            isChannelConnected={activeChannelConnected}
          />
        )}
        {activeTab === 'crm' &&
          (isActiveChannelConnected ? (
            <KanbanCRM key={activeIntegrationKey} users={scopedUsers} onUpdateUser={handleUpdateUser} onSetActiveTab={setActiveTab} />
          ) : (
            renderDisconnectedChannelGate()
          ))}
        {activeTab === 'stats' &&
          (isActiveChannelConnected ? (
            <div className="flex-1 p-4 md:p-10 overflow-y-auto bg-[#131313] custom-scrollbar">
              <Dashboard
                key={activeIntegrationKey}
                stats={scopedStats}
                channelLabel={activeChannelName}
              />
            </div>
          ) : (
            renderDisconnectedChannelGate()
          ))}
        {activeTab === 'catalog' && (
          <div className="flex-1 overflow-hidden">
            <Catalog
              token={auth?.token || ''}
              theme={theme}
              activeSlotId={activeSlotId}
              companyId={auth?.company?.id != null ? String(auth.company.id) : undefined}
            />
          </div>
        )}

        {activeTab === 'popups' && (
          <div className="flex-1 overflow-hidden">
            <PopupsPush
              token={auth?.token || ''}
              activeSlotId={activeSlotId}
              companyId={auth?.company?.id != null ? String(auth.company.id) : undefined}
            />
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="flex-1 overflow-hidden h-full">
            <Settings 
                auth={auth}
                theme={theme}
                activeChannel={activeIntegrationKey}
                onLogout={handleLogout}
                onSetTheme={(t) => {
                  setTheme(t);
                  window.localStorage.setItem('theme', t);
                  document.documentElement.classList.toggle('theme-light', t === 'light');
                  document.documentElement.classList.toggle('theme-dark', t === 'dark');
                  window.dispatchEvent(new CustomEvent('theme_changed', { detail: { theme: t } }));
                }}
                onIntegrationChange={(key) => {
                  const safeKey = key as IntegrationChannelKey;
                  setActiveIntegrationKey(safeKey);
                  setBotProfileIntegrationKey(safeKey);
                  window.localStorage.setItem('activeIntegrationKey', safeKey);
                  
                  // Actualizar URL sin recargar para mantener consistencia
                  const url = new URL(window.location.href);
                  url.searchParams.set('integrationSelectedKey', safeKey);
                  window.history.replaceState({}, '', url.toString());
                }}
                onUpgrade={() => {
                  setIsViewingPricing(true);
                }}
                activeSlotId={activeSlotId}
                onSlotChange={handleSlotChange}
                onRefreshUsage={syncAuth}
            />
          </div>
        )}
        {activeTab === 'campaign' &&
          (isActiveChannelConnected ? (
            <div className={`flex-1 overflow-hidden ${activeIntegrationKey === 'email' ? 'bg-[#f3f3f3]' : 'bg-black'}`}>
              {activeIntegrationKey === 'email' ? (
                <GmailRemindersPanel
                  users={scopedUsers}
                  token={auth?.token || ''}
                  slotId={activeSlotId}
                />
              ) : (
                <CampaignCreator
                  users={scopedUsers}
                  activeChannel={activeIntegrationKey}
                  onAddBroadcast={(broadcast) => {
                    const ch = (broadcast.channel as IntegrationChannelKey) || activeIntegrationKey;
                    setAllUsers(prev => ({
                      ...prev,
                      [ch]: [broadcast, ...(prev[ch] || [])]
                    }));
                    navigateTab('chats');
                  }}
                />
              )}
            </div>
          ) : (
            renderDisconnectedChannelGate()
          ))}
      </main>

      {/* WhatsApp Profile Modal Overlay */}
      {showBotProfile && (
        <WhatsAppProfileView 
          key={botProfileIntegrationKey}
          onClose={() => setShowBotProfile(false)} 
          onRefresh={() => fetchBotProfile(true)}
          initialProfile={(() => {
            if (!botProfile) return null;
            const expected = String(
              appIntegrationKeyToProfileChannel(botProfileIntegrationKey)
            );
            const got = String(botProfile.channel ?? '');
            if (!got || got !== expected) return null;
            return {
              name: botProfile.name,
              avatar: botProfile.avatar,
              about: botProfile.status,
              vertical: botProfile.vertical,
              description: botProfile.description,
              address: botProfile.address,
              email: botProfile.email,
              websites: botProfile.websites,
              channel: botProfile.channel,
            };
          })()}
            channel={profileChannel}
        />
      )}


      {/* Estatus de Ecosistema — vista completa a pantalla completa */}
      {showUsageModal && (
        <EcosystemStatus
          theme={theme}
          onClose={() => setShowUsageModal(false)}
          onUpgrade={() => {
            setShowUsageModal(false);
            const updatedAuth = { ...auth, company: { ...auth.company, has_paid: false } };
            setAuth(updatedAuth);
          }}
        />
      )}

      {/* Selector de cuentas abiertas estilo Meta */}
      {showAccountSwitcher && (
        <AccountSwitcher
          theme={theme}
          onClose={() => {
            setShowAccountSwitcher(false);
            setAccountHighlight({ account: null, message: null });
          }}
          onMetaLogin={() => {
            window.localStorage.setItem('integrationSelectedKey', 'whatsapp');
            window.dispatchEvent(
              new CustomEvent('integration_selected_key', { detail: { selectedKey: 'whatsapp' } })
            );
            const start = () =>
              window.dispatchEvent(new CustomEvent('start_whatsapp_embedded_signup'));
            if (activeTab === 'settings') {
              start();
            } else {
              navigateTab('settings');
              window.setTimeout(start, 200);
            }
          }}
          onOpenEcosystem={() => setShowUsageModal(true)}
          onSwitchAccount={handleSwitchAccount}
          highlightAccount={accountHighlight.account}
          highlightMessage={accountHighlight.message}
        />
      )}
    </div>
  );
};

export default App;
