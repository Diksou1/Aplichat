import { useCallback, useEffect, useRef, useState } from 'react';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { API_BASE_URL } from '../constants/api';
import { publicDb } from '../config/firebasePublic';
import { applyReservasToMesas, needsFirestoreReservaFix, parseClockToMinutes, type PublicReserva } from '../utils/mesasReservaSchedule';
import { persistMesas } from '../utils/publicMesasActions';

export interface PublicMesa {
  id: number | string;
  numero: string;
  capacidad?: number;
  estado?: string;
  zona?: string;
  comensales?: number;
  tiempo?: string;
  mesaPrincipal?: number | string | null;
  reservaId?: string | null;
  pedidos?: number;
  total?: number;
  items?: unknown[];
  atendidoPor?: string | null;
}

export interface PublicMesasBrand {
  name: string;
  iconUrl?: string;
  backgroundUrl?: string;
}

export interface PublicMesasHorarios {
  text?: string;
  open?: string;
  close?: string;
  todayLabel?: string;
  isOpenNow?: boolean | null;
}

interface MesasApiPayload {
  brand?: PublicMesasBrand;
  mesas?: PublicMesa[];
  zonas?: string[];
  erpCompanyId?: string;
  tiendaId?: string | null;
  horarios?: PublicMesasHorarios;
}

function deriveZonas(mesas: PublicMesa[], fromApi?: string[]) {
  if (fromApi?.length) return fromApi;
  const z = [...new Set(mesas.map((m) => m.zona || 'piso1'))];
  return z.length ? z : ['piso1'];
}

export function usePublicMesasLive(companyId: string | null) {
  const [brand, setBrand] = useState<PublicMesasBrand>({ name: '' });
  const [horarios, setHorarios] = useState<PublicMesasHorarios>({});
  const [mesasRaw, setMesasRaw] = useState<PublicMesa[]>([]);
  const [mesas, setMesas] = useState<PublicMesa[]>([]);
  const [reservas, setReservas] = useState<PublicReserva[]>([]);
  const [zonas, setZonas] = useState<string[]>(['piso1']);
  const [activeZona, setActiveZona] = useState('piso1');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [live, setLive] = useState(false);
  const [scheduleTick, setScheduleTick] = useState(0);
  const [firestoreCtx, setFirestoreCtx] = useState<{ erpCompanyId: string; tiendaId: string | null } | null>(
    null
  );
  const fixingRef = useRef(false);

  const applyPayload = useCallback((data: MesasApiPayload) => {
    const list = Array.isArray(data.mesas) ? data.mesas : [];
    setBrand(data.brand || { name: '' });
    setHorarios(data.horarios || {});
    setMesasRaw(list);
    const z = deriveZonas(list, data.zonas);
    setZonas(z);
    setActiveZona((prev) => (z.includes(prev) ? prev : z[0]));
    setLastUpdate(new Date());
    if (data.erpCompanyId) {
      setFirestoreCtx({ erpCompanyId: data.erpCompanyId, tiendaId: data.tiendaId ?? null });
    }
  }, []);

  const load = useCallback(async () => {
    if (!companyId) return;
    try {
      const res = await fetch(`${API_BASE_URL}/public/mesas/${companyId}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'No se pudieron cargar las mesas');
      }
      applyPayload(json.data || {});
      setError(null);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error de conexión';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [companyId, applyPayload]);

  useEffect(() => {
    setLoading(true);
    setFirestoreCtx(null);
    setLive(false);
    setMesasRaw([]);
    setReservas([]);
    load();
  }, [load]);

  useEffect(() => {
    if (!firestoreCtx?.erpCompanyId) return;

    const docId = firestoreCtx.tiendaId ? `location_${firestoreCtx.tiendaId}` : 'default';
    const docRef = doc(publicDb, 'companies', firestoreCtx.erpCompanyId, 'estado_mesas', docId);

    const unsubscribe = onSnapshot(
      docRef,
      (snap) => {
        const raw = snap.data()?.mesas;
        if (!Array.isArray(raw)) return;
        setMesasRaw(raw as PublicMesa[]);
        setLastUpdate(new Date());
        setLive(true);
        setError(null);
      },
      (err) => {
        console.error('Firestore mesas en vivo:', err);
        setLive(false);
      }
    );

    return () => unsubscribe();
  }, [firestoreCtx]);

  useEffect(() => {
    if (!firestoreCtx?.erpCompanyId) return;

    const q = query(
      collection(publicDb, 'reservas'),
      where('companyId', '==', firestoreCtx.erpCompanyId)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: PublicReserva[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<PublicReserva, 'id'>) }));
        setReservas(list);
      },
      (err) => console.error('Firestore reservas en vivo:', err)
    );

    return () => unsubscribe();
  }, [firestoreCtx]);

  useEffect(() => {
    const id = window.setInterval(() => setScheduleTick((t) => t + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!mesasRaw.length) {
      setMesas([]);
      return;
    }

    const now = new Date();
    const closeMinutes = parseClockToMinutes(horarios.close);
    const restaurantClosed =
      horarios.isOpenNow === false ||
      (closeMinutes != null && now.getHours() * 60 + now.getMinutes() >= closeMinutes);

    const display = applyReservasToMesas(mesasRaw, reservas, now, {
      tiendaId: firestoreCtx?.tiendaId,
      closeMinutes,
      restaurantClosed,
    });
    setMesas(display);
    const z = deriveZonas(display);
    setZonas(z);
    setActiveZona((active) => (z.includes(active) ? active : z[0]));

    if (firestoreCtx && needsFirestoreReservaFix(mesasRaw, display) && !fixingRef.current) {
      fixingRef.current = true;
      persistMesas(firestoreCtx, display)
        .catch((err) => console.warn('No se pudo corregir estado de mesas en Firestore', err))
        .finally(() => {
          fixingRef.current = false;
        });
    }
  }, [mesasRaw, reservas, firestoreCtx, scheduleTick, horarios.close, horarios.isOpenNow]);

  return {
    brand,
    horarios,
    mesas,
    reservas,
    zonas,
    activeZona,
    setActiveZona,
    loading,
    error,
    lastUpdate,
    live,
    reload: load,
    firestoreCtx,
  };
}
