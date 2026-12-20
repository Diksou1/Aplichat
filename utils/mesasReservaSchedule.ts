import type { PublicMesa } from '../hooks/usePublicMesasLive';

export interface PublicReserva {
  id: string;
  companyId?: string;
  tiendaId?: string | null;
  mesaIds?: Array<number | string>;
  date?: string;
  time?: string;
  duration?: number | string;
  status?: string;
  client?: string;
  title?: string;
}

export function parseClockToMinutes(value?: string | null): number | null {
  if (!value) return null;
  const m = String(value).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function reservaApplies(reserva: PublicReserva, tiendaId?: string | null) {
  if (reserva.status && ['cancelled', 'canceled', 'done'].includes(String(reserva.status))) return false;
  if (tiendaId && reserva.tiendaId && String(reserva.tiendaId) !== String(tiendaId)) return false;
  return true;
}

export function applyReservasToMesas(
  mesas: PublicMesa[],
  reservas: PublicReserva[],
  now: Date,
  opts: { tiendaId?: string | null; closeMinutes?: number | null; restaurantClosed?: boolean }
): PublicMesa[] {
  const today = now.toISOString().slice(0, 10);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  return mesas.map((mesa) => {
    const hit = reservas.find((r) => {
      if (!reservaApplies(r, opts.tiendaId)) return false;
      if (r.date && r.date !== today) return false;
      const start = parseClockToMinutes(r.time) ?? 0;
      const duration = Number(r.duration || 60);
      const ids = (r.mesaIds || []).map(String);
      return ids.includes(String(mesa.id)) && nowMin >= start && nowMin < start + duration;
    });
    if (hit && (mesa.estado || 'libre') === 'libre') {
      return { ...mesa, estado: 'reservada', reservaId: hit.id };
    }
    return mesa;
  });
}

export function needsFirestoreReservaFix(raw: PublicMesa[], display: PublicMesa[]): boolean {
  return raw.some((mesa, idx) => (mesa.estado || 'libre') !== (display[idx]?.estado || 'libre'));
}
