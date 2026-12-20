import React, { useEffect, useState } from 'react';
import { API_BASE_URL } from '../constants/api';
import { PopupCreator, type PopupDraft } from './PopupCreator';

interface PopupsPushProps {
  token: string;
  activeSlotId: string;
  companyId?: string;
}

interface EngagementItem {
  id?: string;
  title?: string;
  message?: string;
  body?: string;
  url?: string;
  destinationUrl?: string;
  ctaUrl?: string;
  ctaLabel?: string;
  templateId?: string;
  templateName?: string;
  active?: boolean;
  delayMs?: number;
  createdAt?: string;
}

const PopupsPush: React.FC<PopupsPushProps> = ({ token, activeSlotId, companyId }) => {
  const [popups, setPopups] = useState<EngagementItem[]>([]);
  const [pushes, setPushes] = useState<EngagementItem[]>([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    'x-slot-id': activeSlotId,
    ...(companyId ? { 'x-company-id': companyId } : {}),
  };

  const load = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/catalog/popups`, { headers });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'No se pudieron cargar los popups');
      setPopups(Array.isArray(data.data?.popups) ? data.data.popups : []);
      setPushes(Array.isArray(data.data?.pushes) ? data.data.pushes : []);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error de conexión');
    }
  };

  useEffect(() => {
    void load();
  }, [token, activeSlotId, companyId]);

  const save = async (nextPopups: EngagementItem[], nextPushes: EngagementItem[]) => {
    const res = await fetch(`${API_BASE_URL}/catalog/popups`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ popups: nextPopups, pushes: nextPushes }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'No se pudo guardar');
    setPopups(nextPopups);
    setPushes(nextPushes);
  };

  const handleContinue = async (draft: PopupDraft) => {
    const item: EngagementItem = {
      id: `${Date.now()}`,
      title: draft.templateName,
      message: draft.templateName,
      body: draft.templateName,
      url: draft.destinationUrl,
      destinationUrl: draft.destinationUrl,
      ctaUrl: draft.destinationUrl,
      ctaLabel: 'Ver más',
      templateId: draft.templateId,
      templateName: draft.templateName,
      active: true,
      delayMs: 1200,
      createdAt: new Date().toISOString(),
    };
    try {
      if (draft.mode === 'push') await save(popups, [...pushes, item]);
      else await save([...popups, item], pushes);
      setCreating(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 bg-neutral-50">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-black">Popups y Push</h2>
          <p className="text-sm text-neutral-500">Crea avisos para el catálogo público.</p>
        </div>
        <button onClick={() => setCreating(true)} className="px-4 py-2 rounded-xl bg-neutral-900 text-white font-bold">
          Nuevo
        </button>
      </div>
      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}
      <div className="grid md:grid-cols-2 gap-4">
        {[...popups.map((p) => ({ ...p, kind: 'Popup' })), ...pushes.map((p) => ({ ...p, kind: 'Push' }))].map((item) => (
          <div key={`${item.kind}-${item.id || item.title}`} className="bg-white rounded-2xl border p-4">
            <p className="text-[10px] font-black uppercase tracking-[3px] text-neutral-400">{item.kind}</p>
            <h3 className="font-black mt-1">{item.title || item.templateName || 'Sin título'}</h3>
            <p className="text-xs text-neutral-500 break-all mt-2">{item.destinationUrl}</p>
          </div>
        ))}
      </div>
      {creating && (
        <PopupCreator
          onClose={() => setCreating(false)}
          onContinue={handleContinue}
        />
      )}
    </div>
  );
};

export default PopupsPush;
