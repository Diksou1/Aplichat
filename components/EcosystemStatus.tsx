import React, { useCallback, useEffect, useState } from 'react';
import {
  X,
  Activity,
  Layers,
  PlusCircle,
  DollarSign,
  HardDrive,
  MessageSquare,
  Users,
  Cpu,
  Database,
  ShieldCheck,
  RefreshCw,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronUp,
  Zap,
} from 'lucide-react';
import { IntegrationChannelIcon } from './IntegrationChannelIcon';
import { API_BASE_URL } from '../constants/api';
import {
  ECOSYSTEM_CHANNEL_META,
  type EcosystemStatusResponse,
} from '../constants/ecosystemPricing';

type EcosystemStatusProps = {
  theme?: 'dark' | 'light';
  onClose: () => void;
  onUpgrade?: () => void;
};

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

const usd = (n: number) => `USD ${Number(n || 0).toFixed(2)}`;
const num = (n: number) => Number(n || 0).toLocaleString();

export const EcosystemStatus: React.FC<EcosystemStatusProps> = ({
  theme = 'dark',
  onClose,
  onUpgrade,
}) => {
  const [data, setData] = useState<EcosystemStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [expandedChannel, setExpandedChannel] = useState<string | null>('whatsapp');
  const isDark = theme === 'dark';

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/ecosystem/status`, { headers: getHeaders() });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
      setData(json as EcosystemStatusResponse);
    } catch (e: any) {
      setError(e?.message || 'No se pudo cargar el estatus de ecosistema.');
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

  const enablePayPerUse = async () => {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/ecosystem/pay-per-use/accept`, {
        method: 'POST',
        headers: { ...getHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ accepted: true }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
      setNotice(json?.message || 'Modo por consumo activado.');
      await load();
    } catch (e: any) {
      setError(e?.message || 'No se pudo activar el modo por consumo.');
    } finally {
      setBusy(false);
    }
  };

  const surface = isDark ? 'bg-[#101214] border-white/10' : 'bg-white border-gray-200 shadow-sm';
  const surfaceAlt = isDark ? 'bg-black/40 border-white/5' : 'bg-gray-50 border-gray-100';
  const textMain = isDark ? 'text-white' : 'text-gray-900';
  const textSub = isDark ? 'text-neutral-400' : 'text-gray-500';
  const textMuted = isDark ? 'text-neutral-500' : 'text-gray-400';
  const accent = '#e7c90a';
  const divider = isDark ? 'bg-white/10' : 'bg-gray-200';

  const storagePct = data
    ? Math.min(100, (data.company.storageUsedMb / Math.max(1, data.company.storageLimitMb)) * 100)
    : 0;
  const msgPct = data
    ? Math.min(100, (data.company.messagesSentMonth / Math.max(1, data.company.messageLimit)) * 100)
    : 0;

  return (
    <div
      className="fixed inset-0 z-[130] flex flex-col animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label="Estatus de Ecosistema"
    >
      <div className={`absolute inset-0 ${isDark ? 'bg-[#070809]' : 'bg-[#f5f6f8]'}`} />
      <div
        className={`relative z-10 flex-1 overflow-y-auto custom-scrollbar ${
          isDark ? 'bg-[#070809] text-white' : 'bg-[#f5f6f8] text-gray-900'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-6 sm:py-10 space-y-8">
          {/* HEADER */}
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-6">
            <div className="flex items-start gap-4">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-lg"
                style={{ backgroundColor: `${accent}20`, border: `1px solid ${accent}40` }}
              >
                <Activity className="w-6 h-6" style={{ color: accent }} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className={`text-2xl sm:text-3xl font-black uppercase tracking-tight ${textMain}`}>
                    Estatus de Ecosistema
                  </h1>
                  <span
                    className="px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-[0.18em]"
                    style={{ backgroundColor: `${accent}22`, color: accent }}
                  >
                    Sincronización Maestra Activa
                  </span>
                </div>
                <p className={`text-xs sm:text-sm mt-1 ${textSub}`}>
                  Planes, consumo real, slots activos y cuentas extra por consumo ·{' '}
                  <span className="font-semibold">{data?.company?.name || 'Tu empresa'}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void load()}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition-colors ${surface} ${textMain} hover:opacity-80`}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar estatus de ecosistema"
                className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${surface} ${textMain} hover:opacity-80`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </header>

          {loading && !data && (
            <div className={`rounded-3xl border p-10 text-center ${surface}`}>
              <RefreshCw className="w-7 h-7 animate-spin mx-auto mb-3" style={{ color: accent }} />
              <p className={`text-sm font-semibold ${textSub}`}>
                Cargando consumo real de tu ecosistema...
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300 flex items-center justify-between gap-4">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void load()}
                className="px-3 py-1.5 rounded-lg bg-red-500/20 font-bold text-xs shrink-0"
              >
                Reintentar
              </button>
            </div>
          )}

          {notice && (
            <div className="rounded-2xl border border-[#25D366]/30 bg-[#25D366]/10 p-4 text-sm text-[#25D366] font-semibold">
              {notice}
            </div>
          )}

          {data && (
            <>
              {/* KPI SUMMARY */}
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Slots activos',
                    value: `${data.billing.activeSlotsCount} / ${data.billing.maxSlots}`,
                    detail: `Cuentas conectadas: ${data.billing.totalConnectedAccounts}`,
                    icon: Layers,
                    color: accent,
                  },
                  {
                    label: 'Cuentas incluidas',
                    value: String(data.billing.totalIncludedAccounts),
                    detail: `${data.billing.includedAccountsPerChannel} incluida por red`,
                    icon: CheckCircle2,
                    color: '#25D366',
                  },
                  {
                    label: 'Cuentas extra por consumo',
                    value: String(data.billing.totalExtraAccounts),
                    detail: data.billing.payPerUseEnabled
                      ? 'Modo por consumo activado'
                      : 'Actívalo para añadir más cuentas',
                    icon: PlusCircle,
                    color: '#38bdf8',
                  },
                  {
                    label: 'Estimación mensual total',
                    value: usd(data.billing.estimatedTotalMonthlyUsd),
                    detail: `Meta ${usd(data.billing.estimatedMetaUsd)} · Neon ${usd(
                      data.billing.estimatedNeonTotalUsd
                    )}`,
                    icon: DollarSign,
                    color: '#a78bfa',
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={kpi.label} className={`rounded-2xl border p-5 ${surface}`}>
                      <div className="flex items-center justify-between mb-3">
                        <span
                          className={`text-[10px] font-black uppercase tracking-[0.16em] ${textMuted}`}
                        >
                          {kpi.label}
                        </span>
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center"
                          style={{
                            backgroundColor: `${kpi.color}18`,
                            border: `1px solid ${kpi.color}30`,
                          }}
                        >
                          <Icon className="w-4 h-4" style={{ color: kpi.color }} />
                        </div>
                      </div>
                      <div className={`text-2xl font-black tracking-tight ${textMain}`}>
                        {kpi.value}
                      </div>
                      <div className={`text-[11px] mt-1 ${textSub}`}>{kpi.detail}</div>
                    </div>
                  );
                })}
              </section>

              {/* CUENTAS EXTRA POR CONSUMO */}
              <section
                className={`rounded-2xl border p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 ${surface}`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: '#38bdf818', border: '1px solid #38bdf830' }}
                  >
                    <Zap className="w-5 h-5 text-sky-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className={`text-sm font-black uppercase tracking-[0.15em] ${textMain}`}>
                        Cuentas extra por consumo
                      </h2>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${
                          data.billing.payPerUseEnabled
                            ? 'bg-[#25D366]/15 text-[#25D366]'
                            : isDark
                            ? 'bg-white/5 text-neutral-400'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {data.billing.payPerUseEnabled ? 'Activo' : 'Pendiente'}
                      </span>
                    </div>
                    <p className={`text-xs mt-1.5 leading-relaxed max-w-3xl ${textSub}`}>
                      Cada red incluye <strong className={textMain}>1 cuenta</strong>. Para vincular
                      una segunda o más cuentas (en slots adicionales) debes habilitar el modo por
                      consumo: se factura el <strong className={textMain}>costo real de Meta</strong>{' '}
                      por número y mensajes, además del consumo de infraestructura en{' '}
                      <strong className={textMain}>Neon Launch</strong>. No hay cargo fijo oculto por
                      cuenta extra.
                      {data.billing.payPerUseAcceptedAt && (
                        <span className={`block mt-1 text-[10px] ${textMuted}`}>
                          Aceptado el {new Date(data.billing.payPerUseAcceptedAt).toLocaleString()}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="shrink-0">
                  {data.billing.payPerUseEnabled ? (
                    <span className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#25D366]/10 border border-[#25D366]/25 text-[#25D366] text-xs font-black uppercase tracking-wider">
                      <CheckCircle2 className="w-4 h-4" /> Modo por consumo habilitado
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void enablePayPerUse()}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all active:scale-[0.98] disabled:opacity-50"
                      style={{ backgroundColor: accent, color: '#111' }}
                    >
                      <Zap className="w-4 h-4" />
                      {busy ? 'Activando...' : 'Activar consumo para añadir cuentas'}
                    </button>
                  )}
                </div>
              </section>

              {/* PLANS & CONSUMPTION BY NETWORK */}
              <section className="space-y-4">
                <div className="flex items-center gap-3">
                  <h2 className={`text-sm font-black uppercase tracking-[0.2em] ${textSub}`}>
                    Planes y consumo por red
                  </h2>
                  <div className={`flex-1 h-px ${divider}`} />
                  <span className={`text-[10px] font-bold ${textMuted}`}>
                    {data.channels.filter((c) => c.connectedCount > 0).length} redes conectadas
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {data.channels.map((ch) => {
                    const meta = ECOSYSTEM_CHANNEL_META.find((m) => m.key === ch.channel);
                    const active = ch.connectedCount > 0;
                    const expanded = expandedChannel === ch.channel;
                    return (
                      <article
                        key={ch.channel}
                        className={`rounded-2xl border p-5 transition-all ${surface} ${
                          active ? 'ring-1 ring-[#25D366]/25' : 'opacity-95'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-11 h-11 rounded-xl border flex items-center justify-center p-1 shrink-0 ${
                              isDark ? 'bg-black/40 border-white/10' : 'bg-gray-50 border-gray-200'
                            }`}
                          >
                            <IntegrationChannelIcon
                              label={ch.label}
                              file={ch.iconFile || meta?.iconFile || `${ch.channel}.png`}
                              fallbackEmoji={ch.label.slice(0, 1)}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className={`font-black text-base tracking-tight ${textMain}`}>
                                {ch.label}
                              </h3>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider ${
                                  active
                                    ? 'bg-[#25D366]/15 text-[#25D366]'
                                    : isDark
                                    ? 'bg-white/5 text-neutral-500'
                                    : 'bg-gray-100 text-gray-500'
                                }`}
                              >
                                {active ? (
                                  <CheckCircle2 className="w-3 h-3" />
                                ) : (
                                  <Circle className="w-3 h-3" />
                                )}
                                {active ? 'Activo' : 'Sin cuenta'}
                              </span>
                            </div>
                            <p className={`text-[11px] mt-0.5 ${textSub}`}>{ch.pricingModel}</p>
                          </div>
                        </div>

                        <div className="mt-4 grid grid-cols-3 gap-2">
                          <div className={`rounded-xl border p-2.5 ${surfaceAlt}`}>
                            <div
                              className={`text-[9px] font-bold uppercase tracking-wider ${textMuted}`}
                            >
                              Cuentas
                            </div>
                            <div className={`text-sm font-black mt-0.5 ${textMain}`}>
                              {ch.connectedCount}
                            </div>
                          </div>
                          <div className={`rounded-xl border p-2.5 ${surfaceAlt}`}>
                            <div
                              className={`text-[9px] font-bold uppercase tracking-wider ${textMuted}`}
                            >
                              Incluidas
                            </div>
                            <div className={`text-sm font-black mt-0.5 ${textMain}`}>
                              {ch.includedCount}
                            </div>
                          </div>
                          <div className={`rounded-xl border p-2.5 ${surfaceAlt}`}>
                            <div
                              className={`text-[9px] font-bold uppercase tracking-wider ${textMuted}`}
                            >
                              Extra
                            </div>
                            <div
                              className={`text-sm font-black mt-0.5 ${
                                ch.extraCount > 0 ? 'text-sky-400' : textMain
                              }`}
                            >
                              {ch.extraCount}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between text-xs gap-2">
                          <span className={`flex items-center gap-1.5 ${textSub}`}>
                            <MessageSquare className="w-3.5 h-3.5" />
                            {num(ch.messagesSentMonth)} enviados / {num(ch.messagesReceivedMonth)}{' '}
                            recibidos
                          </span>
                          <span className={`font-black shrink-0 ${textMain}`}>
                            {usd(ch.estimatedMessagingCostUsd)}
                          </span>
                        </div>

                        {ch.freeServiceRemaining !== null && (
                          <p className={`mt-2 text-[10px] ${textMuted}`}>
                            Cuota Meta servicio gratis restante:{' '}
                            {num(ch.freeServiceRemaining)} msgs · facturables:{' '}
                            {num(ch.billableServiceMessages || 0)}
                          </p>
                        )}

                        {ch.accounts.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setExpandedChannel(expanded ? null : ch.channel)}
                            className={`mt-3 w-full flex items-center justify-between px-3 py-2 rounded-xl border text-[11px] font-bold transition-colors ${surfaceAlt} ${textSub}`}
                          >
                            <span>Detalle de cuentas ({ch.accounts.length})</span>
                            {expanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        )}

                        {expanded && ch.accounts.length > 0 && (
                          <div className="mt-2 space-y-2">
                            {ch.accounts.map((acc) => (
                              <div
                                key={`${acc.channel}-${acc.slotId}`}
                                className={`rounded-xl border p-3 text-[11px] ${surfaceAlt}`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className={`font-bold truncate ${textMain}`}>
                                    {acc.label}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[9px] font-black uppercase shrink-0 ${
                                      acc.isExtra
                                        ? 'bg-sky-400/15 text-sky-400'
                                        : 'bg-[#25D366]/15 text-[#25D366]'
                                    }`}
                                  >
                                    {acc.billingMode}
                                  </span>
                                </div>
                                <div className={`mt-1 flex flex-wrap gap-x-3 gap-y-0.5 ${textMuted}`}>
                                  <span>{acc.slotId}</span>
                                  {acc.externalId && <span>ID: {acc.externalId}</span>}
                                  <span>{num(acc.messagesSentMonth)} msgs/mes</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* PLAN DETAILS & REAL RATES */}
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className={`rounded-2xl border p-6 space-y-5 ${surface}`}>
                  <div className="flex items-center gap-2">
                    <Database className="w-5 h-5" style={{ color: accent }} />
                    <h2
                      className={`text-sm font-black uppercase tracking-[0.18em] ${textMain}`}
                    >
                      Estructura del plan y consumo
                    </h2>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className={`rounded-xl border p-4 ${surfaceAlt}`}>
                      <div
                        className={`text-[10px] font-bold uppercase tracking-wider ${textMuted}`}
                      >
                        Estructura Apli Chat
                      </div>
                      <div className={`text-lg font-black mt-1 ${textMain}`}>
                        {data.company.planType}
                      </div>
                    </div>
                    <div className={`rounded-xl border p-4 ${surfaceAlt}`}>
                      <div
                        className={`text-[10px] font-bold uppercase tracking-wider ${textMuted}`}
                      >
                        Motor Inteligente
                      </div>
                      <div className={`text-lg font-black mt-1 ${textMain}`}>
                        {data.company.iaPlan}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className={`flex items-center gap-2 font-bold ${textSub}`}>
                          <HardDrive className="w-4 h-4" /> Capacidad de Datos
                        </span>
                        <span className={`font-black ${textMain}`}>
                          {data.company.storageUsedMb.toFixed(1)} / {data.company.storageLimitMb} MB
                        </span>
                      </div>
                      <div
                        className={`h-2.5 rounded-full overflow-hidden ${
                          isDark ? 'bg-white/5' : 'bg-gray-100'
                        }`}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${storagePct}%`, backgroundColor: accent }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className={`flex items-center gap-2 font-bold ${textSub}`}>
                          <MessageSquare className="w-4 h-4" /> Mensajes del Mes (enviados)
                        </span>
                        <span className={`font-black ${textMain}`}>
                          {num(data.company.messagesSentMonth)} /{' '}
                          {num(data.company.messageLimit)}
                        </span>
                      </div>
                      <div
                        className={`h-2.5 rounded-full overflow-hidden ${
                          isDark ? 'bg-white/5' : 'bg-gray-100'
                        }`}
                      >
                        <div
                          className="h-full rounded-full bg-sky-400 transition-all duration-700"
                          style={{ width: `${msgPct}%` }}
                        />
                      </div>
                    </div>
                    <div
                      className={`flex items-center justify-between rounded-xl border p-3.5 ${surfaceAlt}`}
                    >
                      <span className={`flex items-center gap-2 font-bold text-xs ${textSub}`}>
                        <Users className="w-4 h-4" /> Colaboradores
                      </span>
                      <span className={`text-sm font-black ${textMain}`}>
                        {data.company.userCount}
                        {data.company.userLimit ? ` / ${data.company.userLimit}` : ' / Ilimitado'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className={`rounded-2xl border p-6 space-y-5 ${surface}`}>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5" style={{ color: accent }} />
                    <h2
                      className={`text-sm font-black uppercase tracking-[0.18em] ${textMain}`}
                    >
                      Tarifas reales de consumo
                    </h2>
                  </div>
                  <div className="space-y-3 text-xs">
                    <div className={`rounded-xl border p-4 space-y-2 ${surfaceAlt}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-black ${textMain}`}>
                          Meta WhatsApp Cloud API (Perú)
                        </span>
                        <span className="font-black text-[#25D366] shrink-0">
                          {usd(data.billing.estimatedMetaUsd)}/mes est.
                        </span>
                      </div>
                      <p className={`leading-relaxed ${textSub}`}>
                        {num(data.billing.rates.metaWhatsappPe.serviceFreePerNumberMonth)} mensajes
                        de servicio gratis por número/mes · excedente USD{' '}
                        {data.billing.rates.metaWhatsappPe.serviceAfterFree} · marketing USD{' '}
                        {data.billing.rates.metaWhatsappPe.marketing}. Entrantes gratis.
                      </p>
                    </div>
                    <div className={`rounded-xl border p-4 space-y-2 ${surfaceAlt}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-black ${textMain}`}>
                          Neon PostgreSQL · Plan {String(data.billing.rates.neonLaunch.planName)}
                        </span>
                        <span className="font-black text-sky-400 shrink-0">
                          {usd(data.billing.estimatedNeonTotalUsd)}/mes est.
                        </span>
                      </div>
                      <p className={`leading-relaxed ${textSub}`}>
                        USD {data.billing.rates.neonLaunch.storagePerGbMonth} / GB-mes · USD{' '}
                        {data.billing.rates.neonLaunch.computePerCuHour} / CU-hora · hasta{' '}
                        {data.billing.rates.neonLaunch.maxAutoscaleCu} CU autoscale · scale-to-zero{' '}
                        {data.billing.rates.neonLaunch.scaleToZeroMinutes} min.
                      </p>
                      <p className={`text-[10px] ${textMuted}`}>
                        Almacenamiento: {data.billing.neonStorageGb.toFixed(4)} GB · CU-horas
                        estimadas: {data.billing.neonEstimatedComputeHours}
                      </p>
                    </div>
                    <div
                      className={`rounded-xl border p-4 flex items-center justify-between ${surfaceAlt}`}
                    >
                      <span className={`font-black ${textMain}`}>SMS Twilio (referencia)</span>
                      <span className={`font-black ${textMain}`}>
                        USD {data.billing.rates.smsTwilioPerMsg} / mensaje ·{' '}
                        {usd(data.billing.estimatedSmsUsd)} est.
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* ACTIVE SLOTS */}
              <section className="space-y-4">
                <div className="flex items-center gap-3">
                  <h2 className={`text-sm font-black uppercase tracking-[0.2em] ${textSub}`}>
                    Slots activos
                  </h2>
                  <div className={`flex-1 h-px ${divider}`} />
                  <span className={`text-[10px] font-bold ${textMuted}`}>
                    {data.billing.activeSlotsCount} de {data.billing.maxSlots} en uso
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {data.slots.map((slot) => (
                    <div key={slot.slotId} className={`rounded-xl border p-3.5 ${surface}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[11px] font-black ${textMain}`}>
                          {slot.slotId.replace('-', ' ').replace(/^s/, 'S')}
                        </span>
                        {slot.hasExtraAccounts && (
                          <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase bg-sky-400/15 text-sky-400">
                            Extra
                          </span>
                        )}
                      </div>
                      <div className={`text-[10px] mt-1 ${textMuted}`}>
                        {slot.connectedChannels.length} cuenta
                        {slot.connectedChannels.length === 1 ? '' : 's'} ·{' '}
                        {num(slot.messagesSentMonth)} msgs
                      </div>
                      <div className="flex items-center gap-1.5 mt-2.5 flex-wrap min-h-[24px]">
                        {slot.connectedChannels.length === 0 ? (
                          <span className={`text-[10px] italic ${textMuted}`}>Sin conexiones</span>
                        ) : (
                          slot.connectedChannels.map((key) => {
                            const ch = data.channels.find((c) => c.channel === key);
                            const meta = ECOSYSTEM_CHANNEL_META.find((m) => m.key === key);
                            return (
                              <div
                                key={key}
                                title={ch?.label || key}
                                className={`w-6 h-6 rounded-lg border p-0.5 ${
                                  isDark
                                    ? 'bg-black/40 border-white/10'
                                    : 'bg-gray-50 border-gray-200'
                                }`}
                              >
                                <IntegrationChannelIcon
                                  label={ch?.label || key}
                                  file={ch?.iconFile || meta?.iconFile || `${key}.png`}
                                  fallbackEmoji={(ch?.label || key).slice(0, 1)}
                                />
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* FOOTER */}
              <footer
                className={`flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t ${
                  isDark ? 'border-white/10' : 'border-gray-200'
                }`}
              >
                <p className={`text-[10px] max-w-3xl leading-relaxed ${textMuted}`}>
                  Datos sincronizados: {new Date(data.updatedAt).toLocaleString()} · Los importes son
                  estimaciones basadas en tarifas reales de referencia; la facturación final la emiten
                  Meta / Neon según el consumo efectivo de tu empresa.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  {onUpgrade && (
                    <button
                      type="button"
                      onClick={onUpgrade}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all active:scale-[0.98]"
                      style={{ backgroundColor: accent, color: '#111' }}
                    >
                      <Cpu className="w-4 h-4" />
                      Mejorar plan
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className={`px-5 py-3 rounded-xl border text-xs font-bold ${surface} ${textMain}`}
                  >
                    Cerrar
                  </button>
                </div>
              </footer>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
