import React, { useEffect, useState } from 'react';
import { Building2, Loader2, Store } from 'lucide-react';
import { API_BASE_URL } from '../constants/api';

type CompanySetupProps = {
  onComplete: (data: { iconos_company_id: string; iconos_company_name: string }) => Promise<void>;
  companyName?: string;
  token: string;
};

/** UUID de empresa Iconos (IDST) */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** ID de documento Firestore (tienda), ej. KNpmFDFX3ILXKJ1sI8xD */
const FIRESTORE_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

const CompanySetup: React.FC<CompanySetupProps> = ({ onComplete, companyName, token }) => {
  const [form, setForm] = useState({ iconos_company_id: '', iconos_company_name: '' });
  const [mode, setMode] = useState<'company' | 'store'>('company');
  const [saving, setSaving] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/saas/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        const id = data?.company?.id;
        const name = data?.company?.name;
        if (!cancelled && id && name && mode === 'company') {
          // Solo prefill si el usuario aún no pegó un ID de Iconos
          setForm(prev =>
            prev.iconos_company_id
              ? prev
              : { iconos_company_id: '', iconos_company_name: '' }
          );
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, mode]);

  useEffect(() => {
    const id = form.iconos_company_id.trim();
    const valid =
      mode === 'company'
        ? UUID_RE.test(id) || FIRESTORE_ID_RE.test(id)
        : FIRESTORE_ID_RE.test(id) || UUID_RE.test(id);

    if (!id || !valid) {
      return;
    }

    const t = setTimeout(async () => {
      setLookingUp(true);
      setError(null);
      try {
        const path = mode === 'company' ? `/saas/company-info/${encodeURIComponent(id)}` : `/saas/store-info/${encodeURIComponent(id)}`;
        const res = await fetch(`${API_BASE_URL}${path}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          // Solo rellenar el nombre: no sobrescribir el ID mientras el usuario escribe
          setForm(prev => ({
            ...prev,
            iconos_company_name: data.name || prev.iconos_company_name,
          }));
        } else {
          const data = await res.json().catch(() => ({}));
          setError(
            data?.error ||
              (mode === 'company'
                ? 'No se encontró ninguna empresa con ese ID. Usa el UUID de “ID DE EMPRESA (APLI)”.'
                : 'No se encontró ninguna tienda con ese ID. Copia el “ID de tienda (CRM Bot)” con el botón Copiar.')
          );
        }
      } catch (e) {
        console.error('Error fetching Iconos name:', e);
        setError('Error de red al buscar el ID.');
      } finally {
        setLookingUp(false);
      }
    }, 500);
    return () => clearTimeout(t);
  }, [form.iconos_company_id, token, mode]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const id = form.iconos_company_id.trim();
    if (!id || !form.iconos_company_name.trim()) {
      setError(`El ID de ${mode === 'company' ? 'empresa' : 'tienda'} es obligatorio y debe ser válido.`);
      return;
    }
    setSaving(true);
    try {
      await onComplete({
        iconos_company_id: id,
        iconos_company_name: form.iconos_company_name.trim(),
      });
    } catch (err: any) {
      setError(err?.message || 'Error al guardar la configuración. Inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4 font-sans selection:bg-indigo-100">
      <div className="max-w-md w-full">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-3xl shadow-xl shadow-indigo-100/50 mb-6 border border-slate-100">
            <Building2 className="w-10 h-10 text-indigo-600" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3 tracking-tight">
            {mode === 'company' ? 'Configura tu Empresa' : 'Configura tu Tienda'}
          </h1>
          <p className="text-slate-500 text-lg leading-relaxed">
            Hola {companyName || 'Usuario'}, para activar tu ecosistema necesitamos vincular tu{' '}
            {mode === 'company' ? 'cuenta principal' : 'tienda específica'}.
          </p>
        </div>

        <div className="bg-white rounded-[2.5rem] p-10 shadow-2xl shadow-slate-200/60 border border-slate-100">
          <div className="flex bg-slate-100 p-1.5 rounded-2xl mb-8">
            <button
              type="button"
              onClick={() => {
                setMode('company');
                setError(null);
                setForm({ iconos_company_id: '', iconos_company_name: '' });
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                mode === 'company' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'
              }`}
            >
              Toda la Empresa
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('store');
                setError(null);
                setForm({ iconos_company_id: '', iconos_company_name: '' });
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                mode === 'store' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'
              }`}
            >
              Una Tienda Específica
            </button>
          </div>

          <form onSubmit={submit} className="space-y-5">
            <label className="block space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                {mode === 'company' ? <Building2 className="w-3.5 h-3.5" /> : <Store className="w-3.5 h-3.5" />}
                {mode === 'company' ? 'ID DE EMPRESA (APLI)' : 'ID de tienda (CRM Bot)'}
              </span>
              <input
                id="apli-setup-id"
                value={form.iconos_company_id}
                onChange={e => setForm(p => ({ ...p, iconos_company_id: e.target.value }))}
                onFocus={() => {
                  try {
                    (window as any).__apliArmKb?.();
                  } catch {
                    /* ignore */
                  }
                }}
                className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 font-mono"
                placeholder={
                  mode === 'company'
                    ? 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'
                    : 'Ej: KNpmFDFX3ILXKJ1sI8xD'
                }
                autoComplete="off"
                spellCheck={false}
                autoFocus
              />
              <p className="text-[11px] text-slate-400 leading-snug">
                {mode === 'company'
                  ? 'Copia el UUID de IDST → “ID DE EMPRESA (APLI)”.'
                  : 'Copia el ID corto de la tabla IDST → columna “ID de tienda (CRM Bot)”.'}
              </p>
            </label>

            <label className="block space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Nombre</span>
              <div className="relative">
                <input
                  value={form.iconos_company_name}
                  onChange={e => setForm(p => ({ ...p, iconos_company_name: e.target.value }))}
                  className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  placeholder="Se completa al pegar un ID válido"
                />
                {lookingUp && (
                  <Loader2 className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-indigo-500" />
                )}
              </div>
            </label>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</div>
            )}

            <button
              type="submit"
              disabled={saving || lookingUp || !form.iconos_company_id || !form.iconos_company_name}
              className="w-full h-12 rounded-2xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 active:scale-[0.98] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              Activar mi Ecosistema →
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CompanySetup;
