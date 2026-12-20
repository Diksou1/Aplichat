
import React, { useEffect, useState, useRef } from 'react';
import { 
  Globe, 
  Database, 
  Link2, 
  Cpu, 
  Tag as TagIcon, 
  ShieldAlert, 
  Plus, 
  Download,
  ExternalLink,
  Save,
  Check,
  Loader2,
  Camera,
  Edit2,
  RefreshCcw,
  ChevronRight,
  CreditCard,
  Rocket,
  User,
  Zap,
  Mail,
  Activity,
  Sparkles,
  Server,
  Users,
  MessageSquare,
  ArrowRight,
  Monitor,
  Copy,
  Send,
  Link as LinkIcon,
  Layers,
  Variable,
  Trash2,
  UserX,
  Key,
} from 'lucide-react';
import { SettingsIntegrationsPane } from './SettingsIntegrationsPane';
import { UsageStats } from './UsageStats';
import { Catalog } from './Catalog';
import { API_BASE_URL, PUBLIC_API_BASE } from '../constants/api';
import { PRECISIÓN_IA_PLANS, STORAGE_PLANS } from '../constants/plans';

type SubTab = 'General' | 'Slots' | 'Bot variables' | 'Webhooks' | 'Integrations' | 'Block list' | 'Data' | 'Cuenta' | 'Mejorar plan' | 'User';


interface SettingsProps {
  auth: any;
  onUpgrade: () => void;
  onLogout: () => void;
  theme: 'dark' | 'light';
  onSetTheme: (theme: 'dark' | 'light') => void;
  onIntegrationChange?: (key: string) => void;
  activeChannel: string;
  activeSlotId?: string;
  onSlotChange?: (slotId: string) => void;
  onRefreshUsage?: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ 
  auth, 
  onUpgrade, 
  onLogout, 
  theme, 
  onSetTheme, 
  onIntegrationChange,
  activeChannel,
  activeSlotId,
  onSlotChange,
  onRefreshUsage
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>(() => {
    // Si hay una señal de abrir integraciones, ir ahí directo
    if (window.localStorage.getItem('openIntegrationsTab') === '1') {
      window.localStorage.removeItem('openIntegrationsTab');
      return 'Integrations';
    }
    return 'General';
  });


  const isDark = theme === 'dark';

  const currentIaPlan = auth?.company?.ia_plan || 'Básico';
  const currentStoragePlan = auth?.company?.plan_type || 'Startup';
  
  const [selectedIA, setSelectedIA] = useState(() => {
     const idx = PRECISIÓN_IA_PLANS.findIndex(p => p.name === currentIaPlan);
     return idx === -1 ? 0 : idx;
  });
  const [selectedStorage, setSelectedStorage] = useState(() => {
     const idx = STORAGE_PLANS.findIndex(p => p.name === currentStoragePlan);
     return idx === -1 ? 0 : idx;
  });

  const BOT_PROFILE_PLACEHOLDER_AVATAR =
    'https://ui-avatars.com/api/?name=%E2%80%94&background=1f2937&color=6b7280&size=128';

  const [botProfile, setBotProfile] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [channelTokenStatus, setChannelTokenStatus] = useState<{
    connected?: boolean;
    tokenExpired?: boolean;
    needsReconnect?: boolean;
    tokenError?: string;
    expiresAt?: string;
    pageName?: string;
  } | null>(null);
  const [tokenStatusLoading, setTokenStatusLoading] = useState(false);
  const [tokenNowMs, setTokenNowMs] = useState(() => Date.now());
  const [blockedUsers, setBlockedUsers] = useState<any[]>([]);
  const [blockedLoading, setBlockedLoading] = useState(false);
  const [blockPhoneInput, setBlockPhoneInput] = useState('');
  const [blockSaving, setBlockSaving] = useState(false);

  const loadBlockedUsers = async () => {
    if (!auth.token) return;
    setBlockedLoading(true);
    try {
      const r = await fetch(`${API_BASE_URL}/users/blocked/list`, {
        headers: {
          Authorization: `Bearer ${auth.token}`,
          'x-slot-id': activeSlotId || 'slot-1',
        },
      });
      if (r.ok) {
        const data = await r.json();
        setBlockedUsers(data.users || []);
      }
    } catch {
      setBlockedUsers([]);
    } finally {
      setBlockedLoading(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'Block list') loadBlockedUsers();
  }, [activeSubTab, auth.token, activeSlotId]);

  const handleUnblockUser = async (userId: string) => {
    if (!auth.token) return;
    try {
      const r = await fetch(`${API_BASE_URL}/users/${userId}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${auth.token}`,
          'Content-Type': 'application/json',
          'x-slot-id': activeSlotId || 'slot-1',
        },
        body: JSON.stringify({ isBlocked: false }),
      });
      if (r.ok) await loadBlockedUsers();
    } catch {}
  };

  const handleBlockByPhone = async () => {
    const phone = blockPhoneInput.trim();
    if (!phone || !auth.token) return;
    setBlockSaving(true);
    try {
      const r = await fetch(`${API_BASE_URL}/users/${encodeURIComponent(phone)}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${auth.token}`,
          'Content-Type': 'application/json',
          'x-slot-id': activeSlotId || 'slot-1',
        },
        body: JSON.stringify({ isBlocked: true, phone, channel: activeChannel }),
      });
      if (r.ok) {
        setBlockPhoneInput('');
        await loadBlockedUsers();
      }
    } finally {
      setBlockSaving(false);
    }
  };

  useEffect(() => {
    const token = auth.token;
    let cancelled = false;
    const loadProfile = async () => {
      setBotProfile(null);
      setProfileLoading(true);
      try {
        const r = await fetch(`${API_BASE_URL}/bot/profile?channel=${activeChannel}&refresh=true`, {
          headers: { 
            'Authorization': `Bearer ${token}`,
            'x-slot-id': activeSlotId || 'slot-1'
          }
        });
        if (cancelled) return;
        if (r.ok) {
          const data = await r.json();
          // Solo mostrar perfil si el canal está realmente conectado
          // connected: false significa slot vacío → no mostrar datos
          if (data.connected === false) {
            setBotProfile(null);
          } else {
            setBotProfile(data);
          }
        }
      } catch { } finally {
        if (!cancelled) setProfileLoading(false);
      }
    };
    loadProfile();
    return () => { cancelled = true; };
  }, [activeChannel, auth.token, activeSlotId]);

  useEffect(() => {
    const t = window.setInterval(() => setTokenNowMs(Date.now()), 30000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const channel = String(activeChannel || '').toLowerCase();
    if (
      (channel !== 'instagram' && channel !== 'tiktok') ||
      activeSubTab !== 'General' ||
      !auth.token
    ) {
      setChannelTokenStatus(null);
      return;
    }
    let cancelled = false;
    const loadTokenStatus = async () => {
      setTokenStatusLoading(true);
      try {
        const path = channel === 'tiktok' ? '/tiktok/status' : '/instagram/status';
        const r = await fetch(`${API_BASE_URL}${path}`, {
          headers: {
            Authorization: `Bearer ${auth.token}`,
            'x-slot-id': activeSlotId || 'slot-1',
          },
        });
        if (cancelled) return;
        if (r.ok) setChannelTokenStatus(await r.json());
        else setChannelTokenStatus(null);
      } catch {
        if (!cancelled) setChannelTokenStatus(null);
      } finally {
        if (!cancelled) setTokenStatusLoading(false);
      }
    };
    void loadTokenStatus();
    return () => {
      cancelled = true;
    };
  }, [activeChannel, activeSubTab, auth.token, activeSlotId]);

  const formatTokenExpiryDate = (expiresAt?: string) => {
    if (!expiresAt) return null;
    const ms = Date.parse(expiresAt);
    if (!Number.isFinite(ms)) return null;
    return new Date(ms).toLocaleDateString('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const formatTokenRemaining = (expiresAt?: string) => {
    if (!expiresAt) return null;
    const ms = Date.parse(expiresAt);
    if (!Number.isFinite(ms)) return null;
    const diff = ms - tokenNowMs;
    if (diff <= 0) return 'Token caducado';
    const totalMinutes = Math.floor(diff / 60000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;
    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const renderChannelTokenSection = () => {
    const channel = String(activeChannel || '').toLowerCase();
    if (channel !== 'instagram' && channel !== 'tiktok') return null;

    const expired = Boolean(channelTokenStatus?.tokenExpired || channelTokenStatus?.needsReconnect);
    const expiresAt = channelTokenStatus?.expiresAt;
    const remaining = expired ? 'Caducado — reconecta OAuth' : formatTokenRemaining(expiresAt);
    const expiryLabel = expired
      ? formatTokenExpiryDate(expiresAt) || 'Sesión finalizada'
      : formatTokenExpiryDate(expiresAt);
    const expMs = expiresAt ? Date.parse(expiresAt) : NaN;
    const expiringSoon =
      !expired && Number.isFinite(expMs) && expMs > tokenNowMs && expMs - tokenNowMs < 7 * 24 * 60 * 60 * 1000;
    const showSection = Boolean(botProfile || channelTokenStatus || tokenStatusLoading);

    if (!showSection) return null;

    const statusLabel = tokenStatusLoading
      ? 'Verificando...'
      : expired
        ? 'Vencido'
        : channelTokenStatus?.connected
          ? 'Activo'
          : 'Sin conexión';

    const statusClass = expired
      ? isDark
        ? 'text-red-400 bg-red-500/10 border-red-500/20'
        : 'text-red-600 bg-red-50 border-red-200'
      : expiringSoon
        ? isDark
          ? 'text-amber-300 bg-amber-500/10 border-amber-500/20'
          : 'text-amber-700 bg-amber-50 border-amber-200'
        : isDark
          ? 'text-[#00ff00] bg-[#00ff00]/10 border-[#00ff00]/20'
          : 'text-emerald-700 bg-emerald-50 border-emerald-200';

    return (
      <div
        id="apli-ig-token-section"
        className={`${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-neutral-100 shadow-sm'} rounded-3xl border p-5 md:p-8 space-y-5`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`p-3 rounded-2xl shrink-0 ${isDark ? 'bg-white/5 text-[#e7c90a]' : 'bg-neutral-50 text-neutral-800'}`}>
              <Key className="w-5 h-5 md:w-6 md:h-6" />
            </div>
            <div>
              <h4 className={`font-black text-sm md:text-base uppercase tracking-wide ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                Token
              </h4>
              <p className={`text-[10px] md:text-xs mt-0.5 ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
                Duración del acceso OAuth de Instagram (~60 días).
              </p>
            </div>
          </div>
          <span className={`px-3 py-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest rounded-lg border ${statusClass}`}>
            {statusLabel}
          </span>
        </div>

        <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 sm:p-5 rounded-2xl border ${isDark ? 'bg-black/20 border-white/5' : 'bg-neutral-50/50 border-neutral-100'}`}>
          <div>
            <div className={`text-[9px] font-black uppercase tracking-widest ${isDark ? 'text-neutral-600' : 'text-neutral-400'}`}>
              Vence el
            </div>
            <div className={`text-sm sm:text-base font-bold mt-1 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
              {tokenStatusLoading ? '—' : expiryLabel || 'Sin fecha'}
            </div>
          </div>
          <div>
            <div className={`text-[9px] font-black uppercase tracking-widest ${isDark ? 'text-neutral-600' : 'text-neutral-400'}`}>
              Tiempo restante
            </div>
            <div
              className={`text-sm sm:text-base font-bold mt-1 ${
                expired
                  ? isDark
                    ? 'text-red-400'
                    : 'text-red-600'
                  : expiringSoon
                    ? isDark
                      ? 'text-amber-300'
                      : 'text-amber-700'
                    : isDark
                      ? 'text-[#00ff00]'
                      : 'text-emerald-700'
              }`}
            >
              {tokenStatusLoading ? '—' : remaining || '—'}
            </div>
          </div>
        </div>

        {expired && channelTokenStatus?.tokenError && (
          <p className={`text-[11px] font-mono break-all ${isDark ? 'text-red-300/80' : 'text-red-600'}`}>
            {channelTokenStatus.tokenError}
          </p>
        )}

        {expired && (
          <p className={`text-xs font-medium ${isDark ? 'text-red-300' : 'text-red-600'}`}>
            El token expiró. Ve a Integraciones → Instagram → Desconectar → Continuar con Instagram (OAuth).
            No uses el token de prueba de Meta Developers (dura ~2 horas).
          </p>
        )}

        {expiringSoon && !expired && (
          <p className={`text-xs font-medium ${isDark ? 'text-amber-200' : 'text-amber-700'}`}>
            El token vence pronto. Ve a Integraciones → Instagram y reconecta con OAuth.
          </p>
        )}
      </div>
    );
  };

  useEffect(() => {
    if (activeSubTab === 'Data' && onRefreshUsage) onRefreshUsage();
  }, [activeSubTab, onRefreshUsage]);

  const [erpUrl, setErpUrl] = useState('');
  const [erpCompanyId, setErpCompanyId] = useState('');
  const [firebaseApiKey, setFirebaseApiKey] = useState('');
  const [erpProjectId, setErpProjectId] = useState('');
  const [savingErp, setSavingErp] = useState(false);

  useEffect(() => {
    const fetchErpConfig = async () => {
      try {
        const r = await fetch(`${API_BASE_URL}/integrations/erp/config`, {
          headers: { 
            'Authorization': `Bearer ${auth.token}`,
            'x-slot-id': activeSlotId || 'slot-1'
          }
        });
        const data = await r.json();
        if (r.ok) {
          if (data.url) setErpUrl(data.url);
          if (data.erpCompanyId) setErpCompanyId(data.erpCompanyId);
          if (data.firebaseApiKey) setFirebaseApiKey(data.firebaseApiKey);
          if (data.erpProjectId) setErpProjectId(data.erpProjectId);
        }
      } catch (e) {
        console.error('Error fetching ERP config', e);
      }
    };
    if (activeSubTab === 'Webhooks') {
      fetchErpConfig();
    }
  }, [activeSubTab, auth.token]);

  const handleSaveErpConfig = async () => {
    setSavingErp(true);
    try {
      const r = await fetch(`${API_BASE_URL}/integrations/erp/config`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${auth.token}`,
          'Content-Type': 'application/json',
          'x-slot-id': activeSlotId || 'slot-1'
        },
        body: JSON.stringify({ 
          url: erpUrl,
          erpCompanyId: erpCompanyId,
          firebaseApiKey: firebaseApiKey,
          erpProjectId: erpProjectId
        })
      });
      if (r.ok) {
        alert('Configuración del ERP guardada correctamente');
      }
    } catch (e) {
      console.error('Error saving ERP config', e);
    } finally {
      setSavingErp(false);
    }
  };

  const navItems: SubTab[] = [
    'General', 'Slots', 'Bot variables', 'Webhooks', 'Integrations', 'Block list', 'Data', 'Cuenta', 'Mejorar plan', 'User'
  ];


  const renderContent = () => {
    switch (activeSubTab) {
      case 'General':
        return (
          <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500">
             <div className={`${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-neutral-100 shadow-sm'} rounded-3xl border p-5 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 md:gap-6`}>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 md:gap-5">
                  <div className={`p-3 rounded-2xl shrink-0 ${isDark ? 'bg-white/5 text-[#e7c90a]' : 'bg-neutral-50 text-neutral-800'}`}>
                    <Monitor className="w-5 h-5 md:w-6 md:h-6" />
                  </div>
                  <div className="text-left">
                    <h4 className={`font-bold text-sm md:text-base ${isDark ? 'text-white' : 'text-neutral-900'}`}>Tema Visual</h4>
                    <p className={`text-[10px] md:text-xs mt-0.5 ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>Alternar entre modo oscuro y claro para tu comodidad.</p>
                  </div>
                </div>
                <div className={`flex w-full sm:w-auto gap-1 p-1 rounded-xl border ${isDark ? 'bg-black/40 border-white/10' : 'bg-neutral-100 border-neutral-200'}`}>
                   <button onClick={() => onSetTheme('dark')} className={`flex-1 sm:flex-none px-4 md:px-5 py-2 rounded-lg text-xs font-bold transition-all ${theme === 'dark' ? (isDark ? 'bg-[#e7c90a] text-black' : 'bg-neutral-800 text-white') : 'text-neutral-500 hover:text-neutral-900'}`}>Oscuro</button>
                   <button onClick={() => onSetTheme('light')} className={`flex-1 sm:flex-none px-4 md:px-5 py-2 rounded-lg text-xs font-bold transition-all ${theme === 'light' ? (isDark ? 'bg-[#e7c90a] text-black' : 'bg-white text-neutral-900 shadow-sm') : 'text-neutral-500 hover:text-neutral-900'}`}>Claro</button>
                </div>
            </div>

            <div className={`${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-neutral-100 shadow-sm'} rounded-3xl border p-5 md:p-8 space-y-6`}>
               <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 md:gap-6">
                  <div className={`w-24 h-24 md:w-28 md:h-28 rounded-3xl border p-1 overflow-hidden shrink-0 ${isDark ? 'bg-neutral-900 border-white/10' : 'bg-neutral-50 border-neutral-200'}`}>
                      <img src={botProfile?.avatar || BOT_PROFILE_PLACEHOLDER_AVATAR} className="w-full h-full object-cover rounded-2xl" alt="Bot Profile" />
                  </div>
                  <div className="flex flex-col items-center sm:items-start">
                    <h3 className={`text-xl sm:text-2xl font-black tracking-tight uppercase ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                      {profileLoading ? 'Cargando...' : (botProfile?.name || 'Sin conexión')}
                    </h3>
                    <div className="flex flex-wrap justify-center sm:justify-start items-center gap-2 sm:gap-3 mt-3">
                       <span className={`px-3 py-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest rounded-lg border ${isDark ? 'bg-white/5 border-white/10 text-neutral-400' : 'bg-neutral-50 border-neutral-200 text-neutral-500'}`}>{activeChannel}</span>
                       {tokenStatusLoading ? (
                         <span className="text-neutral-500 text-[9px] sm:text-[10px] font-black uppercase flex items-center gap-2 bg-neutral-500/10 px-3 py-1.5 rounded-lg border border-neutral-500/20">
                           <span className="w-2 h-2 bg-neutral-500 rounded-full animate-pulse"></span>
                           Verificando...
                         </span>
                       ) : channelTokenStatus?.tokenExpired ? (
                         <span className="text-red-500 text-[9px] sm:text-[10px] font-black uppercase flex items-center gap-2 bg-red-500/10 px-3 py-1.5 rounded-lg border border-red-500/20">
                           <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                           Token vencido
                         </span>
                       ) : channelTokenStatus?.connected ? (
                         <span className="text-[#00ff00] text-[9px] sm:text-[10px] font-black uppercase flex items-center gap-2 bg-[#00ff00]/10 px-3 py-1.5 rounded-lg border border-[#00ff00]/20">
                           <span className="w-2 h-2 bg-[#00ff00] rounded-full animate-pulse"></span>
                           En Línea
                         </span>
                       ) : botProfile ? (
                         <span className="text-amber-500 text-[9px] sm:text-[10px] font-black uppercase flex items-center gap-2 bg-amber-500/10 px-3 py-1.5 rounded-lg border border-amber-500/20">
                           <span className="w-2 h-2 bg-amber-500 rounded-full"></span>
                           Reconectar
                         </span>
                       ) : (
                         <span className="text-neutral-500 text-[9px] sm:text-[10px] font-black uppercase flex items-center gap-2 bg-neutral-500/10 px-3 py-1.5 rounded-lg border border-neutral-500/20">
                           <span className="w-2 h-2 bg-neutral-500 rounded-full"></span>
                           No conectado
                         </span>
                       )}
                    </div>
                  </div>
               </div>
                <div className={`p-4 sm:p-6 rounded-2xl border text-center sm:text-left ${isDark ? 'bg-black/20 border-white/5' : 'bg-neutral-50/50 border-neutral-100'}`}>
                  <p className={`text-xs sm:text-sm italic font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                    {botProfile
                      ? `"${botProfile.status || botProfile.about || 'Canal activo.'}"`
                      : profileLoading
                        ? 'Verificando estado del canal...'
                        : 'Este slot no tiene ninguna cuenta conectada en este canal.'}
                  </p>
               </div>
            </div>

            {renderChannelTokenSection()}

            {/* VINCULACIÓN CON ICONOS */}
            {auth.company?.onboarding_completed && (
              <div className={`${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-neutral-100 shadow-sm'} rounded-3xl border p-5 md:p-8 space-y-6 animate-in slide-in-from-bottom-4 duration-700`}>
                <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 sm:gap-6">
                  <div className={`w-24 h-24 rounded-3xl border p-1 overflow-hidden shrink-0 flex items-center justify-center ${isDark ? 'bg-neutral-900 border-white/10' : 'bg-neutral-50 border-neutral-200'}`}>
                      <img src="/apli_chat.png?v=1789604000001" className="w-16 h-16 object-contain" alt="Iconos Logo" />
                  </div>
                  <div className="flex flex-col items-center sm:items-start">
                    <h3 className={`text-xl sm:text-2xl font-black tracking-tight uppercase ${isDark ? 'text-white' : 'text-neutral-900'}`}>{auth.company?.iconos_company_name || 'Iconos Ecosystem'}</h3>
                    <div className="flex flex-wrap justify-center sm:justify-start items-center gap-2 sm:gap-3 mt-3">
                       <span className={`px-3 py-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest rounded-lg border ${isDark ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' : 'bg-indigo-50 border-indigo-100 text-indigo-600'}`}>Ecosistema Iconos</span>
                       <span className="text-[#00ff00] text-[9px] sm:text-[10px] font-black uppercase flex items-center gap-2 bg-[#00ff00]/10 px-3 py-1.5 rounded-lg border border-[#00ff00]/20">
                          <span className="w-2 h-2 bg-[#00ff00] rounded-full animate-pulse"></span>
                          Activo
                       </span>
                    </div>
                  </div>
                </div>
                <div className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${isDark ? 'bg-black/20 border-white/5' : 'bg-neutral-50/50 border-neutral-100'}`}>
                   <div className="flex items-center gap-3 w-full sm:w-auto">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isDark ? 'bg-white/5' : 'bg-white shadow-sm'}`}>
                         <User className={`w-5 h-5 ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`} />
                      </div>
                      <div className="flex flex-col text-left">
                         <span className={`text-[9px] font-black uppercase tracking-widest ${isDark ? 'text-neutral-600' : 'text-neutral-400'}`}>ID de Empresa</span>
                         <span className={`text-xs sm:text-sm font-bold truncate max-w-[200px] sm:max-w-none ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`}>{auth.company?.iconos_company_id}</span>
                      </div>
                   </div>
                   <div className="flex items-center gap-2 text-emerald-500 bg-emerald-500/10 px-4 py-2 rounded-xl border border-emerald-500/20 w-full sm:w-auto justify-center">
                      <Check className="w-4 h-4" />
                      <span className="text-[10px] font-black uppercase tracking-widest">Sincronizado</span>
                   </div>
                </div>
              </div>
            )}
          </div>
        );
      case 'Slots':
        const currentSlotId = activeSlotId || 'slot-1';
        return (
          <div className="space-y-8 animate-in fade-in duration-500">
            <header className="flex items-center justify-between">
              <div>
                <h3 className={`text-2xl font-black uppercase tracking-tight ${isDark ? 'text-white' : 'text-neutral-900'}`}>Gestión de Slots</h3>
                <p className={`text-xs mt-1 ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>Administra tus 10 entornos de trabajo disponibles.</p>
              </div>
              <div className={`px-4 py-2 rounded-2xl border ${isDark ? 'bg-[#00ff00]/10 border-[#00ff00]/20 text-[#00ff00]' : 'bg-emerald-50 border-emerald-100 text-emerald-600'}`}>
                <span className="text-[10px] font-black uppercase tracking-widest">Plan: 10 Slots</span>
              </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 10 }).map((_, i) => {
                const slotId = `slot-${i + 1}`;
                const isActive = currentSlotId === slotId;
                return (
                  <div 
                    key={slotId}
                    className={`p-6 rounded-3xl border transition-all ${isActive 
                      ? (isDark ? 'bg-white/5 border-[#00ff00] shadow-[0_0_30px_rgba(0,255,0,0.05)]' : 'bg-white border-neutral-900 shadow-xl') 
                      : (isDark ? 'bg-white/5 border-white/5 hover:border-white/10' : 'bg-white border-neutral-100 hover:border-neutral-300 shadow-sm')
                    }`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div 
                          className={`w-10 h-10 rounded-2xl flex items-center justify-center ${isActive ? (isDark ? 'bg-[#00ff00] text-black' : 'bg-neutral-900 text-[#ffffff]') : (isDark ? 'bg-white/5 text-neutral-500' : 'bg-neutral-100 text-neutral-400')}`}
                        >
                          <Layers className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className={`font-black text-sm uppercase tracking-tight ${isActive ? (isDark ? 'text-white' : 'text-neutral-900') : (isDark ? 'text-neutral-400' : 'text-neutral-600')}`}>
                            {window.localStorage.getItem(`slot_name_${slotId}`) || `Slot ${i + 1}`}
                          </h4>
                          <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">ID: {slotId}</p>
                        </div>
                      </div>
                      {isActive && (
                        <div className="flex items-center gap-2 text-[#00ff00] bg-[#00ff00]/10 px-3 py-1 rounded-full border border-[#00ff00]/20">
                          <Check className="w-3 h-3" />
                          <span className="text-[9px] font-black uppercase tracking-widest">Activo</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 relative">
                        <input 
                          type="text"
                          placeholder="Nombre del slot..."
                          defaultValue={window.localStorage.getItem(`slot_name_${slotId}`) || ''}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val) {
                              window.localStorage.setItem(`slot_name_${slotId}`, val);
                              // Refresh UI
                              setActiveSubTab(activeSubTab);
                            }
                          }}
                          className={`w-full bg-transparent border-b py-2 text-xs font-bold outline-none transition-all ${isDark ? 'border-white/10 text-white focus:border-[#00ff00]' : 'border-neutral-200 text-neutral-900 focus:border-neutral-900'}`}
                        />
                      </div>
                      <button 
                        onClick={() => onSlotChange?.(slotId)}
                        disabled={isActive}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 ${isActive ? 'opacity-30 cursor-not-allowed' : (isDark ? 'bg-white/10 text-[#ffffff] hover:bg-white/20' : 'bg-neutral-900 text-[#ffffff] hover:bg-neutral-800')}`}
                      >
                        {isActive ? 'Ingresado' : 'Ingresar'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className={`p-6 rounded-3xl border flex items-center gap-4 ${isDark ? 'bg-indigo-500/5 border-indigo-500/20 text-indigo-400' : 'bg-indigo-50 border-indigo-100 text-indigo-700'}`}>
              <Users className="w-5 h-5 shrink-0" />
              <p className="text-xs font-bold leading-relaxed">
                Cada <strong>Slot</strong> te permite separar tus equipos o departamentos dentro de la misma cuenta. Puedes renombrarlos según tu conveniencia (Ej: "Equipo Ventas", "Soporte Técnico").
              </p>
            </div>
          </div>
        );
      case 'Bot variables':
        return (
          <div className="space-y-8 animate-in fade-in duration-500">
            <header className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isDark ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-600'}`}>
                 <Variable className="w-6 h-6" />
              </div>
              <div>
                 <h3 className={`text-xl font-black uppercase tracking-tight ${isDark ? 'text-white' : 'text-neutral-900'}`}>Variables de Bot</h3>
                 <p className="text-xs text-neutral-500 font-bold uppercase tracking-widest">Datos globales para tus flujos</p>
              </div>
            </header>

            <div className={`rounded-3xl border ${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-neutral-100'} p-8 shadow-xl`}>
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                  <div>
                    <h4 className="font-black text-sm uppercase tracking-wider">Lista de Variables</h4>
                    <p className="text-xs text-neutral-500 mt-1">Usa estas variables en tus mensajes escribiendo <code className="text-xs bg-neutral-500/20 px-1 rounded">{'{{nombre_variable}}'}</code>.</p>
                  </div>
                  <button className={`px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 ${isDark ? 'bg-white text-black hover:bg-neutral-200' : 'text-black hover:opacity-80'}`} style={{ backgroundColor: isDark ? undefined : 'rgb(191, 255, 210)' }}>
                     <Plus className="w-4 h-4" />
                     Crear Variable
                  </button>
               </div>

               <div className="overflow-x-auto">
                 <table className="w-full text-left border-collapse min-w-[500px]">
                   <thead>
                     <tr className={`border-b ${isDark ? 'border-white/10' : 'border-neutral-100'}`}>
                       <th className="pb-3 text-[10px] uppercase tracking-widest font-black opacity-50 w-1/3">Nombre (Clave)</th>
                       <th className="pb-3 text-[10px] uppercase tracking-widest font-black opacity-50 w-1/2">Valor</th>
                       <th className="pb-3 text-[10px] uppercase tracking-widest font-black opacity-50 text-right">Acciones</th>
                     </tr>
                   </thead>
                   <tbody>
                     <tr className={`border-b transition-colors ${isDark ? 'border-white/5 hover:bg-white/5' : 'border-neutral-50 hover:bg-neutral-50'}`}>
                       <td className="py-4">
                         <div className="flex items-center gap-2">
                           <div className={`p-1.5 rounded-lg ${isDark ? 'bg-white/10 text-white' : 'bg-neutral-100 text-neutral-900'}`}>
                              <TagIcon className="w-3.5 h-3.5" />
                           </div>
                           <span className="font-mono text-xs font-bold">company_name</span>
                         </div>
                       </td>
                       <td className="py-4 text-xs font-medium">BotCRM Tech S.A.C.</td>
                       <td className="py-4 text-right">
                         <div className="flex items-center justify-end gap-2">
                            <button className="p-2 opacity-50 hover:opacity-100 transition-opacity rounded-lg hover:bg-neutral-500/10"><Edit2 className="w-4 h-4" /></button>
                            <button className="p-2 opacity-50 hover:opacity-100 transition-opacity text-red-500 rounded-lg hover:bg-red-500/10"><Trash2 className="w-4 h-4" /></button>
                         </div>
                       </td>
                     </tr>
                     <tr className={`border-b transition-colors ${isDark ? 'border-white/5 hover:bg-white/5' : 'border-neutral-50 hover:bg-neutral-50'}`}>
                       <td className="py-4">
                         <div className="flex items-center gap-2">
                           <div className={`p-1.5 rounded-lg ${isDark ? 'bg-white/10 text-white' : 'bg-neutral-100 text-neutral-900'}`}>
                              <TagIcon className="w-3.5 h-3.5" />
                           </div>
                           <span className="font-mono text-xs font-bold">support_email</span>
                         </div>
                       </td>
                       <td className="py-4 text-xs font-medium">soporte@botcrm.com</td>
                       <td className="py-4 text-right">
                         <div className="flex items-center justify-end gap-2">
                            <button className="p-2 opacity-50 hover:opacity-100 transition-opacity rounded-lg hover:bg-neutral-500/10"><Edit2 className="w-4 h-4" /></button>
                            <button className="p-2 opacity-50 hover:opacity-100 transition-opacity text-red-500 rounded-lg hover:bg-red-500/10"><Trash2 className="w-4 h-4" /></button>
                         </div>
                       </td>
                     </tr>
                   </tbody>
                 </table>
               </div>
            </div>
          </div>
        );
      case 'Block list':
        return (
          <div className="space-y-8 animate-in fade-in duration-500">
            <header className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isDark ? 'bg-red-500/20 text-red-500' : 'bg-red-100 text-red-600'}`}>
                 <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                 <h3 className={`text-xl font-black uppercase tracking-tight ${isDark ? 'text-white' : 'text-neutral-900'}`}>Lista de Bloqueo</h3>
                 <p className="text-xs text-neutral-500 font-bold uppercase tracking-widest">Bloqueo permanente hasta desbloquear manualmente</p>
              </div>
            </header>

            <div className={`rounded-3xl border ${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-neutral-100'} p-8 shadow-xl`}>
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                  <div>
                    <h4 className="font-black text-sm uppercase tracking-wider">Contactos Bloqueados</h4>
                    <p className="text-xs text-neutral-500 mt-1">No se guardan imágenes, videos, audios ni documentos de estos contactos. Los textos sí llegan.</p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                    <input
                      type="text"
                      value={blockPhoneInput}
                      onChange={e => setBlockPhoneInput(e.target.value)}
                      placeholder="Número o ID del contacto"
                      className={`px-4 py-3 rounded-xl text-sm font-mono border outline-none focus:ring-2 focus:ring-red-500/30 ${isDark ? 'bg-black/30 border-white/10 text-white placeholder:text-white/30' : 'bg-neutral-50 border-neutral-200 text-neutral-900'}`}
                    />
                    <button
                      type="button"
                      onClick={handleBlockByPhone}
                      disabled={blockSaving || !blockPhoneInput.trim()}
                      className={`px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 border disabled:opacity-50 ${isDark ? 'border-red-500/30 text-red-500 hover:bg-red-500/10' : 'border-red-200 text-red-600 hover:bg-red-50'}`}
                    >
                      {blockSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                      Bloquear
                    </button>
                  </div>
               </div>

               <div className="overflow-x-auto">
                 <table className="w-full text-left border-collapse min-w-[500px]">
                   <thead>
                     <tr className={`border-b ${isDark ? 'border-white/10' : 'border-neutral-100'}`}>
                       <th className="pb-3 text-[10px] uppercase tracking-widest font-black opacity-50">Número / Identificador</th>
                       <th className="pb-3 text-[10px] uppercase tracking-widest font-black opacity-50">Canal</th>
                       <th className="pb-3 text-[10px] uppercase tracking-widest font-black opacity-50 text-right">Acciones</th>
                     </tr>
                   </thead>
                   <tbody>
                     {blockedLoading ? (
                       <tr>
                         <td colSpan={3} className="py-8 text-center text-sm opacity-60">
                           <Loader2 className="w-5 h-5 animate-spin inline-block mr-2" />
                           Cargando...
                         </td>
                       </tr>
                     ) : blockedUsers.length === 0 ? (
                       <tr>
                         <td colSpan={3} className="py-8 text-center text-sm opacity-50">
                           No hay contactos bloqueados
                         </td>
                       </tr>
                     ) : (
                       blockedUsers.map(user => (
                         <tr key={user.id} className={`border-b transition-colors ${isDark ? 'border-white/5 hover:bg-white/5' : 'border-neutral-50 hover:bg-neutral-50'}`}>
                           <td className="py-4">
                             <div className="flex items-center gap-3">
                               <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center text-red-500">
                                 <UserX className="w-4 h-4" />
                               </div>
                               <div>
                                 <div className="font-bold text-sm">{user.name || user.phone}</div>
                                 <div className="font-mono text-xs opacity-60">{user.phone}</div>
                               </div>
                             </div>
                           </td>
                           <td className="py-4 text-xs opacity-70 capitalize">{user.channel || 'whatsapp'}</td>
                           <td className="py-4 text-right">
                             <button
                               type="button"
                               onClick={() => handleUnblockUser(user.id)}
                               className="px-4 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg border transition-all hover:bg-neutral-500/10 opacity-70 hover:opacity-100"
                             >
                               Desbloquear
                             </button>
                           </td>
                         </tr>
                       ))
                     )}
                   </tbody>
                 </table>
               </div>
            </div>
          </div>
        );
      case 'Integrations':
        return (
          <SettingsIntegrationsPane 
            auth={auth} 
            selectedKey={activeChannel as any} 
            onIntegrationChange={onIntegrationChange} 
            activeSlotId={activeSlotId}
            isLightTheme={!isDark}
          />
        );
      case 'Data':
        return (
          <div className="animate-in fade-in duration-500">
            <UsageStats 
                theme={isDark ? 'dark' : 'light'}
                planType={auth.company?.plan_type || 'Básico'}
                iaPlan={auth.company?.ia_plan || 'Standard'}
                storageUsed={auth.company?.storage_used_mb || 0}
                storageLimit={auth.company?.storage_limit_mb || 1024}
                messagesSent={auth.company?.messages_sent || 0}
                messageLimit={auth.company?.message_limit || 1000}
                userCount={auth.company?.user_count || 1}
                userLimit={auth.company?.user_limit || 2}
                onUpgrade={() => setActiveSubTab('Mejorar plan')}
            />
          </div>
        );
      case 'Cuenta':
        return (
          <div className="space-y-8 animate-in fade-in duration-500">
             <header className="flex items-center gap-4">
                <div className="w-12 h-12 bg-neutral-900 rounded-2xl flex items-center justify-center text-white shadow-lg">
                   <CreditCard className="w-6 h-6" />
                </div>
                <div>
                   <h3 className={`text-xl font-black uppercase tracking-tight ${isDark ? 'text-white' : 'text-neutral-900'}`}>Métodos de Pago</h3>
                   <p className="text-xs text-neutral-500 font-bold uppercase tracking-widest">Tus tarjetas vinculadas</p>
                </div>
             </header>

             <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Credit Card Graphic */}
                <div className="relative p-8 rounded-[2rem] overflow-hidden bg-gradient-to-br from-neutral-900 to-black text-white shadow-2xl h-56 flex flex-col justify-between transform transition-all hover:scale-[1.02]">
                   <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20"></div>
                   <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#bed9d1]/10 rounded-full blur-2xl -ml-10 -mb-10"></div>
                   
                   <div className="relative flex justify-between items-start">
                      <div className="w-12 h-8 bg-white/20 rounded-md flex items-center justify-center">
                         <div className="w-8 h-5 rounded-sm border border-white/30 opacity-50"></div>
                      </div>
                      <span className="text-2xl font-black italic tracking-wider opacity-90" style={{ color: '#8cf586' }}>VISA</span>
                   </div>
                   
                   <div className="relative">
                      <p className="font-mono text-2xl tracking-[6px] mb-4 opacity-90" style={{ color: '#8cf586' }}>**** **** **** 4242</p>
                      <div className="flex justify-between items-end">
                         <div>
                            <p className="text-[9px] uppercase tracking-widest opacity-50 mb-1" style={{ color: '#8cf586' }}>Titular de la tarjeta</p>
                            <p className="text-sm font-bold uppercase tracking-wider" style={{ color: '#8cf586' }}>{auth.user?.name || 'EMPRESA S.A.C.'}</p>
                         </div>
                         <div className="text-right">
                            <p className="text-[9px] uppercase tracking-widest opacity-50 mb-1" style={{ color: '#8cf586' }}>Expira</p>
                            <p className="text-sm font-bold tracking-wider" style={{ color: '#8cf586' }}>12/28</p>
                         </div>
                      </div>
                   </div>
                </div>

                {/* Card Settings / Actions */}
                <div className="space-y-4 flex flex-col justify-center">
                   <div className={`p-8 rounded-3xl border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-neutral-100 shadow-xl'}`}>
                      <h4 className="font-black text-sm uppercase tracking-wider mb-2 flex items-center gap-2" style={{ color: '#8cf586' }}>
                         <Check className="w-4 h-4" />
                         Tarjeta Principal
                      </h4>
                      <p className="text-xs text-neutral-500 leading-relaxed mb-8">Esta tarjeta se usará automáticamente para el cobro de tu suscripción mensual a los planes maestros y el consumo de la IA.</p>
                      <div className="flex gap-4">
                         <button className={`px-6 py-4 rounded-xl font-bold text-xs uppercase tracking-wider flex-1 transition-all active:scale-95 flex items-center justify-center gap-2 ${isDark ? 'bg-white text-black hover:bg-neutral-200' : 'bg-neutral-900 hover:bg-black'}`} style={{ color: '#8cf586' }}>
                            <Edit2 className="w-3.5 h-3.5" />
                            Actualizar
                         </button>
                         <button className={`px-6 py-4 rounded-xl font-bold text-xs uppercase tracking-wider transition-all active:scale-95 border ${isDark ? 'border-white/20 text-white hover:bg-white/10' : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'}`}>Eliminar</button>
                      </div>
                   </div>
                </div>
             </div>
          </div>
        );
      case 'Mejorar plan':
        return (
          <div className="space-y-8 animate-in fade-in duration-500">
             <header className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#bed9d1] rounded-2xl flex items-center justify-center text-black">
                   <Rocket className="w-6 h-6" />
                </div>
                <div>
                   <h3 className={`text-xl font-black uppercase tracking-tight ${isDark ? 'text-white' : 'text-neutral-900'}`}>Planes Maestros</h3>
                   <p className="text-xs text-neutral-500 font-bold uppercase tracking-widest">Escala tu ecosistema</p>
                </div>
             </header>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                   <h4 className="text-[10px] font-black text-neutral-500 uppercase tracking-[4px] px-2">Precisión IA</h4>
                   <div className="space-y-2">
                     {PRECISIÓN_IA_PLANS.map((plan, idx) => {
                        const isSelected = selectedIA === idx;
                        const forceWhiteText = isSelected && !isDark;
                        return (
                          <div key={plan.name} onClick={() => setSelectedIA(idx)} className={`p-5 rounded-2xl border transition-all cursor-pointer group ${isSelected ? (isDark ? 'bg-[#e7c90a] border-[#e7c90a] text-black shadow-[0_0_20px_rgba(231,201,10,0.2)]' : 'bg-neutral-900 border-neutral-900 text-white shadow-xl') : (isDark ? 'bg-white/5 border-white/5 text-neutral-400 hover:border-white/10' : 'bg-white border-neutral-100 text-neutral-600 hover:border-neutral-300 shadow-sm')}`}>
                             <div className="flex justify-between items-center">
                                <h5 className={`font-black text-sm uppercase tracking-tight ${forceWhiteText ? '!text-white' : ''}`} style={forceWhiteText ? { color: '#ffffff' } : {}}>{plan.name}</h5>
                                <p className={`text-xs font-black ${forceWhiteText ? '!text-white' : ''}`} style={forceWhiteText ? { color: '#ffffff' } : {}}>S/. {plan.price}</p>
                             </div>
                          </div>
                        );
                     })}
                   </div>
                </div>
                <div className="space-y-4">
                   <h4 className="text-[10px] font-black text-neutral-500 uppercase tracking-[4px] px-2">Almacenamiento</h4>
                   <div className="space-y-2">
                     {STORAGE_PLANS.map((plan, idx) => (
                      <div key={plan.name} onClick={() => setSelectedStorage(idx)} className={`p-5 rounded-2xl border transition-all cursor-pointer group ${selectedStorage === idx ? (isDark ? 'bg-white/10 border-[#e7c90a] shadow-[0_0_20px_rgba(255,255,255,0.05)]' : 'bg-neutral-50 border-neutral-900 text-neutral-900 shadow-xl') : (isDark ? 'bg-white/5 border-white/5 text-neutral-400 hover:border-white/10' : 'bg-white border-neutral-100 text-neutral-600 hover:border-neutral-300 shadow-sm')}`}>
                         <div className="flex justify-between items-center">
                            <h5 className={`font-black text-sm uppercase tracking-tight ${selectedStorage === idx && !isDark ? 'text-neutral-900' : ''}`}>{plan.name}</h5>
                            <p className={`text-xs font-black ${selectedStorage === idx && isDark ? 'text-[#e7c90a]' : (isDark ? 'text-white' : 'text-neutral-900')}`}>S/. {plan.price}</p>
                         </div>
                      </div>
                     ))}
                   </div>
                </div>
             </div>

             <div className={`${isDark ? 'bg-white/5 border-white/10' : 'bg-neutral-900 text-white'} rounded-3xl border p-8 flex flex-col md:flex-row items-center justify-between gap-8 mt-10 shadow-2xl`}>
                <div className="text-center md:text-left">
                   <p className={`text-[10px] font-black uppercase tracking-[4px] mb-2 ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>Total Mensual</p>
                   <span className={`text-4xl font-black ${isDark ? 'text-[#e7c90a]' : '!text-white'}`} style={!isDark ? { color: '#ffffff' } : {}}>S/. {PRECISIÓN_IA_PLANS[selectedIA].price + STORAGE_PLANS[selectedStorage].price}</span>
                </div>
                <button onClick={onUpgrade} className={`w-full md:w-auto px-10 py-5 font-black text-sm rounded-2xl uppercase tracking-[2px] transition-all active:scale-95 flex items-center justify-center gap-3 ${isDark ? 'bg-[#e7c90a] text-black hover:shadow-[0_0_30px_rgba(231,201,10,0.3)]' : 'bg-white text-neutral-900 hover:bg-neutral-100'}`}>
                   Actualizar Ahora
                   <ArrowRight className="w-5 h-5" />
                </button>
             </div>
          </div>
        );
      case 'User':
        return (
          <div className="space-y-8 animate-in fade-in duration-500">
             <div className={`${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-neutral-100 shadow-xl'} rounded-[40px] border p-12 flex flex-col items-center text-center`}>
                <div className={`w-32 h-32 rounded-[40px] border-4 p-1.5 shadow-2xl overflow-hidden mb-8 ${isDark ? 'bg-neutral-900 border-white/10' : 'bg-neutral-50 border-neutral-200'}`}>
                   <img src={auth.user?.photo_url || auth.user?.avatar || BOT_PROFILE_PLACEHOLDER_AVATAR} className="w-full h-full object-cover rounded-[30px]" alt="User" />
                </div>
                <h2 className={`text-3xl font-black tracking-tighter ${isDark ? 'text-white' : 'text-neutral-900'}`}>{auth.user?.name || 'Admin User'}</h2>
                <div className="flex items-center gap-2 mt-2 px-4 py-1.5 rounded-full bg-neutral-500/10 border border-neutral-500/20">
                   <Mail className="w-3.5 h-3.5 text-neutral-500" />
                   <p className="text-xs text-neutral-500 font-bold">{auth.user?.email}</p>
                </div>
                
                <div className="w-full h-px bg-white/5 my-10"></div>
                
                <button onClick={onLogout} className="px-10 py-4 bg-red-500/10 border border-red-500/30 text-red-500 font-bold text-xs rounded-2xl uppercase tracking-[3px] hover:bg-red-500 hover:text-white transition-all active:scale-95">Cerrar Sesión</button>
             </div>
          </div>
        );
      case 'Webhooks':
        const webhooksBase = PUBLIC_API_BASE.replace(/\/$/, '');
        
        const hooks = [
          { 
            name: 'Instagram Business', 
            url: `${webhooksBase}/webhook/instagram`, 
            icon: <Globe className="w-5 h-5" />,
            color: '#E4405F',
            desc: 'Para recibir mensajes de Instagram Direct y comentarios.'
          },
          { 
            name: 'Facebook Messenger', 
            url: `${webhooksBase}/webhook/instagram`, 
            icon: <MessageSquare className="w-5 h-5" />,
            color: '#0084FF',
            desc: 'Usa la misma URL que Instagram para tu página de Facebook.'
          },
          { 
            name: 'WhatsApp Cloud API', 
            url: `${webhooksBase}/webhook/whatsapp`, 
            icon: <Zap className="w-5 h-5" />,
            color: '#25D366',
            desc: 'Configura esta URL en tu panel de Meta for Developers.'
          },
          { 
            name: 'Twilio Gateway', 
            url: `${webhooksBase}/webhook/twilio`, 
            icon: <Monitor className="w-5 h-5" />,
            color: '#F22F46',
            desc: 'Para integraciones de WhatsApp SMS y Twilio Voice.'
          },
          { 
            name: 'Telegram Bot', 
            url: `${webhooksBase}/webhook/telegram`, 
            icon: <Send className="w-5 h-5" />,
            color: '#0088CC',
            desc: 'Configura esta URL en el SetWebhook de tu bot.'
          }
        ];

        return (
          <div className="space-y-8 animate-in fade-in duration-500 py-4">
             <header className="space-y-2">
                <h3 className={`text-2xl font-black uppercase tracking-tight ${isDark ? 'text-white' : 'text-neutral-900'}`}>Puntos de Enlace (Webhooks)</h3>
                <p className={`text-sm ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
                  Configura estas URLs en tus plataformas externas para habilitar la comunicación bidireccional.
                </p>
             </header>

             <div className="grid grid-cols-1 gap-6">
                {hooks.map((wh) => (
                  <div key={wh.name} className={`${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-neutral-100 shadow-sm'} rounded-[24px] border p-6 transition-all hover:scale-[1.01]`}>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                       <div className="flex items-center gap-4">
                          <div className="p-4 rounded-2xl shrink-0" style={{ backgroundColor: `${wh.color}15`, color: wh.color }}>
                             {wh.icon}
                          </div>
                          <div>
                             <h4 className={`font-black text-sm uppercase tracking-tight ${isDark ? 'text-white' : 'text-neutral-900'}`}>{wh.name}</h4>
                             <p className="text-[11px] text-neutral-500 font-medium">{wh.desc}</p>
                          </div>
                       </div>
                       
                       <div className={`flex-1 flex items-center gap-3 p-3 rounded-2xl border ${isDark ? 'bg-black/40 border-white/5' : 'bg-neutral-50 border-neutral-200'}`}>
                          <code className={`flex-1 text-[10px] font-mono break-all px-2 ${isDark ? 'text-[#00ff00]' : 'text-blue-600'}`}>
                             {wh.url}
                          </code>
                          <button 
                            onClick={() => {
                              navigator.clipboard.writeText(wh.url);
                              // Feedback visual simple
                              const btn = document.getElementById(`btn-${wh.name}`);
                              if (btn) btn.innerText = '¡Copiado!';
                              setTimeout(() => { if (btn) btn.innerText = 'Copiar'; }, 2000);
                            }}
                            className={`shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 ${isDark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-white text-green-500 hover:bg-gray-50 shadow-sm border border-gray-100'}`}
                          >
                             <Copy className="w-3 h-3" />
                             <span id={`btn-${wh.name}`}>Copiar</span>
                          </button>
                       </div>
                    </div>
                  </div>
                ))}
             </div>

             <div className={`p-6 rounded-3xl border flex items-center gap-4 ${isDark ? 'bg-blue-500/5 border-blue-500/20 text-blue-400' : 'bg-blue-50 border-blue-100 text-blue-700'}`}>
                <Sparkles className="w-5 h-5 shrink-0" />
                <p className="text-xs font-bold leading-relaxed">
                   <strong>Tip Pro:</strong> Asegúrate de que el token de verificación en tu panel de Meta coincida con el configurado en tus variables de entorno para una sincronización perfecta.
                </p>
             </div>

             {/* NUEVA SECCIÓN: CONEXIÓN ERP / CATÁLOGO */}
             <div className="pt-8 border-t border-white/5 space-y-6">
                <header className="space-y-2">
                   <div className="flex items-center gap-3">
                      <h3 className={`text-xl font-black uppercase tracking-tight ${isDark ? 'text-white' : 'text-neutral-900'}`}>Conexión con ERP Iconos</h3>
                      <span className="px-2 py-0.5 bg-[#00ff00]/10 text-[#00ff00] text-[9px] font-black uppercase rounded-md border border-[#00ff00]/20">Catálogo</span>
                   </div>
                   <p className={`text-sm ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
                      Configura las credenciales de tu ERP para sincronizar productos, stock e imágenes directamente en tu CRM.
                   </p>
                </header>

                <div className={`${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-neutral-100 shadow-sm'} rounded-[24px] border p-8 space-y-8`}>
                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      <div className="space-y-3">
                         <label className={`text-[10px] font-black uppercase tracking-[3px] ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>ID Empresa (ERP)</label>
                         <div className={`flex items-center gap-3 p-4 rounded-2xl border ${isDark ? 'bg-black/40 border-white/5' : 'bg-neutral-50 border-neutral-200'}`}>
                            <User className={`w-5 h-5 ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`} />
                            <input 
                               type="text" 
                               value={erpCompanyId}
                               onChange={(e) => setErpCompanyId(e.target.value)}
                               placeholder="empresa_001"
                               className={`bg-transparent border-none outline-none w-full text-sm font-bold ${isDark ? 'text-white' : 'text-neutral-900'} placeholder:text-neutral-600`}
                            />
                         </div>
                      </div>

                      <div className="space-y-3">
                         <label className={`text-[10px] font-black uppercase tracking-[3px] ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>Firebase API Key</label>
                         <div className={`flex items-center gap-3 p-4 rounded-2xl border ${isDark ? 'bg-black/40 border-white/5' : 'bg-neutral-50 border-neutral-200'}`}>
                            <Zap className={`w-5 h-5 ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`} />
                            <input 
                               type="password" 
                               value={firebaseApiKey}
                               onChange={(e) => setFirebaseApiKey(e.target.value)}
                               placeholder="AIzaSy..."
                               className={`bg-transparent border-none outline-none w-full text-sm font-bold ${isDark ? 'text-white' : 'text-neutral-900'} placeholder:text-neutral-600 font-mono`}
                            />
                         </div>
                      </div>

                      <div className="space-y-3">
                         <label className={`text-[10px] font-black uppercase tracking-[3px] ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>Firebase Project ID</label>
                         <div className={`flex items-center gap-3 p-4 rounded-2xl border ${isDark ? 'bg-black/40 border-white/5' : 'bg-neutral-50 border-neutral-200'}`}>
                            <Cpu className={`w-5 h-5 ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`} />
                            <input 
                               type="text" 
                               value={erpProjectId}
                               onChange={(e) => setErpProjectId(e.target.value)}
                               placeholder="cubic-9dfb1"
                               className={`bg-transparent border-none outline-none w-full text-sm font-bold ${isDark ? 'text-white' : 'text-neutral-900'} placeholder:text-neutral-600`}
                            />
                         </div>
                      </div>
                   </div>

                   <div className="space-y-4">
                      <label className={`text-[10px] font-black uppercase tracking-[3px] ${isDark ? 'text-neutral-500' : 'text-gray-400'}`}>URL del Webhook de Entrada (ERP)</label>
                      <div className="flex flex-col md:flex-row gap-4">
                         <div className={`flex-1 flex items-center gap-3 p-4 rounded-2xl border ${isDark ? 'bg-black/40 border-white/5' : 'bg-neutral-50 border-neutral-200'}`}>
                            <LinkIcon className={`w-5 h-5 ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`} />
                            <input 
                               type="text" 
                               value={erpUrl}
                               onChange={(e) => setErpUrl(e.target.value)}
                               placeholder="https://tu-erp.com/api/webhooks/cerebro"
                               className={`bg-transparent border-none outline-none w-full text-sm font-bold ${isDark ? 'text-[#00ff00]' : 'text-blue-600'} placeholder:text-neutral-600`}
                            />
                         </div>
                         <button 
                            onClick={handleSaveErpConfig}
                            disabled={savingErp}
                            className={`shrink-0 h-14 px-8 rounded-2xl flex items-center justify-center gap-3 font-black text-xs uppercase tracking-[2px] transition-all active:scale-95 ${savingErp ? 'opacity-50' : (isDark ? 'bg-[#e7c90a] text-black hover:shadow-[0_0_20px_rgba(231,201,10,0.3)]' : 'bg-neutral-900 text-white hover:bg-neutral-800 shadow-xl')}`}
                         >
                            {savingErp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                            {savingErp ? 'Guardando...' : 'Vincular ERP'}
                         </button>
                      </div>
                   </div>
                   
                   <div className={`p-4 rounded-2xl border ${isDark ? 'bg-green-500/5 border-green-500/10 text-green-500/60' : 'bg-green-50 border-green-100 text-green-700'} flex items-center gap-4`}>
                      <Activity className="w-4 h-4 shrink-0" />
                      <p className="text-[10px] font-bold uppercase tracking-wider leading-relaxed">
                         Al configurar estos campos, podrás sincronizar tu catálogo desde la sección "Catálogo" usando el botón "ACTUALIZAR".
                      </p>
                   </div>
                </div>
             </div>
          </div>
        );

    }
  };

  return (
    <div className={`w-full h-full flex flex-col no-scrollbar transition-colors duration-300 ${isDark ? 'bg-[#050505]' : 'bg-white'}`}>
      {/* Settings Title Header - MATCHING SCREENSHOT */}
      <div className={`shrink-0 px-4 md:px-8 pt-6 md:pt-8 pb-4 flex justify-between items-end ${isDark ? 'bg-[#050505]' : 'bg-white'}`}>
         <div>
            <h1 className={`text-3xl md:text-4xl font-black tracking-tight ${isDark ? 'text-white' : 'text-[#111827]'}`}>Bot Settings</h1>
         </div>
      </div>

      {/* Settings Navigation Tabs - MATCHING SCREENSHOT */}
      <header className={`shrink-0 border-b overflow-x-auto no-scrollbar scroll-smooth transition-colors ${isDark ? 'bg-[#050505] border-white/5' : 'bg-white border-neutral-100'}`}>
        <div className="flex items-center min-w-max px-4 md:px-8">
          {navItems.map(item => (
            <button 
              key={item} 
              onClick={() => setActiveSubTab(item)}
              className={`px-3 md:px-4 py-3 md:py-4 text-[10px] md:text-xs font-bold uppercase tracking-tight transition-all relative border-b-2 ${
                activeSubTab === item 
                  ? (isDark ? 'text-[#e7c90a] border-[#e7c90a]' : 'text-blue-600 border-blue-600') 
                  : `border-transparent ${isDark ? 'text-neutral-600 hover:text-neutral-400' : 'text-neutral-400 hover:text-neutral-900'}`
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </header>

      {/* Settings Content Area */}
      <main className={`flex-1 overflow-y-auto no-scrollbar ${isDark ? 'p-4 md:p-10' : 'p-0 md:p-0'}`}>
         <div className={`w-full h-full ${activeSubTab === 'Integrations' ? 'p-0' : 'max-w-4xl mx-auto p-4 md:p-10 animate-in fade-in slide-in-from-bottom-2 duration-500'}`}>
            {renderContent()}
         </div>
      </main>
    </div>
  );
};
