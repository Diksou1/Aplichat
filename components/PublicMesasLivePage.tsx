import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  Loader2,
  MessageCircle,
  Phone,
  Radio,
  RefreshCw,
  User,
  X,
} from 'lucide-react';
import { API_BASE_URL } from '../constants/api';
import { parsePublicMesasCompanyId } from '../constants/mesasPublic';
import { usePublicMesasLive, type PublicMesa } from '../hooks/usePublicMesasLive';
import PublicMesasAgendaPanel from './PublicMesasAgendaPanel';
import {
  abrirMesa,
  persistMesas,
  unirMesas,
} from '../utils/publicMesasActions';
import {
  buildOrderChannelUrl,
  buildReservaMessage,
  type PublicOrderChannel,
} from '../utils/mesasReservationOrder';
import {
  getAvailableMesasForSlot,
  getConflictingReserva,
  getNextAvailableTimeForMesas,
  isMesaAvailableForSlot,
  mesaTieneReservasPendientes,
} from '../utils/mesasAvailability';

const ZONA_LABEL: Record<string, string> = {
  piso1: 'Salón Principal',
  piso2: 'Piso 2',
  terraza: 'Terraza',
  vip: 'Zona VIP',
  bar: 'Bar',
};

function zonaLabel(z: string) {
  return ZONA_LABEL[z] || z.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function mesaEstadoKey(estado?: string) {
  const e = String(estado || 'libre').toLowerCase();
  if (e === 'ocupada') return 'ocupada';
  if (e === 'reservada') return 'reservada';
  return 'libre';
}

function mesaCardClass(estado?: string) {
  const key = mesaEstadoKey(estado);
  if (key === 'ocupada') return 'bg-[#6332E7] border-[#5328c4] text-white shadow-md';
  if (key === 'reservada') return 'bg-[#FFB84D] border-[#F0A830] text-gray-900 shadow-sm';
  return 'bg-white border-gray-200 text-gray-900 shadow-sm hover:border-gray-300';
}

function mesaStatusClass(estado?: string) {
  const key = mesaEstadoKey(estado);
  if (key === 'ocupada') return 'text-white/90';
  if (key === 'reservada') return 'text-gray-900 font-semibold';
  return 'text-gray-400 font-medium';
}

function estadoLabel(estado?: string) {
  const key = mesaEstadoKey(estado);
  if (key === 'ocupada') return 'En uso';
  if (key === 'reservada') return 'Reservado';
  return 'Disponible';
}

function mesaFooterText(mesa: PublicMesa) {
  const key = mesaEstadoKey(mesa.estado);
  if (key === 'ocupada') return mesa.tiempo || 'En uso';
  if (key === 'reservada') return mesa.tiempo ? `Hora ${mesa.tiempo}` : 'Reservado';
  return 'Disponible';
}

function mesaEsUnible(mesa: PublicMesa) {
  return (mesa.estado || 'libre') === 'libre';
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatReservaDate(dateStr: string) {
  const d = new Date(`${dateStr}T12:00:00`);
  return new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
}

function currentTimeHHMM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function defaultReservaForm(mesaIds: Array<number | string> = []) {
  return {
    title: '',
    client: '',
    phone: '',
    date: todayIso(),
    time: currentTimeHHMM(),
    duration: '60',
    notes: '',
    status: 'pending' as 'pending' | 'confirmed',
    mesaIds,
  };
}

type ModalKind = 'actions' | 'abrir' | 'unir' | 'reservar' | null;

export default function PublicMesasLivePage() {
  const companyId = parsePublicMesasCompanyId();
  const { brand, horarios, mesas, reservas, zonas, activeZona, setActiveZona, loading, error, lastUpdate, live, reload, firestoreCtx } =
    usePublicMesasLive(companyId);

  const [selected, setSelected] = useState<PublicMesa | null>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [mesasParaUnir, setMesasParaUnir] = useState<Array<number | string>>([]);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [reservaForm, setReservaForm] = useState(defaultReservaForm());
  const [orderChannels, setOrderChannels] = useState<PublicOrderChannel[]>([]);
  const [loadingChannels, setLoadingChannels] = useState(false);
  const [chatHint, setChatHint] = useState<string | null>(null);

  const slotId = useMemo(() => {
    if (typeof window === 'undefined') return 'slot-1';
    return new URLSearchParams(window.location.search).get('slot') || 'slot-1';
  }, []);

  const mesasZona = useMemo(
    () => mesas.filter((m) => (m.zona || 'piso1') === activeZona),
    [mesas, activeZona]
  );

  const stats = useMemo(() => {
    const all = mesas;
    return {
      total: all.length,
      libres: all.filter((m) => (m.estado || 'libre') === 'libre').length,
      ocupadas: all.filter((m) => m.estado === 'ocupada').length,
      reservadas: all.filter((m) => m.estado === 'reservada').length,
    };
  }, [mesas]);

  const mesasDisponiblesReserva = useMemo(
    () =>
      getAvailableMesasForSlot(
        mesas,
        reservaForm.date,
        reservaForm.time,
        reservaForm.duration,
        reservas,
        firestoreCtx?.tiendaId
      ),
    [mesas, reservaForm.date, reservaForm.time, reservaForm.duration, reservas, firestoreCtx?.tiendaId]
  );

  useEffect(() => {
    if (modal !== 'reservar' || !companyId) return;
    let cancelled = false;
    setLoadingChannels(true);
    fetch(`${API_BASE_URL}/public/catalog/${companyId}/order-channels?slot=${encodeURIComponent(slotId)}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setOrderChannels(data.success && Array.isArray(data.data?.channels) ? data.data.channels : []);
      })
      .catch(() => {
        if (!cancelled) setOrderChannels([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingChannels(false);
      });
    return () => {
      cancelled = true;
    };
  }, [modal, companyId, slotId]);

  useEffect(() => {
    if (modal !== 'reservar') return;
    setReservaForm((f) => {
      const valid = f.mesaIds.filter((id) => mesasDisponiblesReserva.some((m) => m.id === id));
      if (valid.length === f.mesaIds.length) return f;
      return { ...f, mesaIds: valid };
    });
  }, [modal, mesasDisponiblesReserva]);

  const closeAll = () => {
    setModal(null);
    setSelected(null);
    setMesasParaUnir([]);
    setActionError(null);
    setChatHint(null);
  };

  const openMesa = (mesa: PublicMesa) => {
    setSelected(mesa);
    setActionError(null);
    if (mesa.mesaPrincipal) {
      const principal = mesas.find((m) => m.id === mesa.mesaPrincipal);
      if (principal) {
        setSelected(principal);
      }
    }
    setModal('actions');
  };

  const runAction = async (fn: () => Promise<void>) => {
    if (!firestoreCtx) {
      setActionError('No hay conexión con el restaurante. Reintenta en unos segundos.');
      return;
    }
    setSaving(true);
    setActionError(null);
    try {
      await fn();
      closeAll();
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : 'No se pudo completar la acción');
    } finally {
      setSaving(false);
    }
  };

  const handleAbrir = () => {
    if (!selected || !firestoreCtx) return;
    runAction(async () => {
      const updated = abrirMesa(mesas, selected);
      await persistMesas(firestoreCtx, updated);
    });
  };

  const handleUnir = () => {
    if (!selected || !firestoreCtx || mesasParaUnir.length === 0) return;
    const idsValidos = mesasParaUnir.filter((id) => {
      const m = mesas.find((x) => x.id === id);
      return m && mesaEsUnible(m);
    });
    if (idsValidos.length === 0) {
      setActionError('Solo puedes unir mesas libres');
      return;
    }
    runAction(async () => {
      const updated = unirMesas(mesas, selected, idsValidos);
      await persistMesas(firestoreCtx, updated);
    });
  };

  const handleReservar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;
    if (!reservaForm.client.trim()) {
      setActionError('Indica el nombre del comensal');
      return;
    }
    if (!reservaForm.title.trim()) {
      setActionError('Indica el tipo de reserva o evento');
      return;
    }
    if (reservaForm.mesaIds.length === 0) {
      setActionError('Selecciona al menos una mesa disponible');
      return;
    }
    if (mesasDisponiblesReserva.length === 0) {
      setActionError('No hay mesas disponibles para esta fecha y hora');
      return;
    }

    const mesaNumeros = mesas
      .filter((m) => reservaForm.mesaIds.includes(m.id))
      .map((m) => m.numero)
      .join(', ');

    const message = buildReservaMessage(brand.name || 'Restaurante', {
      title: reservaForm.title,
      client: reservaForm.client,
      phone: reservaForm.phone,
      date: reservaForm.date,
      time: reservaForm.time,
      duration: reservaForm.duration,
      notes: reservaForm.notes,
      mesaNumeros,
    });

    const whatsapp = orderChannels.find((c) => c.id === 'whatsapp');
    if (!whatsapp) {
      setActionError('No hay WhatsApp configurado para confirmar reservas. Contacta al local.');
      return;
    }

    const url = buildOrderChannelUrl(whatsapp, message);
    if (!url) {
      setActionError('No se pudo abrir WhatsApp. Intenta de nuevo.');
      return;
    }

    setActionError(null);
    setChatHint('Se abrió WhatsApp. Envía el mensaje y responde CONFIRMAR para completar tu reserva.');
    window.open(url, '_blank', 'noopener,noreferrer');
    setModal(null);
    setSelected(null);
  };

  const openReservaModal = (mesaIds: Array<number | string> = selected ? [selected.id] : []) => {
    const date = todayIso();
    const duration = '60';
    const time = getNextAvailableTimeForMesas(mesaIds, date, reservas, firestoreCtx?.tiendaId);
    const form = { ...defaultReservaForm(mesaIds), date, time, duration };
    const validIds = mesaIds.filter((id) =>
      mesas.some((m) =>
        m.id === id &&
        isMesaAvailableForSlot(m, date, time, duration, reservas, firestoreCtx?.tiendaId)
      )
    );
    setReservaForm({ ...form, mesaIds: validIds.length ? validIds : mesaIds });
    setActionError(null);
    setModal('reservar');
  };

  const toggleMesaReserva = (mesa: PublicMesa) => {
    if (
      !isMesaAvailableForSlot(
        mesa,
        reservaForm.date,
        reservaForm.time,
        reservaForm.duration,
        reservas,
        firestoreCtx?.tiendaId
      )
    ) {
      return;
    }
    setReservaForm((f) => {
      const ids = f.mesaIds || [];
      return {
        ...f,
        mesaIds: ids.includes(mesa.id) ? ids.filter((id) => id !== mesa.id) : [...ids, mesa.id],
      };
    });
  };

  const toggleMesaUnir = (mesa: PublicMesa) => {
    if (!mesaEsUnible(mesa)) return;
    setMesasParaUnir((prev) =>
      prev.includes(mesa.id) ? prev.filter((x) => x !== mesa.id) : [...prev, mesa.id]
    );
  };

  const mesasUnibles = selected
    ? mesas.filter((m) => m.id !== selected.id && !m.mesaPrincipal)
    : [];

  const mesasLibresParaUnir = mesasUnibles.filter(mesaEsUnible);

  const canReservar = !!selected;
  const reservarDespues =
    !!selected &&
    (selected.estado === 'reservada' ||
      mesaTieneReservasPendientes(selected.id, reservas, firestoreCtx?.tiendaId));
  const canAbrir = selected && ['libre', 'reservada'].includes(String(selected.estado || 'libre'));
  const canUnir = selected && !selected.mesaPrincipal;

  if (!companyId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6 text-center text-gray-600">
        Enlace de mesas inválido.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 gap-3">
        <Loader2 className="w-10 h-10 text-red-600 animate-spin" />
        <p className="text-gray-600">Cargando mesas en vivo…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50">
      <header
        className="relative overflow-hidden text-white px-4 pt-6 pb-16 shadow-md"
        style={{
          backgroundImage: brand.backgroundUrl
            ? `linear-gradient(rgba(0,0,0,.55), rgba(0,0,0,.7)), url(${brand.backgroundUrl})`
            : 'linear-gradient(135deg, #b91c1c, #7f1d1d)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/20 to-black/45" />
        <div className="max-w-6xl mx-auto">
          <div className="relative z-10 flex items-center gap-3 mb-2">
            {brand.iconUrl ? (
              <img src={brand.iconUrl} alt="" className="w-12 h-12 rounded-full border-2 border-white/80 object-cover" />
            ) : (
              <LayoutDashboard className="w-10 h-10" />
            )}
            <div>
              <p className="text-xs uppercase tracking-wider text-white/80">Mesas en vivo</p>
              <h1 className="text-xl sm:text-2xl font-bold leading-tight">{brand.name || 'Restaurante'}</h1>
              {(horarios.open || horarios.close || horarios.todayLabel) && (
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/95">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 opacity-90" />
                    <span>
                      Apertura <strong className="font-semibold">{horarios.open || '—'}</strong>
                      {' · '}
                      Cierre <strong className="font-semibold">{horarios.close || '—'}</strong>
                    </span>
                  </span>
                  {horarios.isOpenNow === true && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-md ring-2 ring-white/40">
                      Abierto ahora
                    </span>
                  )}
                  {horarios.isOpenNow === false && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-lg shadow-red-900/50 ring-2 ring-red-300 animate-pulse">
                      Cerrado ahora
                    </span>
                  )}
                </div>
              )}
              {horarios.text ? (
                <p className="mt-1 text-xs text-white/75 whitespace-pre-line max-w-md">
                  Horarios: {horarios.text}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 -mt-10 pb-24 relative z-10">
        {error && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
            {error}
            <button type="button" onClick={reload} className="ml-2 underline font-medium">
              Reintentar
            </button>
          </div>
        )}

        {chatHint && (
          <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 text-sm flex items-start gap-2">
            <MessageCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{chatHint}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_340px] gap-4 items-start">
          <div>
        <section className="bg-white/95 backdrop-blur rounded-3xl shadow-lg border border-white/80 p-4 sm:p-5">
          <div className="grid grid-cols-4 gap-2 mb-4">
            {[
              { label: 'Total', value: stats.total, cls: 'text-gray-800' },
              { label: 'Libres', value: stats.libres, cls: 'text-gray-700' },
              { label: 'Ocup.', value: stats.ocupadas, cls: 'text-[#6332E7]' },
              { label: 'Res.', value: stats.reservadas, cls: 'text-[#D97706]' },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-xl shadow-sm border border-gray-100 p-2 text-center">
                <div className={`text-lg font-bold ${s.cls}`}>{s.value}</div>
                <div className="text-[10px] text-gray-500 uppercase">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 mb-3 no-scrollbar">
            {zonas.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setActiveZona(z)}
                className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition ${
                  activeZona === z ? 'bg-red-600 text-white' : 'bg-white border border-gray-200 text-gray-700'
                }`}
              >
                {zonaLabel(z)}
              </button>
            ))}
          </div>

          {mesasZona.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-8 text-center text-gray-500">
              No hay mesas configuradas en esta zona todavía.
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3">
              {mesasZona.map((mesa) => {
                const isSelected = selected?.id === mesa.id && selected?.zona === mesa.zona;
                const isLibre = mesaEstadoKey(mesa.estado) === 'libre';
                const estado = mesaEstadoKey(mesa.estado);
                return (
                  <button
                    key={`${mesa.zona}-${mesa.id}`}
                    type="button"
                    onClick={() => openMesa(mesa)}
                    style={{ borderRadius: 0 }}
                    className={`relative aspect-square !rounded-none border p-2 sm:p-3 flex flex-col justify-between text-center transition ${mesaCardClass(mesa.estado)} ${
                      isSelected ? 'ring-2 ring-[#6332E7] ring-offset-2' : ''
                    } ${isLibre ? 'hover:shadow-md' : 'hover:brightness-95'}`}
                  >
                    <div className="min-h-[14px] text-left px-0.5">
                      {estado === 'ocupada' && mesa.atendidoPor && (
                        <span className="text-[9px] sm:text-[10px] font-medium truncate block opacity-90">
                          {mesa.atendidoPor}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 flex items-center justify-center">
                      <span className="text-2xl sm:text-3xl font-bold leading-none">{mesa.numero}</span>
                    </div>

                    <div className={`text-[10px] sm:text-[11px] pb-0.5 ${mesaStatusClass(mesa.estado)}`}>
                      {mesaFooterText(mesa)}
                    </div>

                    {mesa.mesaPrincipal && (
                      <div className={`text-[8px] absolute top-1 right-1 opacity-70 ${estado === 'ocupada' ? 'text-white' : 'text-gray-500'}`}>
                        Unida
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <div className="flex items-center justify-center gap-2 mt-6 text-xs text-gray-400">
          {live ? (
            <Radio className="w-3 h-3 text-emerald-500 animate-pulse" />
          ) : (
            <RefreshCw className="w-3 h-3" />
          )}
          {live ? (
            <span>En vivo · {lastUpdate ? lastUpdate.toLocaleTimeString() : 'conectando…'}</span>
          ) : lastUpdate ? (
            <span>Actualizado {lastUpdate.toLocaleTimeString()}</span>
          ) : (
            <span>Actualizando…</span>
          )}
        </div>
          </div>

          <PublicMesasAgendaPanel
            reservas={reservas}
            mesas={mesas}
            tiendaId={firestoreCtx?.tiendaId}
          />
        </div>
      </main>

      {/* Menú de acciones (como ERP) */}
      {modal === 'actions' && selected && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm">
          <div
            className="absolute inset-0"
            onClick={closeAll}
            aria-hidden
          />
          <div className="relative bg-white w-full max-w-sm rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/80">
              <p className="font-bold text-lg text-slate-800">Mesa {selected.numero}</p>
              <p className="text-sm text-slate-500">
                {estadoLabel(selected.estado)} · {zonaLabel(selected.zona || 'piso1')}
              </p>
            </div>
            {actionError && (
              <p className="px-6 py-2 text-sm text-red-600 bg-red-50">{actionError}</p>
            )}
            <div className="flex flex-col py-1">
              {canReservar && (
                <button
                  type="button"
                  className="w-full text-left px-6 py-4 text-slate-800 font-medium hover:bg-slate-50 transition-colors"
                  onClick={() => openReservaModal(selected ? [selected.id] : [])}
                >
                  {reservarDespues ? 'Reservar después' : 'Reservar Mesa'}
                </button>
              )}
              {canUnir && (
                <button
                  type="button"
                  className="w-full text-left px-6 py-4 text-slate-800 font-medium hover:bg-slate-50 transition-colors border-t border-slate-100"
                  onClick={() => {
                    setMesasParaUnir([]);
                    setModal('unir');
                  }}
                >
                  Unir a otra Mesa
                </button>
              )}
              {canAbrir && (
                <button
                  type="button"
                  className="w-full text-left px-6 py-4 text-slate-800 font-medium hover:bg-slate-50 transition-colors border-t border-slate-100"
                  onClick={() => setModal('abrir')}
                >
                  Abrir Mesa
                </button>
              )}
              {!canReservar && !canAbrir && !canUnir && (
                <p className="px-6 py-4 text-sm text-slate-500">No hay acciones disponibles para esta mesa.</p>
              )}
              <button
                type="button"
                className="w-full px-6 py-3 text-center text-slate-400 text-sm border-t border-slate-100"
                onClick={closeAll}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmar abrir */}
      {modal === 'abrir' && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl">
            <div className="p-8 text-center">
              <h3 className="text-xl font-bold text-slate-800 mb-2">¿Abrir Mesa {selected.numero}?</h3>
              <p className="text-sm text-slate-500 mb-6">La mesa quedará ocupada y lista para tomar pedidos.</p>
              {actionError && <p className="text-sm text-red-600 mb-4">{actionError}</p>}
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setModal('actions')}
                  disabled={saving}
                  className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-50 rounded-2xl"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleAbrir}
                  disabled={saving}
                  className="flex-1 py-3 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 disabled:opacity-60"
                >
                  {saving ? 'Abriendo…' : 'Abrir'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Unir mesas */}
      {modal === 'unir' && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
              <h2 className="text-lg font-bold text-slate-800">Agrupar con Mesa {selected.numero}</h2>
              <button type="button" onClick={() => setModal('actions')} className="p-2 hover:bg-slate-200 rounded-xl">
                <X className="text-slate-400" size={22} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <p className="text-sm text-slate-500 mb-4">
                Selecciona las mesas que deseas agrupar a la Mesa {selected.numero}:
              </p>
              <div className="space-y-2 mb-4">
                {mesasUnibles.map((mesa) => {
                  const isChecked = mesasParaUnir.includes(mesa.id);
                  const puedeSeleccionar = mesaEsUnible(mesa);
                  return (
                    <button
                      key={`${mesa.zona}-${mesa.id}`}
                      type="button"
                      disabled={!puedeSeleccionar}
                      onClick={() => toggleMesaUnir(mesa)}
                      className={`w-full text-left px-4 py-3 rounded-xl border font-medium transition flex justify-between items-center ${
                        !puedeSeleccionar
                          ? 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed opacity-70'
                          : isChecked
                            ? 'border-red-500 bg-red-50 text-red-800'
                            : 'border-slate-200 hover:border-red-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 rounded border flex items-center justify-center ${
                            !puedeSeleccionar
                              ? 'border-slate-200 bg-slate-100'
                              : isChecked
                                ? 'bg-red-600 border-red-600 text-white'
                                : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isChecked && puedeSeleccionar && <CheckCircle2 size={14} />}
                        </div>
                        <span>
                          Mesa {mesa.numero}{' '}
                          <span className="text-xs font-normal">({estadoLabel(mesa.estado)})</span>
                        </span>
                      </div>
                      {!puedeSeleccionar && (
                        <span className="text-[10px] uppercase tracking-wide text-slate-400">No disponible</span>
                      )}
                    </button>
                  );
                })}
                {mesasUnibles.length === 0 && (
                  <p className="text-center text-slate-500 py-4 text-sm">No hay otras mesas para unir.</p>
                )}
                {mesasUnibles.length > 0 && mesasLibresParaUnir.length === 0 && (
                  <p className="text-center text-amber-700 bg-amber-50 rounded-xl py-3 px-4 text-sm">
                    Todas las demás mesas están ocupadas o reservadas. Solo se pueden unir mesas libres.
                  </p>
                )}
              </div>
              {actionError && <p className="text-sm text-red-600 mb-3">{actionError}</p>}
              <button
                type="button"
                onClick={handleUnir}
                disabled={mesasParaUnir.length === 0 || saving}
                className="w-full py-4 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 disabled:opacity-50"
              >
                {saving ? 'Uniendo…' : `Confirmar unión (${mesasParaUnir.length})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reservar — mismo diseño que ERP Calendario */}
      {modal === 'reservar' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-blue-600 p-6 flex justify-between items-center text-white shrink-0">
              <div>
                <h2 className="text-xl font-black">
                  {reservarDespues ? 'Reservar después' : 'Nueva Reserva de Mesa'}
                </h2>
                <p className="text-blue-100 text-xs font-bold uppercase tracking-widest mt-1">
                  {formatReservaDate(reservaForm.date)}
                </p>
                <input
                  type="date"
                  value={reservaForm.date}
                  min={todayIso()}
                  onChange={(e) => {
                    const newDate = e.target.value;
                    const baseIds =
                      reservaForm.mesaIds.length > 0
                        ? reservaForm.mesaIds
                        : selected
                          ? [selected.id]
                          : [];
                    const time = getNextAvailableTimeForMesas(
                      baseIds,
                      newDate,
                      reservas,
                      firestoreCtx?.tiendaId
                    );
                    const validIds = baseIds.filter((id) =>
                      mesas.some((m) =>
                        m.id === id &&
                        isMesaAvailableForSlot(
                          m,
                          newDate,
                          time,
                          reservaForm.duration,
                          reservas,
                          firestoreCtx?.tiendaId
                        )
                      )
                    );
                    setReservaForm((f) => ({
                      ...f,
                      date: newDate,
                      time,
                      mesaIds: validIds.length ? validIds : baseIds,
                    }));
                  }}
                  className="mt-2 text-xs bg-white/10 border border-white/20 rounded-lg px-2 py-1 text-white"
                />
              </div>
              <button type="button" onClick={() => setModal('actions')} className="p-2 hover:bg-white/20 rounded-full">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleReservar} className="flex flex-col overflow-hidden text-gray-900">
              <div className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                    Tipo de Reserva / Evento
                  </label>
                  <input
                    required
                    type="text"
                    value={reservaForm.title}
                    onChange={(e) => setReservaForm((f) => ({ ...f, title: e.target.value }))}
                    className="w-full px-5 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-bold text-gray-900"
                    placeholder="Ej: Almuerzo Familiar / Cena Romántica"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                        Comensal / Cliente
                      </label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                          required
                          type="text"
                          value={reservaForm.client}
                          onChange={(e) => setReservaForm((f) => ({ ...f, client: e.target.value }))}
                          className="w-full pl-12 pr-5 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-blue-500 text-gray-900 caret-gray-900 placeholder:text-gray-400"
                          placeholder="Nombre del comensal"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                        Teléfono de Contacto
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                          type="text"
                          value={reservaForm.phone}
                          onChange={(e) => setReservaForm((f) => ({ ...f, phone: e.target.value }))}
                          className="w-full pl-12 pr-5 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-blue-500 text-gray-900 caret-gray-900 placeholder:text-gray-400"
                          placeholder="WhatsApp o fijo"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                        Mesa / Salón
                      </label>
                      <p
                        className={`text-xs mb-2 font-medium ${
                          mesasDisponiblesReserva.length === 0 ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      >
                        {mesasDisponiblesReserva.length === 0
                          ? 'No hay mesas disponibles para esta fecha y hora.'
                          : `${mesasDisponiblesReserva.length} de ${mesas.length} mesas disponibles`}
                      </p>
                      <div className="flex flex-wrap gap-2 p-3 bg-gray-50 border border-gray-200 rounded-2xl min-h-[50px]">
                        {mesas.map((m) => {
                          const picked = (reservaForm.mesaIds || []).includes(m.id);
                          const available = isMesaAvailableForSlot(
                            m,
                            reservaForm.date,
                            reservaForm.time,
                            reservaForm.duration,
                            reservas,
                            firestoreCtx?.tiendaId
                          );
                          const conflict = getConflictingReserva(
                            m.id,
                            reservaForm.date,
                            reservaForm.time,
                            reservaForm.duration,
                            reservas,
                            firestoreCtx?.tiendaId
                          );
                          return (
                            <button
                              key={`${m.zona}-${m.id}`}
                              type="button"
                              disabled={!available}
                              title={
                                conflict
                                  ? `Reservada ${conflict.time?.slice(0, 5)} — ${conflict.title || conflict.client || ''}`
                                  : available
                                    ? 'Disponible'
                                    : 'No disponible'
                              }
                              onClick={() => toggleMesaReserva(m)}
                              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                                !available
                                  ? 'bg-gray-100 text-gray-400 border-gray-100 cursor-not-allowed line-through'
                                  : picked
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
                              }`}
                            >
                              Mesa {m.numero}
                            </button>
                          );
                        })}
                        {mesas.length === 0 && (
                          <span className="text-xs text-gray-400 py-1.5 w-full text-center">No hay mesas configuradas</span>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                          Hora
                        </label>
                        <div className="relative">
                          <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                          <input
                            required
                            type="time"
                            value={reservaForm.time}
                            onChange={(e) => {
                              const time = e.target.value;
                              setReservaForm((f) => {
                                const validIds = f.mesaIds.filter((id) =>
                                  mesas.some((m) =>
                                    m.id === id &&
                                    isMesaAvailableForSlot(
                                      m,
                                      f.date,
                                      time,
                                      f.duration,
                                      reservas,
                                      firestoreCtx?.tiendaId
                                    )
                                  )
                                );
                                return { ...f, time, mesaIds: validIds };
                              });
                            }}
                            className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-blue-500 text-sm text-gray-900 caret-gray-900"
                          />
                        </div>
                        {reservarDespues && (
                          <p className="text-[11px] text-blue-600 mt-1 font-medium">
                            Hora sugerida después de la reserva anterior
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                          Duración (minutos)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={reservaForm.duration}
                          onChange={(e) => {
                            const duration = e.target.value;
                            setReservaForm((f) => {
                              const validIds = f.mesaIds.filter((id) =>
                                mesas.some((m) =>
                                  m.id === id &&
                                  isMesaAvailableForSlot(
                                    m,
                                    f.date,
                                    f.time,
                                    duration,
                                    reservas,
                                    firestoreCtx?.tiendaId
                                  )
                                )
                              );
                              return { ...f, duration, mesaIds: validIds };
                            });
                          }}
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-blue-500 text-sm text-gray-900 caret-gray-900"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                      Notas Adicionales
                    </label>
                    <textarea
                      value={reservaForm.notes}
                      onChange={(e) => setReservaForm((f) => ({ ...f, notes: e.target.value }))}
                      className="w-full px-5 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:border-blue-500 min-h-[100px] resize-none text-sm text-gray-900 caret-gray-900 placeholder:text-gray-400"
                      placeholder="Preferencias, alergias, número de personas…"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4">
                      Confirmación
                    </label>
                    <p className="text-sm text-gray-600 bg-blue-50 border border-blue-100 rounded-2xl px-4 py-3 leading-relaxed">
                      Al continuar se abrirá <span className="font-bold text-blue-700">WhatsApp</span>.
                      Envía el mensaje y el bot te pedirá responder <span className="font-bold">CONFIRMAR</span> para
                      registrar la reserva al 100%.
                    </p>
                  </div>
                </div>

                {actionError && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-2">{actionError}</p>}
                {loadingChannels && (
                  <p className="text-xs text-gray-500">Conectando con WhatsApp del local…</p>
                )}
              </div>

              <div className="flex items-center gap-4 p-6 border-t border-gray-100 bg-gray-50/50 shrink-0">
                <div className="flex-1" />
                <button
                  type="button"
                  onClick={() => setModal(selected ? 'actions' : null)}
                  className="px-8 py-3.5 text-sm font-bold text-gray-500 hover:bg-gray-50 rounded-2xl border border-gray-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={
                    loadingChannels ||
                    orderChannels.length === 0 ||
                    mesasDisponiblesReserva.length === 0 ||
                    reservaForm.mesaIds.length === 0
                  }
                  className="px-10 py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-black rounded-2xl shadow-xl shadow-blue-500/30 disabled:opacity-60 flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  {loadingChannels ? 'Conectando…' : 'Confirmar en WhatsApp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
