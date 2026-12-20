import type { PublicMesa } from '../hooks/usePublicMesasLive';
import { parseClockToMinutes, type PublicReserva } from './mesasReservaSchedule';

function sameMesa(reserva: PublicReserva, mesaId: number | string) {
  return (reserva.mesaIds || []).map(String).includes(String(mesaId));
}

function overlaps(reserva: PublicReserva, date: string, time: string, duration: string | number) {
  if (reserva.date && reserva.date !== date) return false;
  if (reserva.status && ['cancelled', 'canceled', 'done'].includes(String(reserva.status))) return false;
  const startA = parseClockToMinutes(time) ?? 0;
  const startB = parseClockToMinutes(reserva.time) ?? 0;
  const durA = Number(duration || 60);
  const durB = Number(reserva.duration || 60);
  return startA < startB + durB && startB < startA + durA;
}

export function getConflictingReserva(
  mesaId: number | string,
  date: string,
  time: string,
  duration: string | number,
  reservas: PublicReserva[],
  tiendaId?: string | null
): PublicReserva | null {
  return (
    reservas.find((r) => {
      if (tiendaId && r.tiendaId && String(r.tiendaId) !== String(tiendaId)) return false;
      return sameMesa(r, mesaId) && overlaps(r, date, time, duration);
    }) || null
  );
}

export function isMesaAvailableForSlot(
  mesa: PublicMesa,
  date: string,
  time: string,
  duration: string | number,
  reservas: PublicReserva[],
  tiendaId?: string | null
): boolean {
  if (mesa.mesaPrincipal) return false;
  if ((mesa.estado || 'libre') === 'ocupada') return false;
  return !getConflictingReserva(mesa.id, date, time, duration, reservas, tiendaId);
}

export function getAvailableMesasForSlot(
  mesas: PublicMesa[],
  date: string,
  time: string,
  duration: string | number,
  reservas: PublicReserva[],
  tiendaId?: string | null
): PublicMesa[] {
  return mesas.filter((m) => isMesaAvailableForSlot(m, date, time, duration, reservas, tiendaId));
}

export function getNextAvailableTimeForMesas(
  mesaIds: Array<number | string>,
  date: string,
  reservas: PublicReserva[],
  tiendaId?: string | null
): string {
  const now = new Date();
  let minutes = now.getHours() * 60 + now.getMinutes();
  minutes = Math.ceil(minutes / 15) * 15;
  for (let i = 0; i < 48; i += 1) {
    const hh = String(Math.floor(minutes / 60) % 24).padStart(2, '0');
    const mm = String(minutes % 60).padStart(2, '0');
    const time = `${hh}:${mm}`;
    const blocked = mesaIds.some((id) => getConflictingReserva(id, date, time, 60, reservas, tiendaId));
    if (!blocked) return time;
    minutes += 15;
  }
  return '12:00';
}

export function mesaTieneReservasPendientes(
  mesaId: number | string,
  reservas: PublicReserva[],
  tiendaId?: string | null
): boolean {
  return reservas.some((r) => {
    if (tiendaId && r.tiendaId && String(r.tiendaId) !== String(tiendaId)) return false;
    if (r.status && ['cancelled', 'canceled', 'done'].includes(String(r.status))) return false;
    return sameMesa(r, mesaId);
  });
}
