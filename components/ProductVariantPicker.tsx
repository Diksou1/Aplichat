import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Minus, Plus, ShoppingCart, X } from 'lucide-react';
import { CatalogVariantOption, getCatalogVariants, getDefaultProductPrice } from '../utils/catalogVariants';

interface ProductVariantPickerProps {
  open: boolean;
  product: {
    id: string;
    name: string;
    description?: string;
    price: number | string;
    stock: number;
    category?: string;
    images?: any[];
    variations?: any[];
    sizes?: any[];
    colors?: any[];
    variantStock?: any[];
    variant_stock?: any[];
  } | null;
  accentColor: string;
  panelTitle?: string;
  onClose: () => void;
  onConfirm: (selections: Array<{ variant: CatalogVariantOption; qty: number }>) => void;
}

const PLACEHOLDER = 'https://placehold.co/400x300/f3f4f6/9ca3af?text=Sin+imagen';

type PickerStep = 'product' | 'variants';

export function ProductVariantPicker({
  open,
  product,
  accentColor,
  panelTitle = 'Tu pedido',
  onClose,
  onConfirm,
}: ProductVariantPickerProps) {
  const [step, setStep] = useState<PickerStep>('product');
  const variants = useMemo(
    () => (product ? getCatalogVariants(product) : []),
    [product]
  );
  const [qtyByKey, setQtyByKey] = useState<Record<string, number>>({});
  const [activeKey, setActiveKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setStep('product');
      setQtyByKey({});
      setActiveKey(null);
    }
  }, [open, product?.id]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || !product) return null;

  const img = product.images?.[0]?.preview || product.images?.[0]?.url || PLACEHOLDER;
  const unitPrice = getDefaultProductPrice(product);
  const category = product.category?.trim() || 'Estándar';

  const setQty = (key: string, variant: CatalogVariantOption, next: number) => {
    const max = variant.stock > 0 ? variant.stock : 0;
    const clamped = Math.max(0, Math.min(next, max));
    setQtyByKey(prev => ({ ...prev, [key]: clamped }));
    if (clamped > 0) setActiveKey(key);
  };

  const totalQty = Object.values(qtyByKey).reduce((s, n) => s + n, 0);
  const totalPrice = variants.reduce(
    (sum, v) => sum + v.price * (qtyByKey[v.key] || 0),
    0
  );

  const handleConfirm = () => {
    const selections = variants
      .filter(v => (qtyByKey[v.key] || 0) > 0)
      .map(v => ({ variant: v, qty: qtyByKey[v.key] || 0 }));
    if (selections.length === 0) return;
    onConfirm(selections);
    onClose();
  };

  const goToVariants = () => setStep('variants');

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-[60]" onClick={onClose} aria-hidden />

      <div
        data-apli-cart-drawer="1"
        className="fixed inset-y-0 right-0 z-[70] w-full max-w-md bg-white text-gray-900 shadow-2xl flex flex-col"
      >
        {step === 'product' ? (
          <>
            <div className="flex justify-between items-center p-5 border-b border-gray-100 shrink-0">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-gray-700" />
                <h2 className="text-xl font-bold text-gray-900">{panelTitle}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
                aria-label="Cerrar"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">
                {category}
              </p>

              <button
                type="button"
                onClick={goToVariants}
                className="w-full text-left rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:border-gray-300 hover:shadow-md transition"
              >
                <div className="flex gap-4">
                  <img
                    src={img}
                    alt={product.name}
                    className="w-20 h-20 rounded-lg object-cover shrink-0 bg-gray-100"
                  />
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex justify-between items-start gap-2 mb-1">
                      <h3 className="font-bold text-gray-900 uppercase leading-snug text-sm">
                        {product.name}
                      </h3>
                      <span className="font-bold text-gray-900 shrink-0">
                        S/ {unitPrice.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mb-2 line-clamp-2">
                      {product.description?.trim() || 'Sin descripción'}
                    </p>
                    <p className="text-sm font-semibold text-blue-600 mb-3">
                      Stock: {product.stock}
                    </p>
                    <div className="mt-auto flex justify-end">
                      <span
                        className="text-sm font-semibold"
                        style={{ color: accentColor }}
                      >
                        Opciones →
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            </div>

            <div className="border-t p-5 shrink-0 bg-white">
              <div className="flex justify-between items-center mb-4">
                <span className="font-semibold text-gray-900">Total:</span>
                <span className="font-bold text-xl" style={{ color: accentColor }}>
                  S/ {unitPrice.toFixed(2)}
                </span>
              </div>
              <button
                type="button"
                onClick={goToVariants}
                className="w-full py-3 rounded-xl font-bold transition"
                style={{
                  backgroundColor: accentColor,
                  color: (() => {
                    const h = String(accentColor || '').replace('#', '');
                    if (h.length !== 6) return '#ffffff';
                    const r = parseInt(h.slice(0, 2), 16);
                    const g = parseInt(h.slice(2, 4), 16);
                    const b = parseInt(h.slice(4, 6), 16);
                    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
                    return lum > 0.55 ? '#0b0b0b' : '#ffffff';
                  })(),
                }}
              >
                Ver opciones
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="p-4 border-b border-gray-100 shrink-0">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => setStep('product')}
                  className="mt-1 p-2 rounded-lg hover:bg-gray-100 transition shrink-0"
                  aria-label="Volver al producto"
                >
                  <ArrowLeft className="w-5 h-5 text-gray-700" />
                </button>
                <img src={img} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0" />
                <div className="flex-1 min-w-0">
                  <p
                    className="text-xs font-semibold uppercase tracking-wide mb-0.5"
                    style={{ color: accentColor }}
                  >
                    Seleccionar variante
                  </p>
                  <h2 className="font-bold text-gray-900 leading-snug">{product.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-gray-100 transition shrink-0"
                  aria-label="Cerrar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
              {variants.map(variant => {
                const qty = qtyByKey[variant.key] || 0;
                const selected = activeKey === variant.key && qty > 0;
                const disabled = variant.stock <= 0;

                return (
                  <div
                    key={variant.key}
                    className={`rounded-xl border-2 p-4 transition ${
                      selected ? 'border-blue-500 bg-blue-50/40' : 'border-gray-200 bg-white'
                    } ${disabled ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      {variant.colorHex ? (
                        <span
                          className="w-8 h-8 rounded-full border border-gray-200 shrink-0"
                          style={{ backgroundColor: variant.colorHex }}
                        />
                      ) : (
                        <span className="w-8 h-8 rounded-full bg-gray-100 border border-gray-200 shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900">{variant.label}</p>
                        <p className="text-sm text-blue-600 font-medium">Disp: {variant.stock}</p>
                      </div>

                      {disabled ? (
                        <span className="text-xs text-gray-400 uppercase shrink-0">Agotado</span>
                      ) : qty > 0 ? (
                        <div className="flex items-center border border-gray-300 rounded-lg bg-white shrink-0">
                          <button
                            type="button"
                            onClick={() => setQty(variant.key, variant, qty - 1)}
                            className="p-2 hover:bg-gray-100 transition"
                            aria-label="Quitar uno"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="px-3 py-1 font-semibold min-w-[2rem] text-center">{qty}</span>
                          <button
                            type="button"
                            onClick={() => setQty(variant.key, variant, qty + 1)}
                            disabled={qty >= variant.stock}
                            className="p-2 hover:bg-gray-100 transition disabled:opacity-40"
                            aria-label="Agregar uno"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setQty(variant.key, variant, 1)}
                          className="w-10 h-10 rounded-full text-white flex items-center justify-center shrink-0 transition hover:opacity-90 shadow-sm"
                          style={{ backgroundColor: accentColor }}
                          aria-label="Agregar variante"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t p-4 space-y-3 shrink-0 bg-white">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-gray-900">
                  {totalQty > 0 ? `${totalQty} en carrito` : 'Elige variantes'}
                </span>
                <span className="font-bold text-xl" style={{ color: accentColor }}>
                  S/ {totalPrice.toFixed(2)}
                </span>
              </div>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={totalQty === 0}
                className="w-full py-3 rounded-xl font-bold text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ backgroundColor: accentColor }}
              >
                Agregar al carrito
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
