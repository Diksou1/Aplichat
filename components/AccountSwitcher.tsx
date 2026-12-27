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
  onPrimaryLogin: () => void;
  onAddAccount: () => void;
  onOpenEcosystem: () => void;
  onSwitchAccount: (account: OpenAccount) => Promise<void> | void;
  highlightAccount?: OpenAccount | null;
  highlightMessage?: string | null;
};

const REMEMBERED_KEY = 'crm_open_accounts';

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

export function readRememberedAccounts(): OpenAccount[] {
  try {
    const arr = JSON.parse(localStorage.getItem(REMEMBERED_KEY) || '[]');
    return Array.isArray(arr) ? arr.slice(0, 10) : [];
  } catch {
    return [];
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
  } catch {
    // ignore
  }
}

export const AccountSwitcher: React.FC<AccountSwitcherProps> = ({
  onClose,
  onPrimaryLogin,
  onAddAccount,
  onOpenEcosystem,
  onSwitchAccount,
  highlightAccount,
  highlightMessage,
}) => {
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
      // Recordar las cuentas abiertas (sin tokens) para mostrarlas como en Meta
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
  const suggested = readRememberedAccounts().filter(
    (r) => !merged.some((a) => a.id === r.id) && (r.slotId || 'slot-1') !== (current?.slotId || 'slot-1')
  );

  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative z-10 w-full max-w-[420px] rounded-3xl border border-white/10 bg-[#111418] shadow-[0_0_80px_-15px_rgba(0,0,0,0.9)] overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
        aria-label="Cambiar de cuenta"
      >
        {/* Header estilo Meta */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h3 className="text-white font-black text-base tracking-tight">Cambiar de cuenta</h3>
            <p className="text-[11px] text-[#8696a0] mt-0.5">
              Cuentas abiertas · no se cierra ninguna sesión
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/70"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {(highlightMessage || highlightAccount) && (
          <div className="mx-4 mt-4 rounded-2xl border border-[#e7c90a]/30 bg-[#e7c90a]/10 p-3 text-xs text-[#f5df6e] leading-relaxed">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {highlightMessage || 'Esta cuenta ya está abierta'}
            </div>
          </div>
        )}

        {error && (
          <div className="mx-4 mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300 leading-relaxed">
            {error}
          </div>
        )}

        <div className="max-h-[46vh] overflow-y-auto custom-scrollbar px-3 py-3 space-y-1.5">
          {loading && accounts.length === 0 && (
            <div className="py-8 text-center text-xs text-[#8696a0] flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin" /> Cargando cuentas abiertas...
            </div>
          )}

          {!loading && merged.length === 0 && suggested.length === 0 && (
            <div className="py-8 text-center text-xs text-[#8696a0]">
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
                className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all disabled:opacity-60 ${
                  active
                    ? 'bg-[#25D366]/10 border-[#25D366]/30'
                    : 'bg-white/[0.03] border-white/5 hover:bg-white/[0.08]'
                }`}
              >
                <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 bg-[#00a884]/20 border border-white/10 flex items-center justify-center">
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
                    <span className="text-white font-bold text-sm truncate">{acc.name}</span>
                    {acc.isCurrent && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[#25D366]/20 text-[#25D366] text-[8px] font-black uppercase tracking-wider shrink-0">
                        Activa
                      </span>
                    )}
                    {!acc.isCurrent && (
                      <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-[#8696a0] text-[8px] font-black uppercase tracking-wider shrink-0">
                        Ya abierta
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#8696a0] truncate mt-0.5">
                    {acc.phoneNumber || acc.externalId || 'WhatsApp Business'}
                    {acc.companyName ? ` · ${acc.companyName}` : ''}
                  </div>
                </div>
                {switchingId === acc.id ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-[#25D366] shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-white/30 shrink-0" />
                )}
              </button>
            );
          })}

          {suggested.length > 0 && (
            <>
              <div className="px-2 pt-3 pb-1 text-[9px] font-black uppercase tracking-[0.18em] text-[#8696a0]">
                Abridas anteriormente en este navegador
              </div>
              {suggested.map((acc) => (
                <div
                  key={acc.id}
                  className="w-full flex items-center gap-3 p-2.5 rounded-2xl border border-white/5 bg-white/[0.02] opacity-75"
                >
                  <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 bg-white/5 border border-white/10 flex items-center justify-center">
                    {acc.avatar ? (
                      <img src={acc.avatar} alt={acc.name} className="w-full h-full object-cover" />
                    ) : (
                      <UserRound className="w-5 h-5 text-white/40" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-white/80 font-bold text-sm truncate">{acc.name}</div>
                    <div className="text-[11px] text-[#8696a0] truncate">
                      {acc.phoneNumber || 'Cuenta anterior'} · Vuelve a iniciar sesión
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onAddAccount}
                    className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] font-bold text-white shrink-0"
                  >
                    Entrar
                  </button>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Acciones tipo Meta */}
        <div className="px-4 py-3 border-t border-white/10 space-y-2 bg-black/20">
          <button
            type="button"
            onClick={() => {
              onClose();
              onPrimaryLogin();
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#25D366] hover:bg-[#20bd5c] text-black font-extrabold text-sm transition-all active:scale-[0.99]"
          >
            <CheckCircle2 className="w-4 h-4" />
            Click a mi cuenta
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onAddAccount();
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            Entrar ahora / añadir más
          </button>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[10px] text-[#8696a0] leading-snug flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
              1 cuenta incluida · extra por consumo (Meta)
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenEcosystem();
              }}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-[#e7c90a] hover:underline shrink-0"
            >
              <Activity className="w-3 h-3" /> Estatus
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
