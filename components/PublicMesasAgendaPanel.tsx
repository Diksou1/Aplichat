import React from 'react';
import type { PublicMesa } from '../hooks/usePublicMesasLive';
import type { PublicReserva } from '../utils/mesasReservaSchedule';

interface PublicMesasAgendaPanelProps {
  reservas: PublicReserva[];
  mesas: PublicMesa[];
  tiendaId?: string | null;
}

const PublicMesasAgendaPanel: React.FC<PublicMesasAgendaPanelProps> = ({ reservas, mesas, tiendaId }) => {
  const visible = reservas.filter((r) => {
    if (tiendaId && r.tiendaId && String(r.tiendaId) !== String(tiendaId)) return false;
    return !r.status || !['cancelled', 'canceled'].includes(String(r.status));
  });

  return (
    <aside className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm">
      <h3 className="font-black text-slate-800 mb-3">Agenda</h3>
      {visible.length === 0 ? (
        <p className="text-sm text-slate-500">No hay reservas para mostrar.</p>
      ) : (
        <ul className="space-y-3">
          {visible.map((r) => {
            const numeros = (r.mesaIds || [])
              .map((id) => mesas.find((m) => String(m.id) === String(id))?.numero || id)
              .join(', ');
            return (
              <li key={r.id} className="border border-slate-100 rounded-2xl p-3">
                <p className="font-bold text-slate-800">{r.title || r.client || 'Reserva'}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {r.date || 'Hoy'} · {r.time || '--:--'} · Mesas {numeros || '-'}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
};

export default PublicMesasAgendaPanel;
