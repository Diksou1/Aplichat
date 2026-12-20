import { doc, setDoc } from 'firebase/firestore';
import { publicDb } from '../config/firebasePublic';
import type { PublicMesa } from '../hooks/usePublicMesasLive';

export function abrirMesa(mesas: PublicMesa[], selected: PublicMesa): PublicMesa[] {
  return mesas.map((m) =>
    m.id === selected.id
      ? { ...m, estado: 'ocupada', reservaId: null }
      : m
  );
}

export function unirMesas(
  mesas: PublicMesa[],
  selected: PublicMesa,
  ids: Array<number | string>
): PublicMesa[] {
  const join = new Set(ids.map(String));
  return mesas.map((m) =>
    join.has(String(m.id))
      ? { ...m, mesaPrincipal: selected.id, estado: selected.estado || 'ocupada' }
      : m
  );
}

export async function persistMesas(
  ctx: { erpCompanyId: string; tiendaId: string | null },
  mesas: PublicMesa[]
): Promise<void> {
  const docId = ctx.tiendaId ? `location_${ctx.tiendaId}` : 'default';
  await setDoc(
    doc(publicDb, 'companies', ctx.erpCompanyId, 'estado_mesas', docId),
    { mesas, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}
