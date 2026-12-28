import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserRound,
  X,
  Activity,
} from 'lucide-react';
import { API_BASE_URL } from '../constants/api';

export type OpenAccount = {
  id: string;
  companyId: string;
  companyName?: string;
  slotId: string;
  externalId?: string;
  name: string;
  phoneNumber: string;
  avatar: string;
  status?: string;
  isCurrent?: boolean;
  isCurrentCompany?: boolean;
  switchable?: boolean;
  billingMode?: 'incluido' | 'consumo';
};

type AccountSwitcherProps = {
  onClose: () => void;
  /** Abre el asistente oficial de Meta (Embedded Signup) para iniciar/añadir cuenta. */
  onMetaLogin: () => void;
  onOpenEcosystem: () => void;
  onSwitchAccount: (account: OpenAccount) => Promise<void> | void;
  highlightAccount?: OpenAccount | null;
  highlightMessage?: string | null;
  theme?: 'dark' | 'light';
};

const REMEMBERED_KEY = 'crm_open_accounts';
export const ACCOUNTS_CHANGED_EVENT = 'open_accounts_changed';

function getHeaders(): HeadersInit {
  let token = '';
  try {
    token = JSON.parse(localStorage.getItem('crm_auth') || '{}')?.token || '';
  } catch {
    // ignore
  }
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    'x-slot-id': localStorage.getItem('activeSlotId') || 'slot-1',
  };
}

export function useIsLightTheme(): boolean {
  const [isLight, setIsLight] = useState(() => {
    try {
      return (
        localStorage.getItem('theme') === 'light' ||
        document.documentElement.classList.contains('theme-light')
      );
    } catch {
      return false;
    }
  });
  useEffect(() => {
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<{ theme?: string }>)?.detail?.theme;
      if (next === 'light' || next === 'dark') setIsLight(next === 'light');
    };
    window.addEventListener('theme_changed', onChange);
    return () => window.removeEventListener('theme_changed', onChange);
  }, []);
  return isLight;
}

export function readRememberedAccounts(): OpenAccount[] {
  try {
    const arr = JSON.parse(localStorage.getItem(REMEMBERED_KEY) || '[]');
    return Array.isArray(arr) ? arr.slice(0, 10) : [];
  } catch {
    return [];
  }
}

function currentAccountKey(): string {
  let companyId = '';
  try {
    companyId = String(JSON.parse(localStorage.getItem('crm_auth') || '{}')?.company?.id || '');
  } catch {
    // ignore
  }
  const slotId = localStorage.getItem('activeSlotId') || 'slot-1';
  return `${companyId}:${slotId}`;
}

/** Cuentas guardadas anteriormente distintas de la sesión activa. */
export function getPreviousOpenAccounts(): OpenAccount[] {
  const currentKey = currentAccountKey();
  return readRememberedAccounts().filter((a) => a.id !== currentKey);
}

function notifyAccountsChanged() {
  try {
    window.dispatchEvent(new CustomEvent(ACCOUNTS_CHANGED_EVENT));
  } catch {
    // ignore
  }
}

export function rememberAccount(account: OpenAccount): void {
  try {
    const current = readRememberedAccounts().filter((a) => a.id !== account.id);
    const clean = {
      id: account.id,
      companyId: account.companyId,
      companyName: account.companyName,
      slotId: account.slotId,
      externalId: account.externalId,
      name: account.name,
      phoneNumber: account.phoneNumber,
      avatar: account.avatar,
    };
    localStorage.setItem(REMEMBERED_KEY, JSON.stringify([clean, ...current].slice(0, 10)));
    notifyAccountsChanged();
  } catch {
    // ignore
  }
}

/** Hook para mostrar UI de "cuentas abiertas" solo cuando hay cuentas anteriores reales. */
export function useHasPreviousAccounts(): boolean {
  const [hasPrevious, setHasPrevious] = useState(() => getPreviousOpenAccounts().length > 0);

  useEffect(() => {
    const refresh = () => setHasPrevious(getPreviousOpenAccounts().length > 0);
    window.addEventListener(ACCOUNTS_CHANGED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    refresh();
    // También consultar el servidor por si hay otras cuentas abiertas con el mismo correo
    let cancelled = false;
    let hasToken = false;
    try {
      hasToken = Boolean(JSON.parse(localStorage.getItem('crm_auth') || '{}')?.token);
    } catch {
      // ignore
    }
    if (!hasToken) {
      return () => {
        cancelled = true;
        window.removeEventListener(ACCOUNTS_CHANGED_EVENT, refresh);
        window.removeEventListener('storage', refresh);
      };
    }
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/accounts/list`, { headers: getHeaders() });
        if (!res.ok) return;
        const json = await res.json().catch(() => null);
        if (cancelled || !Array.isArray(json?.accounts)) return;
        const others = json.accounts.filter((a: OpenAccount) => !a.isCurrent && a.switchable);
        for (const acc of others) rememberAccount(acc);
        if (others.length > 0 && !cancelled) setHasPrevious(true);
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
      window.removeEventListener(ACCOUNTS_CHANGED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return hasPrevious;
}

export const AccountSwitcher: React.FC<AccountSwitcherProps> = ({
  onClose,
  onMetaLogin,
  onOpenEcosystem,
  onSwitchAccount,
  highlightAccount,
  highlightMessage,
  theme,
}) => {
  const detectedLight = useIsLightTheme();
  const isDark = theme ? theme === 'dark' : !detectedLight;
  const [accounts, setAccounts] = useState<OpenAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<{ companyId: string; slotId: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/accounts/list`, { headers: getHeaders() });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
      const list: OpenAccount[] = Array.isArray(json?.accounts) ? json.accounts : [];
      setCurrent(json?.current || null);
      setAccounts(list);
      for (const acc of list) {
        if (acc.isCurrent || acc.switchable) rememberAccount(acc);
      }
    } catch (e: any) {
      setError(e?.message || 'No se pudieron cargar las cuentas abiertas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSelect = async (acc: OpenAccount) => {
    setSwitchingId(acc.id);
    setError(null);
    try {
      const currentId = `${current?.companyId || ''}:${current?.slotId || 'slot-1'}`;
      if (acc.isCurrent || acc.id === currentId) {
        onClose();
        return;
      }
      if (acc.switchable === false) {
        setError(
          'Esta cuenta está abierta con otro correo. Cambia a la cuenta dueña de ese número o desconéctala en esa empresa.'
        );
        return;
      }
      await onSwitchAccount(acc);
      onClose();
    } catch (e: any) {
      setError(e?.message || 'No se pudo cambiar de cuenta.');
    } finally {
      setSwitchingId(null);
    }
  };

  // Si el backend devuelve una cuenta resaltada (ej. "ya está abierta"), va primero
  const merged = [...accounts];
  if (highlightAccount) {
    const idx = merged.findIndex((a) => a.id === highlightAccount.id);
    if (idx > 0) {
      const [found] = merged.splice(idx, 1);
      merged.unshift(found);
    } else if (idx < 0) {
      merged.unshift(highlightAccount);
    }
  }
  const suggested = getPreviousOpenAccounts().filter(
    (r) => !merged.some((a) => a.id === r.id)
  );
  const currentKey = `${current?.companyId || ''}:${current?.slotId || 'slot-1'}`;
  const highlightCanSwitch = Boolean(
    highlightAccount?.switchable && !highlightAccount.isCurrent && highlightAccount.id !== currentKey
  );
  const primaryTarget: OpenAccount | null = highlightCanSwitch
    ? highlightAccount || null
    : merged.find((a) => a.switchable !== false && !a.isCurrent && a.id !== currentKey) || null;

  // Paleta alineada al tema global (Claro / Oscuro)
  const overlay = isDark ? 'bg-black/70' : 'bg-gray-900/35';
  const surface = isDark
    ? 'bg-[#111418] border-white/10 text-white shadow-[0_0_80px_-15px_rgba(0,0,0,0.9)]'
    : 'bg-white border-gray-200 text-gray-900 shadow-2xl';
  const divider = isDark ? 'border-white/10 bg-black/20' : 'border-gray-200 bg-gray-50';
  const textSub = isDark ? 'text-[#8696a0]' : 'text-gray-500';
  const textBody = isDark ? 'text-[#d1d7db]' : 'text-gray-700';
  const rowBase = isDark
    ? 'bg-white/[0.03] border-white/5 hover:bg-white/[0.08]'
    : 'bg-white border-gray-200 hover:bg-gray-50';
  const rowActive = isDark
    ? 'bg-[#25D366]/10 border-[#25D366]/30'
    : 'bg-[#25D366]/10 border-[#25D366]/40';
  const btnSecondary = isDark
    ? 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
    : 'bg-white hover:bg-gray-100 border-gray-300 text-gray-800';
  const subChip = isDark
    ? 'bg-white/10 text-[#8696a0]'
    : 'bg-gray-200 text-gray-600';

  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center p-4">
      <div className={`absolute inset-0 backdrop-blur-sm ${overlay}`} onClick={onClose} />
      <div
        className={`relative z-10 w-full max-w-[420px] rounded-3xl border overflow-hidden animate-in fade-in zoom-in-95 duration-200 ${surface}`}
        role="dialog"
        aria-modal="true"
        aria-label="Cambiar de cuenta"
      >
        {/* Header estilo Meta */}
        <div className={`flex items-center justify-between px-5 py-4 border-b ${isDark ? 'border-white/10' : 'border-gray-200'}`}>
          <div>
            <h3 className="font-black text-base tracking-tight">Cambiar de cuenta</h3>
            <p className={`text-[11px] mt-0.5 ${textSub}`}>
              Cuentas abiertas · no se cierra ninguna sesión
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${btnSecondary}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {(highlightMessage || highlightAccount) && (
          <div
            className={`mx-4 mt-4 rounded-2xl border p-3 text-xs leading-relaxed ${
              isDark
                ? 'border-[#e7c90a]/30 bg-[#e7c90a]/10 text-[#f5df6e]'
                : 'border-amber-300 bg-amber-50 text-amber-800'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {highlightMessage || 'Esta cuenta ya está abierta'}
            </div>
            {highlightAccount && highlightAccount.switchable === false && (
              <p className="mt-1 pl-6 opacity-90">
                Para entrar, usa «Iniciar sesión con Meta» con el correo dueño de esa cuenta.
              </p>
            )}
          </div>
        )}

        {error && (
          <div className="mx-4 mt-4 rounded-2xl border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-300 leading-relaxed">
            {error}
          </div>
        )}

        <div className="max-h-[46vh] overflow-y-auto custom-scrollbar px-3 py-3 space-y-1.5">
          {loading && accounts.length === 0 && (
            <div className={`py-8 text-center text-xs flex items-center justify-center gap-2 ${textSub}`}>
              <RefreshCw className="w-4 h-4 animate-spin" /> Cargando cuentas abiertas...
            </div>
          )}

          {!loading && merged.length === 0 && suggested.length === 0 && (
            <div className={`py-8 text-center text-xs ${textSub}`}>
              Aún no hay cuentas abiertas. Inicia sesión con Meta para abrir la primera.
            </div>
          )}

          {merged.map((acc) => {
            const active = Boolean(acc.isCurrent);
            return (
              <button
                key={acc.id}
                type="button"
                disabled={switchingId !== null}
                onClick={() => void handleSelect(acc)}
                className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all disabled:opacity-60 ${active ? rowActive : rowBase}`}
              >
                <div
                  className={`w-11 h-11 rounded-full overflow-hidden shrink-0 border flex items-center justify-center ${
                    isDark ? 'bg-[#00a884]/20 border-white/10' : 'bg-emerald-50 border-gray-200'
                  }`}
                >
                  {acc.avatar ? (
                    <img
                      src={acc.avatar}
                      alt={acc.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <UserRound className="w-5 h-5 text-[#25D366]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm truncate">{acc.name}</span>
                    {active ? (
                      <span className="px-1.5 py-0.5 rounded-md bg-[#25D366]/20 text-[#128c4a] dark:text-[#25D366] text-[8px] font-black uppercase tracking-wider shrink-0">
                        Activa
                      </span>
                    ) : (
                      <span className={`px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider shrink-0 ${subChip}`}>
                        Ya abierta
                      </span>
                    )}
                  </div>
                  <div className={`text-[11px] truncate mt-0.5 ${textSub}`}>
                    {acc.phoneNumber || acc.externalId || 'WhatsApp Business'}
                    {acc.companyName ? ` · ${acc.companyName}` : ''}
                  </div>
                </div>
                {switchingId === acc.id ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-[#25D366] shrink-0" />
                ) : (
                  <ChevronRight className={`w-4 h-4 shrink-0 ${textSub}`} />
                )}
              </button>
            );
          })}

          {suggested.length > 0 && (
            <>
              <div className={`px-2 pt-3 pb-1 text-[9px] font-black uppercase tracking-[0.18em] ${textSub}`}>
                Abiertas anteriormente en este navegador
              </div>
              {suggested.map((acc) => (
                <div
                  key={acc.id}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border ${isDark ? 'border-white/5 bg-white/[0.02]' : 'border-gray-100 bg-gray-50'}`}
                >
                  <div className={`w-10 h-10 rounded-full overflow-hidden shrink-0 border flex items-center justify-center ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200'}`}>
                    {acc.avatar ? (
                      <img src={acc.avatar} alt={acc.name} className="w-full h-full object-cover" />
                    ) : (
                      <UserRound className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm truncate opacity-85">{acc.name}</div>
                    <div className={`text-[11px] truncate ${textSub}`}>
                      {acc.phoneNumber || 'Cuenta anterior'} · Vuelve a iniciar sesión
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onMetaLogin();
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold shrink-0 ${btnSecondary}`}
                  >
                    Entrar
                  </button>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Acciones tipo Meta */}
        <div className={`px-4 py-3 border-t space-y-2 ${divider}`}>
          {primaryTarget ? (
            <button
              type="button"
              disabled={switchingId !== null}
              onClick={() => void handleSelect(primaryTarget)}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#25D366] hover:bg-[#20bd5c] text-black font-extrabold text-sm transition-all active:scale-[0.99] disabled:opacity-60"
            >
              {switchingId === primaryTarget.id ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              Entrar en {highlightCanSwitch ? 'esta cuenta' : 'mi cuenta'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onMetaLogin();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#25D366] hover:bg-[#20bd5c] text-black font-extrabold text-sm transition-all active:scale-[0.99]"
            >
              <CheckCircle2 className="w-4 h-4" />
              Iniciar sesión con Meta
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              onMetaLogin();
            }}
            className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl border font-bold text-xs transition-colors ${btnSecondary}`}
          >
            <Plus className="w-4 h-4" />
            Entrar ahora / añadir más
          </button>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className={`text-[10px] leading-snug flex items-center gap-1.5 ${textSub}`}>
              <ShieldCheck className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
              1 cuenta incluida · extra por consumo (Meta)
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenEcosystem();
              }}
              className={`inline-flex items-center gap-1 text-[10px] font-bold hover:underline shrink-0 ${
                isDark ? 'text-[#e7c90a]' : 'text-amber-600'
              }`}
            >
              <Activity className="w-3 h-3" /> Estatus
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
