import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import {
  Search,
  UtensilsCrossed,
  Loader2,
  PackageX,
  ShoppingCart,
  X,
  Plus,
  Minus,
  ShoppingBag,
  User,
  LogOut,
  Menu,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { API_BASE_URL } from '../constants/api';
import { CANTONADA_CATEGORIES } from '../constants/cantonadaMenu';
import { parsePublicCatalogCompanyId } from '../constants/catalogPublic';
import {
  CatalogPublicStyle,
  DEFAULT_CATALOG_STYLE,
  parseCatalogStyle,
  resolveCatalogBannerStyle,
  isCatalogBannerVideo,
} from '../constants/catalogStyle';
import { catalogThemeCssVars, getCatalogTheme } from '../constants/catalogTemplates';
import { ProductVariantPicker } from './ProductVariantPicker';
import { IntegrationChannelIcon, publicAssetUrl } from './IntegrationChannelIcon';
import {
  buildOrderChannelUrl,
  buildOrderMessage,
  channelNeedsClipboard,
  CatalogCustomerInfo,
  PublicOrderChannel,
} from '../utils/catalogOrder';
import {
  CatalogVariantOption,
  getCatalogVariants,
  getDefaultProductPrice,
  productNeedsVariantPicker,
} from '../utils/catalogVariants';
import { attributeLabels, colorSwatches } from '../utils/productAttributes';

interface Product {
  id: string;
  name: string;
  description: string;
  stock: number;
  price: number | string;
  category: string;
  images: any[];
  variations: any[];
  sizes?: any[];
  colors?: any[];
  variant_stock?: any[];
  variantStock?: any[];
  brand?: string;
  age?: string;
  gender?: string;
  warranty?: string;
}

interface Brand {
  name: string;
  iconUrl: string;
  backgroundUrl: string;
}

interface CartItem {
  lineKey: string;
  product: Product;
  qty: number;
  variantKey?: string;
  variantLabel?: string;
  unitPrice: number;
}

function cartLineKey(productId: string, variantKey?: string) {
  return `${productId}::${variantKey || 'default'}`;
}

const PLACEHOLDER = 'https://placehold.co/400x300/f3f4f6/9ca3af?text=Sin+imagen';

function productImageUrls(product: Product): string[] {
  const urls = (product.images || [])
    .map((img: any) => (img?.preview || img?.url || '').trim())
    .filter(Boolean);
  return urls.length ? urls : [PLACEHOLDER];
}

/** Product detail panel (StockX-inspired: big image + info + comprar). */
const ProductDetailSheet: React.FC<{
  product: Product;
  accentColor: string;
  inCartQty: number;
  available: boolean;
  price: number;
  onClose: () => void;
  onAdd: () => void;
}> = ({ product, accentColor, inCartQty, available, price, onClose, onAdd }) => {
  const images = productImageUrls(product);
  const [activeImg, setActiveImg] = useState(0);
  const brand = (product.brand || '').trim();
  const gender = (product.gender || '').trim();
  const age = (product.age || '').trim();
  const genderAge = [gender, age].filter(Boolean).join(' · ');
  const sizeLabels = attributeLabels(product.sizes);
  const swatches = colorSwatches(product.colors);
  const hasVariants = productNeedsVariantPicker(product);

  useEffect(() => {
    setActiveImg(0);
  }, [product.id]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden />
      <div
        className="relative w-full sm:max-w-4xl sm:mx-4 max-h-[94vh] bg-white sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-100 shrink-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 truncate">
            {product.category || 'Producto'}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-gray-100"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5 text-gray-700" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0 md:gap-6 md:p-6">
            <div className="bg-gray-50 md:rounded-xl p-3 sm:p-4">
              <div className="aspect-square w-full rounded-xl overflow-hidden bg-white border border-gray-100 flex items-center justify-center">
                <img
                  src={images[activeImg] || PLACEHOLDER}
                  alt={product.name}
                  className="w-full h-full object-contain"
                />
              </div>
              {images.length > 1 && (
                <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
                  {images.map((url, i) => (
                    <button
                      key={`${url}-${i}`}
                      type="button"
                      onClick={() => setActiveImg(i)}
                      className={`shrink-0 w-14 h-14 rounded-lg overflow-hidden border-2 ${
                        i === activeImg ? 'border-gray-900' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-0 sm:pr-2 flex flex-col">
              {brand ? (
                <p className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-1">{brand}</p>
              ) : null}
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight">{product.name}</h2>
              {genderAge ? <p className="text-sm text-gray-500 mt-1">{genderAge}</p> : null}

              {swatches.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">Color</p>
                  <div className="flex flex-wrap gap-2">
                    {swatches.map((c, i) => (
                      <span
                        key={`${c.name}-${i}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-2.5 py-1 text-xs text-gray-700"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-gray-200"
                          style={{ backgroundColor: c.hex || '#d1d5db' }}
                        />
                        {c.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {sizeLabels.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">Tallas</p>
                  <div className="flex flex-wrap gap-2">
                    {sizeLabels.map(s => (
                      <span
                        key={s}
                        className="inline-flex items-center justify-center min-w-[2.5rem] px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-800"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {product.description ? (
                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1.5">Detalle</p>
                  <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">{product.description}</p>
                </div>
              ) : null}

              {product.warranty ? (
                <p className="mt-3 text-xs text-gray-500">Garantía: {product.warranty}</p>
              ) : null}

              <div className="mt-auto pt-6 space-y-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm text-gray-500">Precio</span>
                  <span className="text-3xl font-bold" style={{ color: accentColor }}>
                    S/ {price.toFixed(2)}
                  </span>
                </div>
                {!available ? (
                  <p className="text-center text-sm font-semibold text-gray-400 uppercase py-3">Agotado</p>
                ) : (
                  <button
                    type="button"
                    onClick={onAdd}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full text-base font-semibold text-white shadow-sm"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Plus className="w-5 h-5" />
                    {hasVariants
                      ? 'Elegir opciones'
                      : inCartQty > 0
                        ? `Agregar otro (${inCartQty})`
                        : 'Agregar al carrito'}
                  </button>
                )}
                {hasVariants && available && (
                  <p className="text-center text-xs text-gray-400">Podrás elegir talla / variante al agregar</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

function setPageFavicon(url: string) {
  let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = url;
}

function cartStorageKey(companyId: string) {
  return `catalog_cart_${companyId}`;
}

function clientStorageKey(companyId: string) {
  return `catalog_client_${companyId}`;
}

function clientsDirectoryKey(companyId: string) {
  return `catalog_clients_dir_${companyId}`;
}

type CatalogClient = CatalogCustomerInfo & { password: string };

function loadSessionClient(companyId: string): CatalogCustomerInfo | null {
  try {
    const raw = localStorage.getItem(clientStorageKey(companyId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CatalogCustomerInfo;
    if (!parsed?.name) return null;
    return { name: parsed.name, phone: parsed.phone, email: parsed.email };
  } catch {
    return null;
  }
}

function saveSessionClient(companyId: string, client: CatalogCustomerInfo | null) {
  if (!client) {
    localStorage.removeItem(clientStorageKey(companyId));
    return;
  }
  localStorage.setItem(clientStorageKey(companyId), JSON.stringify(client));
}

function loadClientsDirectory(companyId: string): CatalogClient[] {
  try {
    const raw = localStorage.getItem(clientsDirectoryKey(companyId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveClientsDirectory(companyId: string, clients: CatalogClient[]) {
  localStorage.setItem(clientsDirectoryKey(companyId), JSON.stringify(clients));
}

function ClientAuthModal({
  open,
  onClose,
  companyId,
  accentColor,
  onAuthenticated,
}: {
  open: boolean;
  onClose: () => void;
  companyId: string;
  accentColor: string;
  onAuthenticated: (client: CatalogCustomerInfo) => void;
}) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPassword('');
  }, [open, mode]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const dir = loadClientsDirectory(companyId);
    const phoneNorm = phone.trim();
    const emailNorm = email.trim().toLowerCase();
    const pass = password.trim();

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Ingresa tu nombre');
        return;
      }
      if (!phoneNorm && !emailNorm) {
        setError('Ingresa teléfono o correo');
        return;
      }
      if (pass.length < 4) {
        setError('La contraseña debe tener al menos 4 caracteres');
        return;
      }
      const exists = dir.some(
        c =>
          (phoneNorm && c.phone === phoneNorm) ||
          (emailNorm && (c.email || '').toLowerCase() === emailNorm)
      );
      if (exists) {
        setError('Ya existe una cuenta con esos datos. Inicia sesión.');
        return;
      }
      const created: CatalogClient = {
        name: name.trim(),
        phone: phoneNorm || undefined,
        email: emailNorm || undefined,
        password: pass,
      };
      saveClientsDirectory(companyId, [...dir, created]);
      const session = { name: created.name, phone: created.phone, email: created.email };
      saveSessionClient(companyId, session);
      onAuthenticated(session);
      onClose();
      return;
    }

    if (!phoneNorm && !emailNorm) {
      setError('Ingresa teléfono o correo');
      return;
    }
    if (!pass) {
      setError('Ingresa tu contraseña');
      return;
    }
    const found = dir.find(
      c =>
        ((phoneNorm && c.phone === phoneNorm) ||
          (emailNorm && (c.email || '').toLowerCase() === emailNorm)) &&
        c.password === pass
    );
    if (!found) {
      setError('Datos incorrectos. Regístrate si aún no tienes cuenta.');
      return;
    }
    const session = { name: found.name, phone: found.phone, email: found.email };
    saveSessionClient(companyId, session);
    onAuthenticated(session);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/45" onClick={onClose} aria-hidden />
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">
            {mode === 'login' ? 'Iniciar sesión' : 'Registrarse'}
          </h2>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100" aria-label="Cerrar">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="flex border-b border-gray-100">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-3 text-sm font-semibold transition ${
              mode === 'login' ? 'text-gray-900 border-b-2' : 'text-gray-400'
            }`}
            style={mode === 'login' ? { borderColor: accentColor } : undefined}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 py-3 text-sm font-semibold transition ${
              mode === 'register' ? 'text-gray-900 border-b-2' : 'text-gray-400'
            }`}
            style={mode === 'register' ? { borderColor: accentColor } : undefined}
          >
            Registrarse
          </button>
        </div>

        <form onSubmit={submit} className="p-5 space-y-3">
          {mode === 'register' && (
            <label className="block">
              <span className="text-xs font-medium text-gray-500">Nombre</span>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 outline-none focus:ring-2 focus:ring-red-500/20"
                placeholder="Tu nombre"
                autoComplete="name"
              />
            </label>
          )}
          <label className="block">
            <span className="text-xs font-medium text-gray-500">Teléfono</span>
            <input
              value={phone}
              onChange={e => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 outline-none focus:ring-2 focus:ring-red-500/20"
              placeholder="Ej. 999888777"
              autoComplete="tel"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-gray-500">Correo</span>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 outline-none focus:ring-2 focus:ring-red-500/20"
              placeholder="correo@ejemplo.com"
              autoComplete="email"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-gray-500">Contraseña</span>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 outline-none focus:ring-2 focus:ring-red-500/20"
              placeholder="••••••••"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>

          {error && <p className="text-sm text-red-600 font-medium">{error}</p>}

          <button
            type="submit"
            className="w-full rounded-xl py-3 text-white font-semibold shadow-sm transition hover:opacity-95"
            style={{ backgroundColor: accentColor }}
          >
            {mode === 'login' ? 'Entrar' : 'Crear cuenta'}
          </button>
        </form>
      </div>
    </div>
  );
}

function CartDrawer({
  isOpen,
  onClose,
  items,
  onAdd,
  onRemove,
  onDelete,
  onClear,
  getLinePrice,
  companyId,
  storeName,
  accentColor,
  customer,
}: {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onAdd: (item: CartItem) => void;
  onRemove: (lineKey: string) => void;
  onDelete: (lineKey: string) => void;
  onClear: () => void;
  getLinePrice: (item: CartItem) => number;
  companyId: string;
  storeName: string;
  accentColor: string;
  customer?: CatalogCustomerInfo | null;
}) {
  const total = items.reduce((sum, i) => sum + getLinePrice(i) * i.qty, 0);
  const [orderChannels, setOrderChannels] = useState<PublicOrderChannel[]>([]);
  const [loadingChannels, setLoadingChannels] = useState(false);
  const [showSendOptions, setShowSendOptions] = useState(false);
  const [sendHint, setSendHint] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setShowSendOptions(false);
      setSendHint(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !companyId || items.length === 0) return;
    let cancelled = false;
    setLoadingChannels(true);
    fetch(`${API_BASE_URL}/public/catalog/${companyId}/order-channels`)
      .then(r => r.json())
      .then(data => {
        if (cancelled) return;
        if (data.success && Array.isArray(data.data?.channels)) {
          setOrderChannels(data.data.channels);
        } else {
          setOrderChannels([]);
        }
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
  }, [isOpen, companyId, items.length]);

  const orderLines = items.map(item => ({
    name: item.product.name,
    qty: item.qty,
    unitPrice: getLinePrice(item),
    variantLabel: item.variantLabel,
  }));

  const orderMessage = buildOrderMessage(storeName, orderLines, customer);

  const handleSendVia = async (channel: PublicOrderChannel) => {
    const url = buildOrderChannelUrl(channel, orderMessage);
    if (!url) {
      setSendHint('No se encontró el número de WhatsApp del negocio');
      return;
    }
    if (channelNeedsClipboard(channel)) {
      try {
        await navigator.clipboard.writeText(orderMessage);
        setSendHint('Pedido copiado — pégalo en el chat');
      } catch {
        setSendHint('Abre el chat y envía tu pedido manualmente');
      }
    } else {
      setSendHint(null);
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev || '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/40 z-40 transition-opacity duration-300 opacity-100 pointer-events-auto"
        onClick={onClose}
        aria-hidden={false}
      />

      <div
        data-apli-cart-drawer="1"
        className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-out translate-x-0 text-gray-900"
        aria-hidden={false}
      >
        <div className="h-full flex flex-col">
          <div className="flex justify-between items-center p-6 border-b border-gray-100 shrink-0">
            <h2 className="text-2xl font-bold text-gray-900">Carrito</h2>
            <button
              type="button"
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition"
              aria-label="Cerrar carrito"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
            {items.length === 0 ? (
              <div className="h-full min-h-[280px] flex flex-col items-center justify-center p-6 text-gray-500">
                <ShoppingBag className="h-12 w-12 mb-4 stroke-[1.5]" />
                <p>Tu carrito está vacío</p>
              </div>
            ) : (
              <div className="p-6 space-y-4">
                {items.map(item => {
                  const { product, qty, lineKey, variantLabel } = item;
                  const img = product.images?.[0]?.preview || product.images?.[0]?.url || PLACEHOLDER;
                  return (
                    <div
                      key={lineKey}
                      className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition"
                    >
                      <div className="flex gap-4">
                        <div className="w-24 h-24 shrink-0">
                          <img src={img} alt={product.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 p-4 min-w-0">
                          <div className="flex justify-between items-start mb-2 gap-2">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-gray-900 truncate">{product.name}</h3>
                              {variantLabel && (
                                <p className="text-xs font-medium text-blue-600 mt-0.5">{variantLabel}</p>
                              )}
                              {product.description && !variantLabel && (
                                <p className="text-xs text-gray-600 line-clamp-2">{product.description}</p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onDelete(lineKey)}
                              className="p-1 text-red-600 hover:bg-red-50 rounded transition shrink-0"
                              aria-label="Eliminar"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="flex justify-between items-center mt-3">
                            <div className="flex items-center border border-gray-300 rounded-lg">
                              <button
                                type="button"
                                onClick={() => onRemove(lineKey)}
                                className="p-1.5 hover:bg-gray-100 transition"
                                aria-label="Quitar uno"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-2 py-1 text-sm font-semibold min-w-[2rem] text-center">{qty}</span>
                              <button
                                type="button"
                                onClick={() => onAdd(item)}
                                disabled={!item.variantKey && product.stock > 0 && qty >= product.stock}
                                className="p-1.5 hover:bg-gray-100 transition disabled:opacity-40"
                                aria-label="Agregar uno"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <span className="font-bold text-red-600 text-sm">
                              S/ {(getLinePrice(item) * qty).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {items.length > 0 && (
              <div className="border-t p-6 space-y-4 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))]">
                <div className="flex justify-between items-center text-lg">
                  <span className="font-semibold text-gray-900">Total:</span>
                  <span className="font-bold text-red-600 text-xl">S/ {total.toFixed(2)}</span>
                </div>
                <button
                  type="button"
                  onClick={onClear}
                  className="w-full border border-gray-300 text-gray-700 py-2 rounded-lg font-semibold hover:bg-gray-50 transition"
                  style={{ background: '#111111', color: '#ffffff' }}
                >
                  Limpiar carrito
                </button>

                {loadingChannels ? (
                  <div className="flex items-center justify-center gap-2 text-sm text-gray-500 py-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Buscando canales activos...
                  </div>
                ) : orderChannels.length > 0 ? (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowSendOptions(v => !v)}
                      className="w-full py-3 rounded-lg font-bold transition"
                      style={{
                        backgroundColor: '#111111',
                        color: '#ffffff',
                      }}
                    >
                      {showSendOptions ? 'Ocultar envío' : 'Enviar compra'}
                    </button>
                    {showSendOptions && (
                      <div className="space-y-2 pt-1">
                        <p className="text-xs text-gray-500 text-center">
                          Elige dónde enviar tu pedido
                        </p>
                        {orderChannels.map(channel => (
                          <button
                            key={channel.id}
                            type="button"
                            onClick={() => handleSendVia(channel)}
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-300 transition text-left"
                            style={{ background: '#111111', color: '#ffffff' }}
                          >
                            <span className="w-10 h-10 rounded-full bg-gray-50 border border-gray-100 shrink-0 overflow-hidden flex items-center justify-center">
                              <IntegrationChannelIcon
                                label={channel.name}
                                file={channel.icon}
                                fallbackEmoji="📱"
                                className="w-8 h-8"
                              />
                            </span>
                            <span className="font-semibold" style={{ color: '#ffffff' }}>
                              Enviar por {channel.name}
                            </span>
                          </button>
                        ))}
                        {sendHint && (
                          <p className="text-xs text-center text-emerald-600 font-medium">{sendHint}</p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-center text-gray-400">
                    Conecta WhatsApp u otra red en el CRM para recibir pedidos aquí.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

type CatalogPopupView = {
  id: string;
  title: string;
  message: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  destinationUrl?: string;
  delayMs?: number;
  createdAt?: string;
  kind?: string;
  bg?: string;
  color?: string;
  ctaBg?: string;
  ctaColor?: string;
  accent?: string;
  dark?: boolean;
  position?: string;
  border?: boolean;
  shadow?: boolean;
  radius?: number;
  width?: number;
  padding?: number;
  showName?: boolean;
  showEmail?: boolean;
  namePlaceholder?: string;
  emailPlaceholder?: string;
  youtubeUrl?: string;
  videoFormat?: string;
  videoPlay?: string;
  videoAction?: string;
};

function popupKind(p: { kind?: string }) {
  return String(p.kind || 'modal').toLowerCase();
}

function isHorizontalPopup(p: { kind?: string }) {
  return popupKind(p) === 'horizontal';
}

function isFloatingPopup(p: { kind?: string }) {
  const k = popupKind(p);
  return k === 'floating' || k === 'flotante';
}

function isVideoPopup(p: { kind?: string }) {
  return popupKind(p) === 'video';
}

function parseYoutubeId(url?: string) {
  if (!url) return '';
  const s = String(url).trim();
  const m = s.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/
  );
  if (m) return m[1];
  const bare = s.match(/^([\w-]{11})$/);
  return bare ? bare[1] : '';
}

function youtubeEmbedSrc(popup: CatalogPopupView) {
  const id = parseYoutubeId(popup.youtubeUrl);
  if (!id) return '';
  const autoplay = popup.videoPlay === 'click' ? 0 : 1;
  return `https://www.youtube.com/embed/${id}?autoplay=${autoplay}&mute=1&controls=1&rel=0&modestbranding=1&playsinline=1`;
}

function floatingPositionClass(position?: string) {
  const p = String(position || 'bottom-right').toLowerCase();
  switch (p) {
    case 'bottom-left':
      return 'left-4 bottom-4';
    case 'bottom-center':
      return 'left-1/2 -translate-x-1/2 bottom-4';
    case 'top-left':
      return 'left-4 top-4';
    case 'top-right':
      return 'right-4 top-4';
    case 'top-center':
      return 'left-1/2 -translate-x-1/2 top-4';
    case 'left':
      return 'left-4 top-1/2 -translate-y-1/2';
    case 'center':
      return 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2';
    case 'right':
      return 'right-4 top-1/2 -translate-y-1/2';
    case 'bottom-right':
    default:
      return 'right-4 bottom-4';
  }
}

function FloatingPopupCard({
  popup,
  onClose,
}: {
  popup: CatalogPopupView;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const bg = popup.bg || popup.accent || '#111827';
  const color = popup.color || (isLightBg(bg) ? '#111111' : '#ffffff');
  const ctaBg = popup.ctaBg || '#ffffff';
  const ctaColor = popup.ctaColor || bg;
  const width = Math.max(240, Math.min(420, Number(popup.width) || 320));
  const pad = popup.padding != null ? Number(popup.padding) : 16;
  const radius = popup.radius != null ? Number(popup.radius) : 16;

  const goCta = () => {
    const href = buildPopupCtaHref(popup.ctaUrl, name, email);
    if (href) window.open(href, '_blank', 'noopener,noreferrer');
    onClose();
  };

  return (
    <div
      className={`fixed z-[70] max-w-[92vw] shadow-2xl overflow-hidden ${floatingPositionClass(
        popup.position
      )}`}
      style={{
        width,
        background: bg,
        color,
        borderRadius: radius,
        boxShadow: popup.shadow === false ? 'none' : '0 18px 50px rgba(15,23,42,.28)',
      }}
    >
      <button
        type="button"
        aria-label="Cerrar"
        className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full flex items-center justify-center text-sm"
        style={{ background: 'rgba(0,0,0,0.2)' }}
        onClick={onClose}
      >
        ×
      </button>
      {popup.imageUrl ? (
        <img src={popup.imageUrl} alt="" className="w-full h-36 object-cover block" />
      ) : null}
      <div style={{ padding: pad }} className="space-y-2.5">
        <h3 className="text-[15px] font-extrabold leading-snug pr-6">{popup.title}</h3>
        {popup.message ? <p className="text-xs opacity-85 leading-relaxed">{popup.message}</p> : null}
        {popup.showName ? (
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder={popup.namePlaceholder || 'Your name'}
            className="w-full h-9 rounded-lg border px-3 text-xs outline-none"
            style={{
              borderColor: isLightBg(bg) ? '#e5e7eb' : 'rgba(255,255,255,0.2)',
              background: isLightBg(bg) ? '#fff' : 'rgba(255,255,255,0.08)',
              color,
            }}
          />
        ) : null}
        {popup.showEmail ? (
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder={popup.emailPlaceholder || 'Your email'}
            className="w-full h-9 rounded-lg border px-3 text-xs outline-none"
            style={{
              borderColor: isLightBg(bg) ? '#e5e7eb' : 'rgba(255,255,255,0.2)',
              background: isLightBg(bg) ? '#fff' : 'rgba(255,255,255,0.08)',
              color,
            }}
          />
        ) : null}
        {popup.ctaLabel !== '' && (
          <button
            type="button"
            onClick={popup.ctaUrl ? goCta : onClose}
            className="w-full h-10 rounded-lg text-sm font-extrabold"
            style={{ background: ctaBg, color: ctaColor }}
          >
            {popup.ctaLabel || 'Ver más'}
          </button>
        )}
      </div>
    </div>
  );
}

function VideoPopupCard({
  popup,
  onClose,
}: {
  popup: CatalogPopupView;
  onClose: () => void;
}) {
  const embed = youtubeEmbedSrc(popup);
  const horiz = String(popup.videoFormat || '').toLowerCase() === 'horizontal';
  const onLeft = String(popup.position || 'right').toLowerCase() === 'left';
  const ctaBg = popup.ctaBg || '#14b8a6';
  const ctaColor = popup.ctaColor || '#ffffff';

  const goCta = () => {
    if (popup.videoAction === 'close' || !popup.ctaUrl) {
      onClose();
      return;
    }
    window.open(popup.ctaUrl, '_blank', 'noopener,noreferrer');
    onClose();
  };

  return (
    <div
      className={`fixed z-[70] overflow-hidden flex flex-col ${
        onLeft ? 'left-4' : 'right-4'
      } bottom-4`}
      style={{
        width: horiz ? 320 : 196,
        height: horiz ? 220 : 348,
        borderRadius: popup.radius != null ? Number(popup.radius) : 12,
        boxShadow: popup.shadow === false ? 'none' : '0 18px 42px rgba(15,23,42,.32)',
        background: '#0b5cff',
      }}
    >
      <button
        type="button"
        aria-label="Cerrar"
        className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full bg-black/35 text-white flex items-center justify-center text-sm"
        onClick={onClose}
      >
        ×
      </button>
      <div className="flex-1 min-h-0 relative bg-gradient-to-br from-teal-600 via-sky-500 to-blue-700">
        {embed ? (
          <iframe
            src={embed}
            title="YouTube video"
            className="absolute inset-0 w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-white/90 text-sm font-semibold px-4 text-center">
            Video no configurado
          </div>
        )}
      </div>
      <div className="shrink-0 p-2.5 flex items-center gap-2 bg-[#0b5cff]">
        <button
          type="button"
          onClick={goCta}
          className="flex-1 h-8 rounded-md text-xs font-bold truncate px-2"
          style={{ background: ctaBg, color: ctaColor }}
        >
          {popup.ctaLabel || 'Enlace personalizado'}
        </button>
        <span className="text-yellow-300 text-sm" aria-hidden>
          ⚡
        </span>
      </div>
    </div>
  );
}

function isLightBg(bg?: string) {
  const s = String(bg || '').trim().toLowerCase();
  if (s === '#fff' || s === '#ffffff' || s === '#fff7ed' || s === 'white') return true;
  const m = s.match(/^#([0-9a-f]{6})$/i);
  if (!m) return false;
  const hex = m[1];
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55;
}

/** Estilos del banner horizontal tal como en el editor (hbarHtml). */
function resolveHorizontalTheme(p: CatalogPopupView) {
  const accent = String(p.accent || '').trim();
  const accentUsable = accent && !isLightBg(accent) ? accent : '';
  const bg = p.bg || accentUsable || '#6d28d9';
  const light = isLightBg(bg);
  const color = p.color || (light ? '#111111' : '#ffffff');
  const ctaBg = p.ctaBg || '#ffffff';
  const ctaColor = p.ctaColor || (light ? '#2563eb' : bg);
  return {
    bg,
    color,
    ctaBg,
    ctaColor,
    light,
    border: light || !!p.border,
    shadow: light || !!p.shadow,
    radius: p.radius != null ? Number(p.radius) : 999,
  };
}

function buildPopupCtaHref(baseUrl: string | undefined, name: string, email: string) {
  const raw = String(baseUrl || '').trim();
  if (!raw) return '';
  const parts: string[] = [];
  if (name.trim()) parts.push(`Nombre: ${name.trim()}`);
  if (email.trim()) parts.push(`Correo: ${email.trim()}`);
  if (!parts.length) return raw;
  try {
    const u = new URL(raw);
    const extra = parts.join(' | ');
    // WhatsApp / wa.me: append to text=
    if (u.searchParams.has('text')) {
      const prev = u.searchParams.get('text') || '';
      u.searchParams.set('text', prev ? `${prev}\n${extra}` : extra);
      return u.toString();
    }
    // Generic: add as query params
    if (name.trim()) u.searchParams.set('name', name.trim());
    if (email.trim()) u.searchParams.set('email', email.trim());
    return u.toString();
  } catch {
    return raw;
  }
}

function HorizontalPopupBar({
  popup,
  onClose,
}: {
  popup: CatalogPopupView;
  onClose: () => void;
}) {
  const theme = resolveHorizontalTheme(popup);
  const light = theme.light;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const goCta = () => {
    const href = buildPopupCtaHref(popup.ctaUrl, name, email);
    if (href) window.open(href, '_blank', 'noopener,noreferrer');
    onClose();
  };

  const cta = (
    <span
      className="shrink-0 h-8 px-3.5 inline-flex items-center justify-center text-[11px] sm:text-xs font-extrabold whitespace-nowrap"
      style={{
        background: theme.ctaBg,
        color: theme.ctaColor,
        borderRadius: theme.radius >= 999 ? 9999 : Math.max(4, theme.radius),
      }}
    >
      {popup.ctaLabel || 'Ver más'}
    </span>
  );

  const fieldClass =
    'h-8 min-w-[100px] sm:min-w-[120px] rounded-full border px-3 text-[11px] outline-none';

  return (
    <div
      className="w-full relative z-40 flex flex-wrap items-center gap-2 sm:gap-3 px-3 sm:px-4 py-3 min-h-[56px]"
      style={{
        background: theme.bg,
        color: theme.color,
        borderBottom: theme.border ? '1px solid #e5e7eb' : undefined,
        boxShadow: theme.shadow ? '0 2px 10px rgba(0,0,0,.12)' : undefined,
      }}
    >
      <div className="min-w-0 font-bold text-xs sm:text-sm leading-snug shrink">
        <span className="block truncate max-w-[46vw] sm:max-w-none">{popup.title}</span>
        {popup.message ? (
          <span className="block truncate font-medium opacity-85 text-[11px]">{popup.message}</span>
        ) : null}
      </div>
      {(popup.showName || popup.showEmail) && (
        <div className="flex items-center gap-2 shrink-0 flex-1 justify-center min-w-[180px]">
          {popup.showName ? (
            <input
              type="text"
              name="popup_name"
              autoComplete="name"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder={popup.namePlaceholder || 'Your name'}
              className={fieldClass}
              style={{
                borderColor: light ? '#d1d5db' : 'rgba(255,255,255,0.35)',
                background: light ? '#ffffff' : 'rgba(255,255,255,0.12)',
                color: light ? '#111827' : 'rgba(255,255,255,0.95)',
              }}
              onClick={e => e.stopPropagation()}
            />
          ) : null}
          {popup.showEmail ? (
            <input
              type="email"
              name="popup_email"
              autoComplete="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder={popup.emailPlaceholder || 'Your email'}
              className={fieldClass}
              style={{
                borderColor: light ? '#d1d5db' : 'rgba(255,255,255,0.35)',
                background: light ? '#ffffff' : 'rgba(255,255,255,0.12)',
                color: light ? '#111827' : 'rgba(255,255,255,0.95)',
              }}
              onClick={e => e.stopPropagation()}
            />
          ) : null}
        </div>
      )}
      <div className="flex items-center gap-2 shrink-0 ml-auto">
        {popup.ctaLabel !== '' &&
          (popup.ctaUrl ? (
            <button type="button" onClick={goCta}>
              {cta}
            </button>
          ) : (
            <button type="button" onClick={onClose}>
              {cta}
            </button>
          ))}
        <button
          type="button"
          aria-label="Cerrar"
          className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-sm leading-none"
          style={{ background: 'rgba(0,0,0,0.12)' }}
          onClick={onClose}
        >
          ×
        </button>
      </div>
    </div>
  );
}

export default function PublicCatalogPage() {
  const companyId = parsePublicCatalogCompanyId();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [brand, setBrand] = useState<Brand>({ name: '', iconUrl: '', backgroundUrl: '' });
  const [style, setStyle] = useState<CatalogPublicStyle>(DEFAULT_CATALOG_STYLE);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [variantProduct, setVariantProduct] = useState<Product | null>(null);
  const [client, setClient] = useState<CatalogCustomerInfo | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [menuPanel, setMenuPanel] = useState<'root' | 'categories' | 'brands' | 'genders' | 'ages' | 'colors'>('root');
  const [facetFilters, setFacetFilters] = useState<{
    category: string | null;
    brand: string | null;
    gender: string | null;
    age: string | null;
    color: string | null;
  }>({ category: null, brand: null, gender: null, age: null, color: null });
  const [scrollTick, setScrollTick] = useState(0);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const pendingScrollCategory = useRef<string | null>(null);
  const [activePopup, setActivePopup] = useState<CatalogPopupView | null>(null);
  const [activeFloating, setActiveFloating] = useState<CatalogPopupView | null>(null);
  const [activeVideo, setActiveVideo] = useState<CatalogPopupView | null>(null);
  const [activeModal, setActiveModal] = useState<CatalogPopupView | null>(null);
  const [activePushBanner, setActivePushBanner] = useState<{
    id: string;
    title: string;
    body: string;
    url?: string;
  } | null>(null);

  const markPopupSeen = (popup: CatalogPopupView | null) => {
    if (!popup || !companyId) return;
    const stamp = String(popup.createdAt || (popup as any).updatedAt || '');
    try {
      sessionStorage.setItem(`catalog_popup_seen_${companyId}_${popup.id}_${stamp}`, '1');
    } catch {
      /* ignore */
    }
  };

  const dismissActivePopup = () => {
    markPopupSeen(activePopup);
    setActivePopup(null);
  };

  const dismissActiveFloating = () => {
    markPopupSeen(activeFloating);
    setActiveFloating(null);
  };

  const dismissActiveVideo = () => {
    markPopupSeen(activeVideo);
    setActiveVideo(null);
  };

  const dismissActiveModal = () => {
    markPopupSeen(activeModal);
    setActiveModal(null);
  };

  // El CRM usa body.overflow-hidden; el catálogo público necesita scroll de página.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const hadClass = body.classList.contains('overflow-hidden');
    body.classList.remove('overflow-hidden');
    html.style.overflow = '';
    body.style.overflow = '';
    html.style.height = 'auto';
    body.style.height = 'auto';
    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      if (hadClass) body.classList.add('overflow-hidden');
    };
  }, []);

  const getPrice = useCallback((p: Product) => getDefaultProductPrice(p), []);

  const getLinePrice = useCallback((item: CartItem) => item.unitPrice, []);

  const normalizeCartItem = (raw: any): CartItem | null => {
    if (!raw?.product?.id) return null;
    const product = raw.product as Product;
    const variantKey = raw.variantKey as string | undefined;
    const lineKey = raw.lineKey || cartLineKey(product.id, variantKey);
    return {
      lineKey,
      product,
      qty: Math.max(1, Number(raw.qty) || 1),
      variantKey,
      variantLabel: raw.variantLabel,
      unitPrice: Number(raw.unitPrice) || getDefaultProductPrice(product),
    };
  };

  useEffect(() => {
    if (!companyId) return;
    try {
      const raw = localStorage.getItem(cartStorageKey(companyId));
      if (raw) {
        const parsed = JSON.parse(raw) as any[];
        if (Array.isArray(parsed)) {
          setCart(parsed.map(normalizeCartItem).filter(Boolean) as CartItem[]);
        }
      }
    } catch {
      /* ignore */
    }
    setClient(loadSessionClient(companyId));
  }, [companyId]);

  useEffect(() => {
    if (!companyId) return;
    localStorage.setItem(cartStorageKey(companyId), JSON.stringify(cart));
  }, [cart, companyId]);

  const addSimpleToCart = useCallback((product: Product) => {
    if (product.stock === 0) return;
    const lineKey = cartLineKey(product.id);
    const unitPrice = getDefaultProductPrice(product);
    setCart(prev => {
      const idx = prev.findIndex(i => i.lineKey === lineKey);
      if (idx >= 0) {
        const next = [...prev];
        const max = product.stock > 0 ? product.stock : 999;
        if (next[idx].qty >= max) return prev;
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        { lineKey, product, qty: 1, unitPrice },
      ];
    });
  }, []);

  const addVariantLinesToCart = useCallback(
    (product: Product, selections: Array<{ variant: CatalogVariantOption; qty: number }>) => {
      setCart(prev => {
        let next = [...prev];
        for (const { variant, qty } of selections) {
          if (qty <= 0) continue;
          const lineKey = cartLineKey(product.id, variant.key);
          const idx = next.findIndex(i => i.lineKey === lineKey);
          if (idx >= 0) {
            const max = variant.stock > 0 ? variant.stock : qty;
            next[idx] = {
              ...next[idx],
              qty: Math.min(next[idx].qty + qty, max),
            };
          } else {
            next.push({
              lineKey,
              product,
              qty: Math.min(qty, variant.stock > 0 ? variant.stock : qty),
              variantKey: variant.key,
              variantLabel: variant.label,
              unitPrice: variant.price,
            });
          }
        }
        return next;
      });
    },
    []
  );

  const handleAddProduct = useCallback(
    (product: Product) => {
      if (productNeedsVariantPicker(product)) {
        setVariantProduct(product);
        return;
      }
      addSimpleToCart(product);
    },
    [addSimpleToCart]
  );

  const incrementCartLine = useCallback((item: CartItem) => {
    setCart(prev => {
      const idx = prev.findIndex(i => i.lineKey === item.lineKey);
      if (idx < 0) return prev;
      let max = item.product.stock > 0 ? item.product.stock : 999;
      if (item.variantKey) {
        const variant = getCatalogVariants(item.product).find(v => v.key === item.variantKey);
        if (variant && variant.stock > 0) max = variant.stock;
      }
      if (prev[idx].qty >= max) return prev;
      const next = [...prev];
      next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
      return next;
    });
  }, []);

  const removeFromCart = useCallback((lineKey: string) => {
    setCart(prev => {
      const idx = prev.findIndex(i => i.lineKey === lineKey);
      if (idx < 0) return prev;
      if (prev[idx].qty <= 1) return prev.filter(i => i.lineKey !== lineKey);
      const next = [...prev];
      next[idx] = { ...next[idx], qty: next[idx].qty - 1 };
      return next;
    });
  }, []);

  const removeProductFromCart = useCallback((lineKey: string) => {
    setCart(prev => prev.filter(i => i.lineKey !== lineKey));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  const cartDrawerProps = {
    items: cart,
    onAdd: incrementCartLine,
    onRemove: removeFromCart,
    onDelete: removeProductFromCart,
    onClear: clearCart,
    getLinePrice,
  };

  useEffect(() => {
    if (!companyId) {
      setError('Enlace de catálogo inválido');
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/public/catalog/${companyId}`);
        const data = await res.json();
        if (data.success) {
          const b = data.data.brand;
          setBrand(b);
          setStyle(parseCatalogStyle(data.data.style));
          setProducts(data.data.products);
          const title = b.name || 'Catálogo';
          document.title = title;
          if (b.iconUrl) setPageFavicon(b.iconUrl);

          const matchesDestination = (destinationUrl?: string) => {
            if (!destinationUrl || !String(destinationUrl).trim()) return true;
            try {
              const dest = new URL(String(destinationUrl).trim());
              const cur = new URL(window.location.href);
              const norm = (u: URL) =>
                `${u.origin}${u.pathname.replace(/\/$/, '') || ''}`.toLowerCase();
              return norm(dest) === norm(cur) || cur.href.toLowerCase().startsWith(dest.href.toLowerCase().replace(/\/$/, ''));
            } catch {
              return true;
            }
          };

          let popups = Array.isArray(data.data.popups) ? data.data.popups : [];
          let pushes = Array.isArray(data.data.pushes) ? data.data.pushes : [];
          // Siempre refrescar engagement: el catálogo base puede estar desfasado vs /popups
          try {
            const pr = await fetch(`${API_BASE_URL}/public/catalog/${companyId}/popups`);
            const pj = await pr.json();
            if (pj.success) {
              if (Array.isArray(pj.data?.popups) && pj.data.popups.length) popups = pj.data.popups;
              if (Array.isArray(pj.data?.pushes)) pushes = pj.data.pushes;
            }
          } catch {
            /* keep catalog popups */
          }
          const matching = popups.filter(
            (p: any) =>
              p &&
              p.active !== false &&
              p.title &&
              matchesDestination(p.destinationUrl)
          );
          const byNewest = (a: any, b: any) =>
            String(b.createdAt || '').localeCompare(String(a.createdAt || ''));

          const horizontal = matching.filter(isHorizontalPopup).sort(byNewest)[0];
          const floating = matching.filter(isFloatingPopup).sort(byNewest)[0];
          const video = matching.filter(isVideoPopup).sort(byNewest)[0];
          const other = matching
            .filter(
              (p: any) => !isHorizontalPopup(p) && !isFloatingPopup(p) && !isVideoPopup(p)
            )
            .sort(byNewest)[0];

          const scheduleShow = (p: any, setter: (v: CatalogPopupView) => void) => {
            if (!p) return;
            const stamp = String(p.createdAt || p.updatedAt || '');
            const seenKey = `catalog_popup_seen_${companyId}_${p.id}_${stamp}`;
            if (sessionStorage.getItem(seenKey)) return;
            const delay = Number(p.delayMs) || 800;
            window.setTimeout(() => setter(p), delay);
          };

          scheduleShow(horizontal, setActivePopup);
          scheduleShow(floating, setActiveFloating);
          scheduleShow(video, setActiveVideo);
          scheduleShow(other, setActiveModal);

          const activePush = pushes.find(
            (p: any) =>
              p &&
              p.active !== false &&
              p.title &&
              p.body &&
              matchesDestination(p.destinationUrl)
          );
          if (activePush) {
            const pushSeenKey = `catalog_push_seen_${companyId}_${activePush.id}`;
            if (!sessionStorage.getItem(pushSeenKey)) {
              sessionStorage.setItem(pushSeenKey, '1');
              setActivePushBanner({
                id: activePush.id,
                title: activePush.title,
                body: activePush.body,
                url: activePush.url,
              });
              if ('Notification' in window && Notification.permission === 'granted') {
                try {
                  const n = new Notification(activePush.title, { body: activePush.body });
                  if (activePush.url) {
                    n.onclick = () => {
                      window.open(activePush.url, '_blank', 'noopener,noreferrer');
                    };
                  }
                } catch {
                  /* ignore */
                }
              }
            }
          }
        } else {
          setError(data.error || 'No se pudo cargar el catálogo');
        }
      } catch {
        setError('Error de conexión');
      } finally {
        setLoading(false);
      }
    })();
  }, [companyId]);

  const filtered = products.filter(p => {
    const q = search.toLowerCase().trim();
    const nameHit =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.description && p.description.toLowerCase().includes(q)) ||
      (p.brand && p.brand.toLowerCase().includes(q)) ||
      (p.gender && p.gender.toLowerCase().includes(q)) ||
      (p.age && p.age.toLowerCase().includes(q)) ||
      attributeLabels(p.colors).some(c => c.toLowerCase().includes(q)) ||
      (p.category && p.category.toLowerCase().includes(q));

    if (!nameHit) return false;
    if (facetFilters.category && (p.category || '').trim() !== facetFilters.category) return false;
    if (facetFilters.brand && (p.brand || '').trim() !== facetFilters.brand) return false;
    if (facetFilters.gender && (p.gender || '').trim() !== facetFilters.gender) return false;
    if (facetFilters.age && (p.age || '').trim() !== facetFilters.age) return false;
    if (facetFilters.color) {
      const colors = attributeLabels(p.colors).map(c => c.toLowerCase());
      if (!colors.includes(facetFilters.color.toLowerCase())) return false;
    }
    return true;
  });

  const grouped = useMemo(() => {
    const groups: Record<string, Product[]> = {};
    filtered.forEach(p => {
      const cat = p.category?.trim() || 'General';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(p);
    });
    const order = CANTONADA_CATEGORIES.map(c => c.name);
    const extra = Object.keys(groups).filter(k => !order.includes(k)).sort();
    return [...order, ...extra].filter(cat => groups[cat]?.length).map(cat => [cat, groups[cat]!] as const);
  }, [filtered]);

  const uniqueSorted = (values: string[]) =>
    [...new Set(values.map(v => v.trim()).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'es', { sensitivity: 'base' })
    );

  const menuCategories = useMemo(() => {
    const present = products.map(p => (p.category || '').trim()).filter(Boolean);
    const order = CANTONADA_CATEGORIES.map(c => c.name);
    const known = order.filter(c => present.includes(c));
    const extra = uniqueSorted(present.filter(c => !order.includes(c)));
    return [...known, ...extra];
  }, [products]);

  const menuBrands = useMemo(
    () => uniqueSorted(products.map(p => (p.brand || '').trim())),
    [products]
  );
  const menuGenders = useMemo(
    () => uniqueSorted(products.map(p => (p.gender || '').trim())),
    [products]
  );
  const menuAges = useMemo(
    () => uniqueSorted(products.map(p => (p.age || '').trim())),
    [products]
  );
  const menuColors = useMemo(() => {
    const all: string[] = [];
    products.forEach(p => all.push(...attributeLabels(p.colors)));
    return uniqueSorted(all);
  }, [products]);

  const menuColorSwatches = useMemo(() => {
    const map = new Map<string, string | undefined>();
    products.forEach(p => {
      colorSwatches(p.colors).forEach(c => {
        if (!map.has(c.name)) map.set(c.name, c.hex);
      });
    });
    return menuColors.map(name => ({ name, hex: map.get(name) }));
  }, [products, menuColors]);

  const horizontalNavItems = useMemo(() => {
    const items: Array<{
      label: string;
      type: 'all' | 'panel' | 'category' | 'gender' | 'brand';
      value?: string;
      panel?: 'categories' | 'brands' | 'genders' | 'ages' | 'colors';
    }> = [
      { label: 'Todo', type: 'all' },
      { label: 'Categorías', type: 'panel', panel: 'categories' },
      { label: 'Marcas', type: 'panel', panel: 'brands' },
      { label: 'Género', type: 'panel', panel: 'genders' },
      { label: 'Edad', type: 'panel', panel: 'ages' },
      { label: 'Color', type: 'panel', panel: 'colors' },
    ];
    menuGenders.forEach(g => items.push({ label: g, type: 'gender', value: g }));
    menuCategories.slice(0, 8).forEach(c => items.push({ label: c, type: 'category', value: c }));
    return items;
  }, [menuCategories, menuGenders]);

  const activeFacetCount = [
    facetFilters.category,
    facetFilters.brand,
    facetFilters.gender,
    facetFilters.age,
    facetFilters.color,
  ].filter(Boolean).length;

  const activeFacetChips = useMemo(() => {
    const chips: Array<{ key: keyof typeof facetFilters; label: string; value: string }> = [];
    if (facetFilters.category) chips.push({ key: 'category', label: 'Categoría', value: facetFilters.category });
    if (facetFilters.brand) chips.push({ key: 'brand', label: 'Marca', value: facetFilters.brand });
    if (facetFilters.gender) chips.push({ key: 'gender', label: 'Género', value: facetFilters.gender });
    if (facetFilters.age) chips.push({ key: 'age', label: 'Edad', value: facetFilters.age });
    if (facetFilters.color) chips.push({ key: 'color', label: 'Color', value: facetFilters.color });
    return chips;
  }, [facetFilters]);

  const categorySlug = (name: string) =>
    `pub-cat-${encodeURIComponent(name.trim().toLowerCase())}`;

  const openMenu = (panel: typeof menuPanel = 'root') => {
    setMenuPanel(panel);
    setCategoryMenuOpen(true);
  };

  const clearFacets = () => {
    setFacetFilters({ category: null, brand: null, gender: null, age: null, color: null });
    pendingScrollCategory.current = null;
  };

  const applyFacet = (
    patch: Partial<typeof facetFilters>,
    scrollToCategory?: string | null
  ) => {
    setFacetFilters(prev => ({ ...prev, ...patch }));
    setCategoryMenuOpen(false);
    setMenuPanel('root');
    if (scrollToCategory) {
      pendingScrollCategory.current = scrollToCategory;
      setScrollTick(t => t + 1);
    } else {
      window.setTimeout(() => {
        document.getElementById('catalog-products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    }
  };

  const goToCategory = (cat: string | null) => {
    if (!cat) {
      clearFacets();
      setCategoryMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    applyFacet({ category: cat }, cat);
  };

  useEffect(() => {
    const cat = pendingScrollCategory.current;
    if (!cat || loading) return;
    const id = categorySlug(cat);
    const t = window.setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        pendingScrollCategory.current = null;
      }
    }, 80);
    return () => window.clearTimeout(t);
  }, [loading, grouped, style.viewMode, style.showCategories, scrollTick, search, facetFilters]);

  const heroStyle = resolveCatalogBannerStyle(brand.backgroundUrl || '');
  const theme = getCatalogTheme(style.themeId, style.customTheme);
  const themeVars = catalogThemeCssVars(theme);
  const darkNavTheme = ['streetwear', 'deportivo', 'lujo', 'pop', 'noche', 'editorial'].includes(
    String(style.themeId || '')
  );
  const displayName = brand.name || 'Catálogo';
  const accent = style.accentColor || theme.accentColor || DEFAULT_CATALOG_STYLE.accentColor;

  const productInCartQty = (productId: string) =>
    cart.filter(i => i.product.id === productId).reduce((s, i) => s + i.qty, 0);

  const isProductAvailable = (product: Product) => {
    if (productNeedsVariantPicker(product)) {
      return getCatalogVariants(product).some(v => v.stock > 0);
    }
    return product.stock !== 0;
  };

  const renderProductCard = (product: Product, idx = 0) => {
    const img = product.images?.[0]?.preview || product.images?.[0]?.url || PLACEHOLDER;
    const outOfStock = !isProductAvailable(product);
    const inCart = productInCartQty(product.id);
    const hasVariants = productNeedsVariantPicker(product);
    const brand = (product.brand || '').trim();
    const age = (product.age || '').trim();
    const gender = (product.gender || '').trim();
    const sizeLabels = attributeLabels(product.sizes);
    const swatches = colorSwatches(product.colors);
    const genderAge = [gender, age].filter(Boolean).join(' · ');
    const designCardNum =
      theme.id === 'streetwear' ||
      theme.id === 'streetwear-blanco' ||
      theme.id === 'industrial' ||
      theme.id === 'deportivo' ||
      theme.id === 'lujo' ||
      theme.id === 'pop' ||
      theme.id === 'tinta'
        ? String(idx + 1).padStart(2, '0')
        : undefined;
    return (
      <div
        key={product.id}
        data-apli-card-num={designCardNum}
        className={`catalog-product-card overflow-hidden transition flex flex-col ${outOfStock ? 'opacity-75' : ''}`}
        style={{
          background: 'var(--cat-card-bg)',
          border: 'var(--cat-card-border)',
          borderRadius: 'var(--cat-card-radius)',
          boxShadow: 'var(--cat-card-shadow)',
          color: 'var(--cat-page-fg)',
        }}
      >
        <div className="relative">
          <button
            type="button"
            onClick={() => setDetailProduct(product)}
            className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            style={{ ['--tw-ring-color' as string]: accent } as React.CSSProperties}
            aria-label={`Ver detalles de ${product.name}`}
          >
            <img
              src={img}
              alt={product.name}
              className="w-full h-48 object-cover"
              style={{ borderRadius: 'var(--cat-img-radius)' }}
            />
          </button>
          {outOfStock && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center pointer-events-none">
              <span className="text-white font-semibold text-sm uppercase">Agotado</span>
            </div>
          )}
        </div>
        <div className="p-4 flex flex-col flex-1">
          {brand ? (
            <p className="text-[11px] font-bold uppercase tracking-wide mb-0.5" style={{ color: 'var(--cat-muted)' }}>
              {brand}
            </p>
          ) : null}
          <h3 className="font-semibold text-lg mb-1" style={{ fontFamily: 'var(--cat-heading-font)' }}>
            <button
              type="button"
              onClick={() => setDetailProduct(product)}
              className="text-left hover:underline focus:outline-none focus-visible:ring-2 rounded"
            >
              {product.name}
            </button>
          </h3>
          {genderAge ? (
            <p className="text-xs mb-1" style={{ color: 'var(--cat-muted)' }}>
              {genderAge}
            </p>
          ) : null}
          {swatches.length > 0 && (
            <div className="flex items-center gap-1.5 mb-2 flex-wrap">
              {swatches.slice(0, 6).map((c, i) => (
                <span
                  key={`${c.name}-${i}`}
                  title={c.name}
                  className="inline-flex items-center gap-1 text-[11px]"
                  style={{ color: 'var(--cat-muted)' }}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-gray-200 shrink-0"
                    style={{ backgroundColor: c.hex || '#d1d5db' }}
                  />
                  <span className="hidden sm:inline">{c.name}</span>
                </span>
              ))}
              {swatches.length > 6 ? (
                <span className="text-[11px]" style={{ color: 'var(--cat-muted)' }}>
                  +{swatches.length - 6}
                </span>
              ) : null}
            </div>
          )}
          {sizeLabels.length > 0 && (
            <p className="text-[11px] mb-2" style={{ color: 'var(--cat-muted)' }}>
              Tallas: {sizeLabels.slice(0, 8).join(', ')}
              {sizeLabels.length > 8 ? '…' : ''}
            </p>
          )}
          {hasVariants && (
            <p className="text-xs font-medium mb-1" style={{ color: 'var(--cat-muted)' }}>
              Toca Agregar para ver opciones
            </p>
          )}
          {product.description && (
            <p className="text-sm mb-3 line-clamp-2 flex-1" style={{ color: 'var(--cat-muted)' }}>
              {product.description}
            </p>
          )}
          <div className="flex items-center justify-between gap-2 mt-auto pt-2">
            <span className="text-xl font-bold" style={{ color: accent, fontFamily: 'var(--cat-heading-font)' }}>
              S/ {getPrice(product).toFixed(2)}
            </span>
            {!outOfStock && (
              <button
                type="button"
                data-apli-add="1"
                onClick={() => handleAddProduct(product)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white transition"
                style={{
                  display: 'inline-flex',
                  backgroundColor: accent,
                  borderRadius: 'var(--cat-btn-radius)',
                  color:
                    theme.id === 'streetwear-blanco'
                      ? '#fff'
                      : theme.id === 'streetwear' ||
                          theme.id === 'lujo' ||
                          theme.id === 'deportivo' ||
                          theme.id === 'pop' ||
                          isLightBg(accent)
                        ? '#0b0b0b'
                        : '#fff',
                }}
              >
                <Plus className="w-4 h-4" />
                {inCart > 0 ? `(${inCart})` : 'Agregar'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderMenuContent = () => {
    if (filtered.length === 0) {
      return (
        <div className="text-center py-16 text-gray-500">
          <PackageX className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>No hay productos disponibles</p>
          {(activeFacetCount > 0 || search.trim()) && (
            <button
              type="button"
              onClick={() => {
                clearFacets();
                setSearch('');
              }}
              className="mt-4 text-sm font-semibold text-red-600 hover:underline"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      );
    }

    if (style.viewMode === 'list') {
      return (
        <div className="rounded-lg border border-gray-200 overflow-hidden shadow-sm bg-white">
          <table className="w-full text-left">
            <thead>
              <tr className="text-xs font-semibold uppercase tracking-wide border-b bg-gray-50 border-gray-200 text-gray-500">
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3 hidden sm:table-cell">Categoría</th>
                <th className="px-4 py-3">Precio</th>
                <th className="px-4 py-3 text-right">Pedir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map(product => {
                const img = product.images?.[0]?.preview || product.images?.[0]?.url || PLACEHOLDER;
                const outOfStock = !isProductAvailable(product);
                const inCart = productInCartQty(product.id);
                const hasVariants = productNeedsVariantPicker(product);
                return (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setDetailProduct(product)}
                          className="shrink-0 rounded-lg overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                          aria-label={`Ver detalles de ${product.name}`}
                        >
                          <img src={img} alt="" className="w-12 h-12 object-cover" />
                        </button>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate">{product.name}</p>
                          {[product.brand, product.gender, product.age]
                            .map(x => (x || '').trim())
                            .filter(Boolean)
                            .length > 0 && (
                            <p className="text-[11px] text-gray-500 truncate">
                              {[product.brand, product.gender, product.age]
                                .map(x => (x || '').trim())
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                          {product.description && (
                            <p className="text-xs text-gray-500 line-clamp-1">{product.description}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 hidden sm:table-cell">{product.category || '—'}</td>
                    <td className="px-4 py-3 font-bold text-sm" style={{ color: accent }}>
                      S/ {getPrice(product).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!outOfStock ? (
                        <button
                          type="button"
                          onClick={() => handleAddProduct(product)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-white"
                          style={{ backgroundColor: accent }}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {inCart > 0 ? `(${inCart})` : 'Agregar'}
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400 uppercase">Agotado</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }

    if (!style.showCategories) {
      return (
        <div className="space-y-10">
          {grouped.map(([category, items]) => (
            <div key={category} id={categorySlug(category)} className="scroll-mt-20">
              <h2 className="sr-only">{category}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {items.map(renderProductCard)}
              </div>
            </div>
          ))}
        </div>
      );
    }

    return grouped.map(([category, items]) => (
      <div key={category} id={categorySlug(category)} className="mb-16 scroll-mt-20">
        <h2
          className="text-2xl font-bold text-center mb-8"
          style={{ fontFamily: 'var(--cat-heading-font)', color: 'var(--cat-page-fg)' }}
        >
          {category}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map(renderProductCard)}
        </div>
      </div>
    ));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-10 h-10 text-red-600 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6 text-center">
        <PackageX className="w-16 h-16 text-gray-300 mb-4" />
        <p className="text-xl font-bold text-gray-700">{error}</p>
      </div>
    );
  }

    return (
    <div
      className={`min-h-screen catalog-theme catalog-theme--${theme.id}`}
      data-catalog-theme={theme.id}
      style={{
        ...themeVars,
        background: 'var(--cat-page-bg)',
        color: 'var(--cat-page-fg)',
        fontFamily: 'var(--cat-body-font)',
      }}
    >
      {detailProduct && (
        <ProductDetailSheet
          product={detailProduct}
          accentColor={accent}
          inCartQty={productInCartQty(detailProduct.id)}
          available={isProductAvailable(detailProduct)}
          price={getPrice(detailProduct)}
          onClose={() => setDetailProduct(null)}
          onAdd={() => {
            handleAddProduct(detailProduct);
            setDetailProduct(null);
          }}
        />
      )}
      {categoryMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-[80] bg-black/45"
            onClick={() => { setCategoryMenuOpen(false); setMenuPanel('root'); }}
            aria-hidden
          />
          <aside
            className="fixed top-0 left-0 bottom-0 z-[81] w-[min(92vw,340px)] bg-white text-gray-900 shadow-2xl flex flex-col border-r border-gray-100"
            role="dialog"
            aria-label="Menú del catálogo"
          >
            <div className="flex items-center justify-between gap-2 px-4 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2 min-w-0">
                {menuPanel !== 'root' && (
                  <button
                    type="button"
                    onClick={() => setMenuPanel('root')}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg hover:bg-gray-100"
                    aria-label="Volver"
                  >
                    <ChevronLeft className="w-5 h-5 text-gray-700" />
                  </button>
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                    {menuPanel === 'root' ? 'Explorar' : 'Filtrar'}
                  </p>
                  <p className="text-base font-bold truncate text-gray-900">
                    {menuPanel === 'root' && (displayName || 'Menú')}
                    {menuPanel === 'categories' && 'Categorías'}
                    {menuPanel === 'brands' && 'Marcas'}
                    {menuPanel === 'genders' && 'Género'}
                    {menuPanel === 'ages' && 'Edad'}
                    {menuPanel === 'colors' && 'Color'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setCategoryMenuOpen(false); setMenuPanel('root'); }}
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-gray-100 min-h-[40px]"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5 text-gray-700" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto py-1">
              {menuPanel === 'root' && (
                <>
                  <button
                    type="button"
                    onClick={() => goToCategory(null)}
                    className="w-full flex items-center justify-between px-4 py-3.5 text-sm font-semibold min-h-[52px] hover:bg-red-50 border-b border-gray-50"
                  >
                    <span>Todo el catálogo</span>
                  </button>
                  {[
                    { key: 'categories' as const, label: 'Categorías', count: menuCategories.length },
                    { key: 'brands' as const, label: 'Marcas', count: menuBrands.length },
                    { key: 'genders' as const, label: 'Género', count: menuGenders.length },
                    { key: 'ages' as const, label: 'Edad', count: menuAges.length },
                    { key: 'colors' as const, label: 'Color', count: menuColors.length },
                  ].map(item => (
                    <button
                      key={item.key}
                      type="button"
                      disabled={item.count === 0}
                      onClick={() => setMenuPanel(item.key)}
                      className="w-full flex items-center justify-between px-4 py-3.5 text-sm font-medium min-h-[52px] hover:bg-red-50 disabled:opacity-35 disabled:hover:bg-transparent"
                    >
                      <span>{item.label}</span>
                      <span className="inline-flex items-center gap-2 text-gray-400">
                        {item.count > 0 ? <span className="text-xs">{item.count}</span> : null}
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </button>
                  ))}
                </>
              )}

              {menuPanel === 'categories' &&
                menuCategories.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => goToCategory(cat)}
                    className={`w-full flex items-center justify-between px-4 py-3.5 text-sm min-h-[48px] hover:bg-red-50 ${
                      facetFilters.category === cat ? 'text-red-600 font-semibold' : 'text-gray-800'
                    }`}
                  >
                    <span>{cat}</span>
                    <ChevronRight className="w-4 h-4 text-gray-300" />
                  </button>
                ))}

              {menuPanel === 'brands' &&
                (menuBrands.length ? (
                  menuBrands.map(b => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => applyFacet({ brand: b })}
                      className={`w-full text-left px-4 py-3.5 text-sm min-h-[48px] hover:bg-red-50 ${
                        facetFilters.brand === b ? 'text-red-600 font-semibold' : 'text-gray-800'
                      }`}
                    >
                      {b}
                    </button>
                  ))
                ) : (
                  <p className="px-4 py-6 text-sm text-gray-400">Sin marcas registradas en el ERP</p>
                ))}

              {menuPanel === 'genders' &&
                (menuGenders.length ? (
                  menuGenders.map(g => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => applyFacet({ gender: g })}
                      className={`w-full text-left px-4 py-3.5 text-sm min-h-[48px] hover:bg-red-50 ${
                        facetFilters.gender === g ? 'text-red-600 font-semibold' : 'text-gray-800'
                      }`}
                    >
                      {g}
                    </button>
                  ))
                ) : (
                  <p className="px-4 py-6 text-sm text-gray-400">Sin género registrado en el ERP</p>
                ))}

              {menuPanel === 'ages' &&
                (menuAges.length ? (
                  menuAges.map(a => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => applyFacet({ age: a })}
                      className={`w-full text-left px-4 py-3.5 text-sm min-h-[48px] hover:bg-red-50 ${
                        facetFilters.age === a ? 'text-red-600 font-semibold' : 'text-gray-800'
                      }`}
                    >
                      {a}
                    </button>
                  ))
                ) : (
                  <p className="px-4 py-6 text-sm text-gray-400">Sin edad registrada en el ERP</p>
                ))}

              {menuPanel === 'colors' &&
                (menuColorSwatches.length ? (
                  menuColorSwatches.map(c => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => applyFacet({ color: c.name })}
                      className={`w-full flex items-center gap-3 px-4 py-3.5 text-sm min-h-[48px] hover:bg-red-50 ${
                        facetFilters.color === c.name ? 'text-red-600 font-semibold' : 'text-gray-800'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-gray-200 shrink-0"
                        style={{ backgroundColor: c.hex || '#6b7280' }}
                      />
                      {c.name}
                    </button>
                  ))
                ) : (
                  <p className="px-4 py-6 text-sm text-gray-400">Sin colores registrados en el ERP</p>
                ))}
            </nav>
          </aside>
        </>
      )}
      {activePopup &&
        isHorizontalPopup(activePopup) &&
        String(activePopup.position || 'top').toLowerCase() !== 'bottom' && (
          <HorizontalPopupBar popup={activePopup} onClose={dismissActivePopup} />
        )}
      <nav
        className="sticky top-0 z-30 backdrop-blur-sm shadow-sm"
        style={{ background: 'color-mix(in srgb, var(--cat-nav-bg) 95%, transparent)', color: 'var(--cat-nav-fg)' }}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 sm:gap-3 h-14 sm:h-16">
            <div className="flex items-center gap-2 shrink-0 min-w-0 max-w-[28%] sm:max-w-[200px]">
              {brand.iconUrl ? (
                <img src={brand.iconUrl} alt="" className="h-8 w-8 rounded-lg object-cover shrink-0" />
              ) : (
                <UtensilsCrossed className="h-8 w-8 text-red-600 shrink-0" />
              )}
              <span
                className="text-base sm:text-xl font-bold truncate"
                style={{ color: 'var(--cat-nav-fg)' }}
              >
                {displayName}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-stretch rounded-lg border border-gray-200 bg-white overflow-hidden shadow-sm focus-within:ring-2 focus-within:ring-red-500/25">
                <div className="relative flex-1 min-w-0">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Buscar marca, color, etc."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full h-10 pl-8 pr-2 text-sm outline-none bg-transparent"
                  />
                </div>
                <button
                  type="button"
                  className="hidden sm:inline-flex items-center px-4 text-sm font-semibold text-white shrink-0"
                  style={{ backgroundColor: accent }}
                  aria-label="Buscar"
                >
                  Buscar
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative p-2 hover:bg-gray-100 rounded-lg transition shrink-0"
              aria-label="Abrir carrito"
            >
              <ShoppingCart className="h-6 w-6 text-gray-700" />
              {cartCount > 0 && (
                <span className="absolute top-0 right-0 bg-red-600 text-white text-xs font-bold rounded-full min-w-[1.25rem] h-5 px-1 flex items-center justify-center">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </button>

            {client ? (
              <div className="flex items-center gap-1 shrink-0">
                <div className="hidden sm:flex flex-col items-end leading-tight mr-0.5 max-w-[110px]">
                  <span className="text-xs text-gray-400">Cliente</span>
                  <span className="text-sm font-semibold text-gray-900 truncate w-full text-right">{client.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!companyId) return;
                    saveSessionClient(companyId, null);
                    setClient(null);
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                >
                  <LogOut className="h-5 w-5 text-gray-600" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="flex items-center gap-1.5 p-1.5 sm:px-2 sm:py-1.5 hover:bg-gray-100 rounded-lg transition shrink-0"
                aria-label="Iniciar sesión o registrarse"
              >
                <User className="h-6 w-6 text-gray-700 shrink-0" />
                <span className="hidden sm:flex flex-col items-start leading-tight text-left">
                  <span className="text-sm font-semibold text-gray-900">Iniciar sesión</span>
                  <span className="text-[11px] text-gray-500">/ Registrarse</span>
                </span>
              </button>
            )}
          </div>
          <div
            data-apli-facet-row="1"
            className="flex items-center gap-2 overflow-x-auto pb-2.5 -mx-1 px-1 custom-scrollbar border-t border-gray-100 pt-2"
          >
            <button
              type="button"
              onClick={() => openMenu('root')}
              className={`apli-filter-chip shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold border transition whitespace-nowrap ${
                activeFacetCount === 0 ? 'is-active' : ''
              } ${
                activeFacetCount === 0
                  ? darkNavTheme
                    ? 'border-white bg-white text-black'
                    : 'border-gray-900 bg-gray-900 text-white'
                  : darkNavTheme
                    ? 'border-white/80 bg-transparent text-white hover:bg-white/10'
                    : 'border-gray-200 bg-white text-gray-800 hover:border-gray-300'
              }`}
              title="Menú"
              aria-label="Abrir menú Categorías, Marcas, Género, Edad, Color"
            >
              <Menu className="w-4 h-4" />
              Todo
              {activeFacetCount > 0 && (
                <span className="min-w-[1.1rem] h-5 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {activeFacetCount}
                </span>
              )}
            </button>
            {horizontalNavItems.map(item => {
              if (item.type === 'all') return null;
              const isActive =
                item.type === 'panel'
                  ? false
                  : item.type === 'category'
                    ? facetFilters.category === item.value
                    : item.type === 'gender'
                      ? facetFilters.gender === item.value
                      : item.type === 'brand'
                        ? facetFilters.brand === item.value
                        : false;
              const isFacetLink = item.type === 'panel';
              return (
                <button
                  key={`${item.type}-${item.label}`}
                  type="button"
                  onClick={() => {
                    if (item.type === 'panel' && item.panel) {
                      openMenu(item.panel);
                      return;
                    }
                    if (item.type === 'category' && item.value) goToCategory(item.value);
                    if (item.type === 'gender' && item.value) applyFacet({ gender: item.value });
                    if (item.type === 'brand' && item.value) applyFacet({ brand: item.value });
                  }}
                  className={`apli-filter-chip shrink-0 px-3 py-1.5 text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                    isActive ? 'is-active' : ''
                  } ${
                    isFacetLink
                      ? darkNavTheme
                        ? 'rounded-md text-white border border-white/70 hover:bg-white/10'
                        : 'rounded-md text-gray-800 hover:bg-gray-100 border border-transparent'
                      : isActive
                        ? darkNavTheme
                          ? 'rounded-full border border-white bg-white text-black'
                          : 'rounded-full border border-gray-900 bg-gray-900 text-white'
                        : darkNavTheme
                          ? 'rounded-full border border-white/70 bg-transparent text-white hover:bg-white/10'
                          : 'rounded-full border border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <ClientAuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        companyId={companyId || ''}
        accentColor={accent}
        onAuthenticated={setClient}
      />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        {...cartDrawerProps}
        companyId={companyId || ''}
        storeName={displayName}
        accentColor={accent}
        customer={client}
      />

      <ProductVariantPicker
        open={!!variantProduct}
        product={variantProduct}
        accentColor={accent}
        onClose={() => setVariantProduct(null)}
        onConfirm={selections => {
          if (variantProduct) addVariantLinesToCart(variantProduct, selections);
        }}
      />

      {style.showHero && (
      <section
        className="relative h-64 md:h-80 flex items-center justify-center bg-cover bg-center overflow-hidden"
        style={isCatalogBannerVideo(brand.backgroundUrl || '') ? { background: '#0a0a0a' } : heroStyle}
        data-apli-brand-banner="1"
      >
        {isCatalogBannerVideo(brand.backgroundUrl || '') && (
          <video
            key={brand.backgroundUrl}
            className="absolute inset-0 w-full h-full object-cover"
            src={brand.backgroundUrl}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
          />
        )}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: brand.backgroundUrl
              ? 'linear-gradient(to bottom, rgba(0,0,0,.35), rgba(0,0,0,.45))'
              : 'transparent',
          }}
        />
        <div className="relative z-10 text-center px-4">
          <h1
            className="text-4xl md:text-6xl font-bold text-white mb-2 tracking-tight drop-shadow-lg"
            style={{ fontFamily: 'var(--cat-heading-font)' }}
          >
            {displayName}
          </h1>
        </div>
      </section>
      )}

      <section id="catalog-products" className="py-12 md:py-16 scroll-mt-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {(theme.id === 'streetwear' || theme.id === 'streetwear-blanco') && (
            <div data-apli-theme-chrome="streetwear-header" className="mb-6">
              <span className="sw-crown" aria-hidden="true">
                ♛
              </span>
              <h2 className="sw-title">CATÁLOGO</h2>
              <p className="sw-slogan">WALK IN STYLE</p>
            </div>
          )}
          {theme.id === 'industrial' && (
            <div data-apli-theme-chrome="industrial-header" className="mb-6">
              <div className="ind-top">
                <div className="ind-brand-chip">
                  <span className="ind-brand-mark" aria-hidden="true">
                    R
                  </span>
                  <span className="ind-brand-name">{displayName}</span>
                </div>
                <div className="ind-title-block">
                  <h2 className="ind-title">Catálogo de Productos</h2>
                </div>
              </div>
              <div className="ind-ribbon">Productos disponibles en nuestra tienda online.</div>
            </div>
          )}
          {theme.id === 'deportivo' && (
            <div data-apli-theme-chrome="deportivo-header" className="mb-6">
              <div className="dep-banner">
                <div className="dep-stripes" aria-hidden="true" />
                <div className="dep-copy">
                  <span className="dep-kicker">TEAM DROP</span>
                  <h2 className="dep-title">CATÁLOGO</h2>
                  <p className="dep-brand">{displayName}</p>
                </div>
              </div>
            </div>
          )}
          {theme.id === 'lujo' && (
            <div data-apli-theme-chrome="lujo-header" className="mb-6">
              <div className="lux-wrap">
                <div className="lux-rule" aria-hidden="true" />
                <p className="lux-brand">{displayName}</p>
                <h2 className="lux-title">Colección</h2>
                <p className="lux-sub">Edición limitada · selección curada</p>
                <div className="lux-rule" aria-hidden="true" />
              </div>
            </div>
          )}
          {theme.id === 'pop' && (
            <div data-apli-theme-chrome="pop-header" className="mb-6">
              <span className="pop-burst" aria-hidden="true">
                ★
              </span>
              <h2 className="pop-title">¡CATÁLOGO!</h2>
              <p className="pop-sub">NUEVAS PIEZAS · MIRA ESTO</p>
            </div>
          )}
          {theme.id === 'vitrina' && (
            <div data-apli-theme-chrome="vitrina-header" className="mb-6">
              <div className="vit-promo">OFERTAS DE TEMPORADA</div>
              <div className="vit-nav">
                <span className="vit-logo">{displayName}</span>
                <span className="vit-links">Mujer · Hombre · Niños</span>
              </div>
              <h2 className="vit-title">Ofertas</h2>
              <p className="vit-lead">Selección de temporada. Precio en rojo, grilla amplia y fondo blanco.</p>
            </div>
          )}
          {theme.id === 'tinta' && (
            <div data-apli-theme-chrome="tinta-header" className="mb-6">
              <div className="tin-seal" aria-hidden="true">
                印
              </div>
              <div className="tin-text">
                <p className="tin-brand">{displayName}</p>
                <h2 className="tin-title">Catálogo</h2>
                <p className="tin-sub">Selección · temporada</p>
              </div>
            </div>
          )}
          {activeFacetChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-6">
              {activeFacetChips.map(chip => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setFacetFilters(prev => ({ ...prev, [chip.key]: null }))}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-800 shadow-sm hover:border-gray-300"
                >
                  <span className="text-gray-400 font-medium">{chip.label}:</span>
                  {chip.value}
                  <X className="w-3.5 h-3.5 text-gray-400" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearFacets}
                className="text-xs font-semibold text-red-600 hover:underline px-1"
              >
                Limpiar todo
              </button>
            </div>
          )}
          {renderMenuContent()}
          {(theme.id === 'streetwear' || theme.id === 'streetwear-blanco') && (
            <div data-apli-theme-chrome="streetwear-footer">
              <div className="sw-brand">♛ {displayName}</div>
              <div className="sw-sub">WALK IN STYLE</div>
            </div>
          )}
        </div>
      </section>

      {activePopup &&
        isHorizontalPopup(activePopup) &&
        String(activePopup.position || 'top').toLowerCase() === 'bottom' && (
          <HorizontalPopupBar popup={activePopup} onClose={dismissActivePopup} />
        )}

      {activeFloating && <FloatingPopupCard popup={activeFloating} onClose={dismissActiveFloating} />}

      {activeVideo && <VideoPopupCard popup={activeVideo} onClose={dismissActiveVideo} />}

      {activeModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={dismissActiveModal} />
          <div
            className="relative w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
            style={{
              background: activeModal.bg || (activeModal.dark ? '#18181b' : '#ffffff'),
              color: activeModal.color || (activeModal.dark ? '#fff' : '#111'),
            }}
          >
            {activeModal.imageUrl && (
              <img src={activeModal.imageUrl} alt="" className="w-full h-40 object-cover" />
            )}
            <div className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-bold">{activeModal.title}</h3>
                <button
                  type="button"
                  onClick={dismissActiveModal}
                  className="p-1.5 rounded-lg hover:bg-black/10"
                  aria-label="Cerrar popup"
                >
                  <X className="w-5 h-5 opacity-60" />
                </button>
              </div>
              {activeModal.message ? (
                <p className="text-sm leading-relaxed opacity-80">{activeModal.message}</p>
              ) : null}
              {activeModal.showName ? (
                <input
                  type="text"
                  placeholder={activeModal.namePlaceholder || 'Your name'}
                  className="w-full rounded-lg border border-black/10 bg-white/10 px-3 py-2.5 text-sm outline-none"
                />
              ) : null}
              {activeModal.showEmail ? (
                <input
                  type="email"
                  placeholder={activeModal.emailPlaceholder || 'Your email'}
                  className="w-full rounded-lg border border-black/10 bg-white/10 px-3 py-2.5 text-sm outline-none"
                />
              ) : null}
              {activeModal.ctaUrl ? (
                <a
                  href={activeModal.ctaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center rounded-xl py-3 font-semibold text-center"
                  style={{
                    background: activeModal.ctaBg || activeModal.accent || accent,
                    color: activeModal.ctaColor || '#fff',
                  }}
                  onClick={dismissActiveModal}
                >
                  {activeModal.ctaLabel || 'Ver más'}
                </a>
              ) : (
                <button
                  type="button"
                  className="inline-flex w-full items-center justify-center rounded-xl py-3 font-semibold"
                  style={{
                    background: activeModal.ctaBg || activeModal.accent || accent,
                    color: activeModal.ctaColor || '#fff',
                  }}
                  onClick={dismissActiveModal}
                >
                  {activeModal.ctaLabel || 'Ver más'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {activePushBanner && (
        <div className="fixed bottom-4 left-4 right-4 z-[65] flex justify-center pointer-events-none">
          <button
            type="button"
            className="pointer-events-auto w-full max-w-md rounded-2xl bg-white shadow-2xl border border-gray-200 p-4 text-left flex gap-3 items-start"
            onClick={() => {
              if (activePushBanner.url) {
                window.open(activePushBanner.url, '_blank', 'noopener,noreferrer');
              }
              setActivePushBanner(null);
            }}
          >
            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 text-lg">
              🔔
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-gray-900 truncate">{activePushBanner.title}</div>
              <div className="text-sm text-gray-600 line-clamp-2">{activePushBanner.body}</div>
              {activePushBanner.url && (
                <div className="text-xs text-red-600 mt-1 font-medium">Toca para abrir</div>
              )}
            </div>
            <span
              role="button"
              tabIndex={0}
              className="p-1 rounded-lg hover:bg-gray-100 text-gray-400"
              onClick={e => {
                e.stopPropagation();
                setActivePushBanner(null);
              }}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  setActivePushBanner(null);
                }
              }}
              aria-label="Cerrar aviso"
            >
              <X className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
