import React, { useMemo, useState } from 'react';
import {
  X,
  Link2,
  Globe,
  ShoppingBag,
  Check,
  Plus,
  Gift,
  Sparkles,
  LayoutTemplate,
} from 'lucide-react';

export type PopupMode = 'popups' | 'push';

export interface PopupDraft {
  destinationUrl: string;
  templateId: string;
  templateName: string;
  mode: PopupMode;
}

interface PopupCreatorProps {
  onClose: () => void;
  /** URL sugerida del catálogo público (apli-menu). */
  catalogUrl?: string;
  companyName?: string;
  onContinue?: (draft: PopupDraft) => void;
}

type TemplateCategory =
  | 'Popular'
  | 'Flotante'
  | 'Horizontal'
  | 'Video'
  | 'Lanzador'
  | 'Gamificado'
  | 'Cookies'
  | 'Llamada a la acción'
  | 'Chat'
  | 'Boletín'
  | 'Teléfono'
  | 'Festivo';

interface PopupTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  headline: string;
  cta: string;
  accent: string;
  icon: 'gift' | 'spark' | 'blank';
}

const CATEGORIES: TemplateCategory[] = [
  'Popular',
  'Flotante',
  'Horizontal',
  'Video',
  'Lanzador',
  'Gamificado',
  'Cookies',
  'Llamada a la acción',
  'Chat',
  'Boletín',
  'Teléfono',
  'Festivo',
];

const TEMPLATES: PopupTemplate[] = [
  {
    id: 'blank',
    name: 'Nuevo pop-up',
    category: 'Popular',
    headline: 'Crear desde cero',
    cta: '',
    accent: '#111827',
    icon: 'blank',
  },
  {
    id: 'members-gift',
    name: 'Members-only gifts',
    category: 'Popular',
    headline: 'Únete y recibe un regalo',
    cta: 'Join our club',
    accent: '#ec4899',
    icon: 'gift',
  },
  {
    id: 'unlock-discount',
    name: 'Unlock your discount!',
    category: 'Popular',
    headline: 'Deja tu correo y libera el cupón',
    cta: 'Get discount',
    accent: '#f97316',
    icon: 'spark',
  },
  {
    id: 'float-offer',
    name: 'Oferta flotante',
    category: 'Flotante',
    headline: 'Oferta especial solo hoy',
    cta: 'Ver oferta',
    accent: '#2563eb',
    icon: 'spark',
  },
  {
    id: 'newsletter',
    name: 'Suscripción boletín',
    category: 'Boletín',
    headline: 'Recibe novedades y promociones',
    cta: 'Suscribirme',
    accent: '#7c3aed',
    icon: 'gift',
  },
  {
    id: 'cta-buy',
    name: 'CTA comprar',
    category: 'Llamada a la acción',
    headline: '¿Listo para pedir?',
    cta: 'Ir al catálogo',
    accent: '#16a34a',
    icon: 'spark',
  },
];

function normalizeUrl(raw: string): string {
  const t = raw.trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t}`;
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const u = new URL(normalizeUrl(raw));
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export const PopupCreator: React.FC<PopupCreatorProps> = ({
  onClose,
  catalogUrl,
  companyName,
  onContinue,
}) => {
  const [step, setStep] = useState<'destination' | 'templates'>('destination');
  const [mode, setMode] = useState<PopupMode>('popups');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [category, setCategory] = useState<TemplateCategory>('Popular');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

  const filteredTemplates = useMemo(
    () => TEMPLATES.filter((t) => t.category === category),
    [category]
  );

  const goToTemplates = () => {
    if (!isValidHttpUrl(destinationUrl)) {
      setUrlError('Ingresa una URL válida (ej. https://apli-catalogo.web.app/catalogo/...)');
      return;
    }
    setUrlError(null);
    setDestinationUrl(normalizeUrl(destinationUrl));
    setStep('templates');
  };

  const selectCatalog = () => {
    if (!catalogUrl) {
      setUrlError('No hay catálogo público vinculado. Pega la URL manualmente.');
      return;
    }
    setDestinationUrl(catalogUrl);
    setUrlError(null);
  };

  const handlePickTemplate = (tpl: PopupTemplate) => {
    const draft: PopupDraft = {
      destinationUrl: normalizeUrl(destinationUrl),
      templateId: tpl.id,
      templateName: tpl.name,
      mode,
    };
    if (onContinue) {
      onContinue(draft);
      return;
    }
    alert(
      `Popup listo para: ${draft.destinationUrl}\nPlantilla: ${draft.templateName}\n\n(El editor visual se abrirá en el siguiente paso.)`
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[220] bg-black/50 flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white w-full max-w-5xl max-h-[92vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {step === 'destination' ? 'URL de destino del popup' : 'Selecciona una plantilla'}
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {step === 'destination'
                ? 'Obligatorio: indica en qué página se mostrará el popup (catálogo u otra).'
                : `Se aplicará en: ${destinationUrl}`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {step === 'templates' && (
              <div className="hidden sm:flex rounded-full border border-gray-200 p-1 bg-gray-50">
                <button
                  type="button"
                  onClick={() => setMode('popups')}
                  className={`px-4 py-1.5 text-sm font-semibold rounded-full transition-colors ${
                    mode === 'popups' ? 'bg-black text-white' : 'text-gray-600'
                  }`}
                >
                  Popups
                </button>
                <button
                  type="button"
                  onClick={() => setMode('push')}
                  className={`px-4 py-1.5 text-sm font-semibold rounded-full transition-colors ${
                    mode === 'push' ? 'bg-black text-white' : 'text-gray-600'
                  }`}
                >
                  Push
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full hover:bg-gray-100 text-gray-500"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {step === 'destination' ? (
          <div className="p-5 sm:p-8 overflow-y-auto space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={selectCatalog}
                className="text-left p-4 rounded-xl border-2 border-gray-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-all"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">Catálogo público</p>
                    <p className="text-xs text-gray-500">
                      {companyName ? `Menú de ${companyName}` : 'Página de catálogo Apli Menu'}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-gray-400 break-all">
                  {catalogUrl || 'Sin URL de catálogo configurada'}
                </p>
              </button>

              <div className="p-4 rounded-xl border-2 border-gray-200 bg-gray-50/60">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">Otra página</p>
                    <p className="text-xs text-gray-500">Landing, tienda o sitio propio</p>
                  </div>
                </div>
                <p className="text-xs text-gray-400">Pega la URL completa abajo</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-2">
                URL de destino <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="url"
                  value={destinationUrl}
                  onChange={(e) => {
                    setDestinationUrl(e.target.value);
                    setUrlError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') goToTemplates();
                  }}
                  placeholder="https://apli-catalogo.web.app/catalogo/tu-empresa"
                  className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-emerald-500/30 ${
                    urlError ? 'border-red-400' : 'border-gray-300'
                  }`}
                  autoFocus
                />
              </div>
              {urlError && <p className="mt-2 text-sm text-red-600">{urlError}</p>}
              <p className="mt-2 text-xs text-gray-500">
                Sin esta URL no puedes continuar. El popup solo se mostrará en esa página.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={goToTemplates}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50"
                disabled={!destinationUrl.trim()}
              >
                Continuar a plantillas
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 min-h-0">
            {/* Categories */}
            <aside className="w-44 sm:w-52 border-r border-gray-100 overflow-y-auto py-3 shrink-0">
              <button
                type="button"
                onClick={() => setStep('destination')}
                className="mx-3 mb-3 text-xs font-semibold text-emerald-700 hover:underline"
              >
                ← Cambiar URL
              </button>
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                    category === c
                      ? 'bg-red-50 text-red-600 font-bold border-r-2 border-red-500'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {c}
                </button>
              ))}
            </aside>

            {/* Templates grid */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="mb-4 flex items-center gap-2 text-xs text-gray-500 bg-emerald-50 text-emerald-800 px-3 py-2 rounded-lg">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  Destino: <strong className="font-semibold">{destinationUrl}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTemplates.length === 0 && (
                  <div className="col-span-full text-center text-gray-400 py-16">
                    <LayoutTemplate className="w-10 h-10 mx-auto mb-3 opacity-40" />
                    Próximamente más plantillas en esta categoría
                  </div>
                )}
                {filteredTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setSelectedTemplateId(tpl.id);
                      handlePickTemplate(tpl);
                    }}
                    className={`text-left rounded-2xl border-2 overflow-hidden transition-all hover:shadow-lg ${
                      selectedTemplateId === tpl.id
                        ? 'border-emerald-500 ring-2 ring-emerald-200'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="h-40 bg-gradient-to-b from-gray-50 to-white flex flex-col items-center justify-center p-4 gap-2">
                      {tpl.icon === 'blank' ? (
                        <>
                          <div className="w-12 h-12 rounded-full border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400">
                            <Plus className="w-6 h-6" />
                          </div>
                          <p className="text-sm font-medium text-gray-500">{tpl.headline}</p>
                        </>
                      ) : (
                        <>
                          <div
                            className="w-12 h-12 rounded-2xl flex items-center justify-center text-white"
                            style={{ backgroundColor: tpl.accent }}
                          >
                            {tpl.icon === 'gift' ? (
                              <Gift className="w-6 h-6" />
                            ) : (
                              <Sparkles className="w-6 h-6" />
                            )}
                          </div>
                          <p className="text-sm font-semibold text-gray-800 text-center leading-snug">
                            {tpl.headline}
                          </p>
                          {tpl.cta && (
                            <span
                              className="mt-1 px-3 py-1 rounded-full text-xs font-bold text-white"
                              style={{ backgroundColor: tpl.accent }}
                            >
                              {tpl.cta}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    <div className="px-3 py-2.5 border-t border-gray-100 bg-white">
                      <p className="text-sm font-semibold text-gray-900">{tpl.name}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PopupCreator;
