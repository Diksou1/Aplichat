import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
  RefreshCcw,
  Search,
  Grid,
  List,
  Filter,
  CheckCircle2,
  AlertCircle,
  Loader2,
  PackageX,
  Plus,
  Pencil,
  Trash2,
  UtensilsCrossed,
  Globe,
  ExternalLink,
  Copy,
  Upload,
  Palette,
  ImageIcon,
  CheckSquare,
  Square,
  X,
  Menu,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { API_BASE_URL } from '../constants/api';
import { CANTONADA_CATEGORIES } from '../constants/cantonadaMenu';
import { DEFAULT_CATALOG_STYLE, resolveCatalogBannerStyle, isCatalogBannerVideo, parseThemeId, CatalogThemeId } from '../constants/catalogStyle';
import { CATALOG_THEMES, CatalogThemeTokens } from '../constants/catalogTemplates';
import { getPublicCatalogUrl } from '../constants/catalogPublic';
import { ProductFormModal } from './ProductFormModal';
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
  sizes: any[];
  colors: any[];
  warranty: string;
  brand?: string;
  age?: string;
  gender?: string;
  updated_at: string;
}

interface CatalogProps {
  token: string;
  theme?: 'light' | 'dark';
  activeSlotId?: string;
  companyId?: string;
}

const PLACEHOLDER = 'https://placehold.co/400x300/f3f4f6/9ca3af?text=Sin+imagen';

export const Catalog: React.FC<CatalogProps> = ({ token, theme = 'dark', activeSlotId, companyId }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [brandName, setBrandName] = useState('');
  const [brandIconUrl, setBrandIconUrl] = useState('');
  const [brandBackgroundUrl, setBrandBackgroundUrl] = useState('');
  const [editingBrandName, setEditingBrandName] = useState(false);
  const [brandDraft, setBrandDraft] = useState('');
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [uploadingBackground, setUploadingBackground] = useState(false);
  const [backgroundPickerOpen, setBackgroundPickerOpen] = useState(false);
  const [applyingTemplate, setApplyingTemplate] = useState(false);
  const [catalogThemeId, setCatalogThemeId] = useState<CatalogThemeId>(() => {
    try {
      const pinned = window.localStorage.getItem('apli_catalog_theme_id');
      return pinned ? parseThemeId(pinned) : 'classic';
    } catch {
      return 'classic';
    }
  });
  const [previewThemeId, setPreviewThemeId] = useState<CatalogThemeId | null>(() => {
    try {
      const pinned = window.localStorage.getItem('apli_catalog_theme_id');
      return pinned ? parseThemeId(pinned) : null;
    } catch {
      return null;
    }
  });
  const [publishing, setPublishing] = useState(false);
  const [savingStyle, setSavingStyle] = useState(false);
  const [styleSaved, setStyleSaved] = useState(true);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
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
  const iconInputRef = useRef<HTMLInputElement>(null);
  const backgroundInputRef = useRef<HTMLInputElement>(null);
  const themeFileInputRef = useRef<HTMLInputElement>(null);
  const catalogScrollRef = useRef<HTMLDivElement>(null);
  const pendingScrollCategory = useRef<string | null>(null);

  const isDark = theme === 'dark';

  const apiHeaders = {
    Authorization: `Bearer ${token}`,
    'x-slot-id': activeSlotId || 'slot-1',
  };

  const jsonHeaders = {
    ...apiHeaders,
    'Content-Type': 'application/json',
  };

  const fetchBrand = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/catalog/brand`, { headers: apiHeaders });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setBrandName(data.data.name || '');
        setBrandIconUrl(data.data.iconUrl || '');
        setBrandBackgroundUrl(data.data.backgroundUrl || '');
      }
    } catch (e) {
      console.error('Error fetching catalog brand:', e);
    }
  };

  const fetchStyle = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/catalog/style`, { headers: apiHeaders });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setViewMode(data.data.viewMode === 'list' ? 'list' : 'grid');
        const fromApi = parseThemeId(data.data.themeId);
        let pinnedId = '';
        try {
          pinnedId = String(window.localStorage.getItem('apli_catalog_theme_id') || '');
        } catch {
          pinnedId = '';
        }
        const nextId =
          pinnedId && pinnedId !== 'classic' && fromApi === 'classic'
            ? parseThemeId(pinnedId)
            : fromApi;
        setCatalogThemeId(nextId);
        setPreviewThemeId(nextId);
        try {
          window.localStorage.setItem('apli_catalog_theme_id', nextId);
        } catch {
          /* ignore */
        }
        setStyleSaved(true);
      }
    } catch (e) {
      console.error('Error fetching catalog style:', e);
    }
  };

  const handleSaveStyle = async () => {
    setSavingStyle(true);
    setMessage(null);
    try {
      const theme = CATALOG_THEMES.find((t) => t.id === catalogThemeId) || CATALOG_THEMES[0];
      const res = await fetch(`${API_BASE_URL}/catalog/style`, {
        method: 'PUT',
        headers: jsonHeaders,
        body: JSON.stringify({
          viewMode,
          showHero: true,
          showCategories: true,
          accentColor: theme.accentColor || DEFAULT_CATALOG_STYLE.accentColor,
          themeId: catalogThemeId,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setStyleSaved(true);
        setHasUnpublishedChanges(true);
        setMessage({
          type: 'success',
          text: 'Estilo guardado. Pulsa "Publicar" para que tus clientes lo vean.',
        });
      } else {
        setMessage({ type: 'error', text: data.error || 'Error al guardar estilo' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Error de red al guardar estilo' });
    } finally {
      setSavingStyle(false);
    }
  };

  const fetchPublishStatus = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/catalog/publish-status`, { headers: apiHeaders });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setPublishedAt(data.data.publishedAt || null);
        setHasUnpublishedChanges(!!data.data.hasUnpublishedChanges);
      }
    } catch (e) {
      console.error('Error fetching publish status:', e);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    setMessage(null);
    try {
      const res = await fetch(`${API_BASE_URL}/catalog/publish`, {
        method: 'POST',
        headers: apiHeaders,
      });
      const data = await res.json();
      if (data.success) {
        setPublishedAt(data.data.publishedAt);
        setHasUnpublishedChanges(false);
        setMessage({
          type: 'success',
          text: `Publicado (${data.data.productCount} productos). Ya visible en tu enlace público.`,
        });
      } else {
        setMessage({ type: 'error', text: data.error || 'Error al publicar' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Error de red al publicar' });
    } finally {
      setPublishing(false);
    }
  };

  const formatPublishedAt = (iso: string | null) => {
    if (!iso) return 'Nunca publicado';
    try {
      return new Date(iso).toLocaleString('es-PE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const saveBrand = async (patch: { name?: string; iconUrl?: string; backgroundUrl?: string }) => {
    try {
      await fetch(`${API_BASE_URL}/catalog/brand`, {
        method: 'PUT',
        headers: jsonHeaders,
        body: JSON.stringify(patch),
      });
      setHasUnpublishedChanges(true);
    } catch (e) {
      console.error('Error saving catalog brand:', e);
    }
  };

  const handleBrandNameSave = () => {
    const name = brandDraft.trim();
    setBrandName(name);
    setEditingBrandName(false);
    saveBrand({ name });
  };

  const handleIconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingIcon(true);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`${API_BASE_URL}/catalog/upload-image`, {
        method: 'POST',
        headers: apiHeaders,
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.error || data.details || 'Error al subir icono' });
        return;
      }
      const previewUrl = data.url || '';
      const stored = data.media_path || previewUrl;
      if (stored) {
        setBrandIconUrl(previewUrl || stored);
        await saveBrand({ iconUrl: stored });
        setHasUnpublishedChanges(true);
        setMessage({ type: 'success', text: 'Icono actualizado. Pulsa "Publicar" para aplicarlo en la web.' });
      }
    } catch (e) {
      console.error('Error uploading brand icon:', e);
      setMessage({ type: 'error', text: 'Error al subir icono' });
    } finally {
      setUploadingIcon(false);
      e.target.value = '';
    }
  };

  const handleBackgroundUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(file.name);
    if (!isImage && !isVideo) {
      setMessage({ type: 'error', text: 'Selecciona una imagen (JPG, PNG, WebP…) o un video corto (MP4, WebM…)' });
      e.target.value = '';
      return;
    }
    if (isVideo) {
      if (file.size > 40 * 1024 * 1024) {
        setMessage({ type: 'error', text: 'El video supera 40 MB. Usa un clip más corto.' });
        e.target.value = '';
        return;
      }
      try {
        const duration = await new Promise<number>((resolve, reject) => {
          const v = document.createElement('video');
          v.preload = 'metadata';
          v.onloadedmetadata = () => {
            const d = v.duration;
            URL.revokeObjectURL(v.src);
            resolve(d);
          };
          v.onerror = () => reject(new Error('No se pudo leer el video'));
          v.src = URL.createObjectURL(file);
        });
        if (!Number.isFinite(duration) || duration > 45) {
          setMessage({ type: 'error', text: 'El video debe durar máximo 45 segundos.' });
          e.target.value = '';
          return;
        }
      } catch {
        setMessage({ type: 'error', text: 'No se pudo validar el video. Prueba otro archivo MP4/WebM.' });
        e.target.value = '';
        return;
      }
    }
    setUploadingBackground(true);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`${API_BASE_URL}/catalog/upload-image`, {
        method: 'POST',
        headers: apiHeaders,
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.error || data.details || 'Error al subir archivo' });
        return;
      }
      const previewUrl = data.url || '';
      const stored = data.media_path || previewUrl;
      if (stored) {
        setBrandBackgroundUrl(previewUrl || stored);
        await saveBrand({ backgroundUrl: stored });
        setHasUnpublishedChanges(true);
        setBackgroundPickerOpen(false);
        setMessage({
          type: 'success',
          text: isVideo
            ? 'Video de fondo actualizado. Pulsa "Publicar" para que lo vean tus clientes.'
            : 'Imagen de fondo actualizada. Pulsa "Publicar" para que la vean tus clientes.',
        });
      } else {
        setMessage({ type: 'error', text: 'No se recibió URL del archivo' });
      }
    } catch (err) {
      console.error('Error uploading background:', err);
      setMessage({ type: 'error', text: 'Error al subir imagen o video de fondo' });
    } finally {
      setUploadingBackground(false);
      e.target.value = '';
    }
  };

  const applyCatalogTheme = async (tpl: CatalogThemeTokens, customTheme?: Record<string, string> | null) => {
    setApplyingTemplate(true);
    setMessage(null);
    try {
      const nextId = customTheme ? ('custom' as CatalogThemeId) : tpl.id;
      setCatalogThemeId(nextId);
      setPreviewThemeId(nextId);
      try {
        window.localStorage.setItem('apli_catalog_theme_id', nextId);
        window.localStorage.setItem(
          'apli_catalog_theme_name',
          String(customTheme?.name || tpl.name || nextId)
        );
        window.localStorage.setItem(
          'apli_catalog_theme_pin_v1',
          JSON.stringify({
            id: nextId,
            name: customTheme?.name || tpl.name || nextId,
            accentColor: customTheme?.accentColor || tpl.accentColor || '',
            custom: customTheme || null,
            pinnedAt: Date.now(),
          })
        );
      } catch {
        /* ignore */
      }
      const res = await fetch(`${API_BASE_URL}/catalog/style`, {
        method: 'PUT',
        headers: jsonHeaders,
        body: JSON.stringify({
          viewMode,
          showHero: true,
          showCategories: true,
          accentColor: (customTheme?.accentColor || tpl.accentColor) || DEFAULT_CATALOG_STYLE.accentColor,
          themeId: nextId,
          customTheme: customTheme || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.error || 'No se pudo aplicar el tema' });
        return;
      }
      setStyleSaved(true);
      setHasUnpublishedChanges(true);
      setBackgroundPickerOpen(false);
      setMessage({
        type: 'success',
        text: `Tema "${customTheme?.name || tpl.name}" fijado. Se mantendrá seleccionado.`,
      });
    } catch (err) {
      console.error('Error applying catalog theme:', err);
      setMessage({ type: 'error', text: 'No se pudo aplicar el tema' });
    } finally {
      setApplyingTemplate(false);
    }
  };

  const handleThemeJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setApplyingTemplate(true);
    setMessage(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, string>;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('JSON inválido');
      }
      if (!parsed.pageBg && !parsed.accentColor && !parsed.cardBg) {
        throw new Error('El JSON debe incluir al menos pageBg, accentColor o cardBg');
      }
      await applyCatalogTheme(CATALOG_THEMES[0], {
        name: parsed.name || file.name.replace(/\.json$/i, ''),
        description: parsed.description || 'Tema personalizado',
        preview: parsed.preview || parsed.pageBg || '#f3f4f6',
        accentColor: parsed.accentColor || '#dc2626',
        pageBg: parsed.pageBg || '#f9fafb',
        pageFg: parsed.pageFg || '#111827',
        mutedFg: parsed.mutedFg || '#6b7280',
        cardBg: parsed.cardBg || '#ffffff',
        cardBorder: parsed.cardBorder || '1px solid #e5e7eb',
        cardRadius: parsed.cardRadius || '12px',
        cardShadow: parsed.cardShadow || '0 4px 14px rgba(0,0,0,.08)',
        navBg: parsed.navBg || '#ffffff',
        navFg: parsed.navFg || '#111827',
        headingFont: parsed.headingFont || 'system-ui, sans-serif',
        bodyFont: parsed.bodyFont || 'system-ui, sans-serif',
        buttonRadius: parsed.buttonRadius || '9999px',
        productImageRadius: parsed.productImageRadius || '0px',
        heroOverlay: parsed.heroOverlay || 'rgba(0,0,0,.4)',
        chipBg: parsed.chipBg || '#ffffff',
        chipFg: parsed.chipFg || '#374151',
      });
    } catch (err: any) {
      console.error('Error uploading theme json:', err);
      setMessage({ type: 'error', text: err?.message || 'No se pudo leer el JSON del tema' });
      setApplyingTemplate(false);
    } finally {
      e.target.value = '';
    }
  };

  const openBackgroundPicker = () => setBackgroundPickerOpen(true);

  const displayBackground = brandBackgroundUrl || '';
  const bannerIsVideo = isCatalogBannerVideo(displayBackground);
  const bannerLayerStyle = resolveCatalogBannerStyle(displayBackground);

  const publicPageUrl = companyId ? getPublicCatalogUrl(companyId) : '';

  const copyPublicLink = () => {
    if (!publicPageUrl) return;
    navigator.clipboard.writeText(publicPageUrl).then(() => {
      setMessage({ type: 'success', text: 'Enlace copiado — compártelo con tus clientes' });
    });
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/catalog`, { headers: apiHeaders });
      const data = await response.json();
      if (data.success) setProducts(data.data);
    } catch (error) {
      console.error('Error fetching catalog:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setMessage(null);
    try {
      const response = await fetch(`${API_BASE_URL}/catalog/sync`, {
        method: 'POST',
        headers: apiHeaders,
      });
      const data = await response.json();
      if (data.success) {
        setMessage({
          type: 'success',
          text: data.message || `${data.count} productos sincronizados desde el ERP`,
        });
        fetchProducts();
        setHasUnpublishedChanges(true);
      } else {
        setMessage({
          type: 'error',
          text: data.error || 'Error al sincronizar con el ERP',
        });
      }
    } catch {
      setMessage({ type: 'error', text: 'Error de red al sincronizar' });
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchBrand();
    fetchStyle();
    fetchPublishStatus();
  }, []);

  useEffect(() => {
    const onPinned = (ev: Event) => {
      const detail = (ev as CustomEvent<{ themeId?: string }>).detail;
      const next = parseThemeId(detail?.themeId);
      setCatalogThemeId(next);
      setPreviewThemeId(next);
      setStyleSaved(true);
    };
    window.addEventListener('apli_catalog_theme_pinned', onPinned as EventListener);
    return () => window.removeEventListener('apli_catalog_theme_pinned', onPinned as EventListener);
  }, []);

  const openNewProduct = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!confirm(`¿Eliminar "${product.name}"?`)) return;
    try {
      const response = await fetch(`${API_BASE_URL}/catalog/${product.id}`, {
        method: 'DELETE',
        headers: apiHeaders,
      });
      const data = await response.json();
      if (data.success) {
        setMessage({ type: 'success', text: 'Producto eliminado' });
        setSelectedIds(prev => {
          const next = new Set(prev);
          next.delete(product.id);
          return next;
        });
        fetchProducts();
        setHasUnpublishedChanges(true);
      } else {
        setMessage({ type: 'error', text: data.error || 'Error al eliminar' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Error de red al eliminar' });
    }
  };

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds(new Set());
  };

  const toggleSelectProduct = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const uniqueSorted = (values: string[]) =>
    [...new Set(values.map(v => v.trim()).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'es', { sensitivity: 'base' })
    );

  const categories = uniqueSorted(products.map(p => p.category || ''));
  const menuBrands = useMemo(() => uniqueSorted(products.map(p => p.brand || '')), [products]);
  const menuGenders = useMemo(() => uniqueSorted(products.map(p => p.gender || '')), [products]);
  const menuAges = useMemo(() => uniqueSorted(products.map(p => p.age || '')), [products]);
  const menuColors = useMemo(() => {
    const all: string[] = [];
    products.forEach(p => all.push(...attributeLabels(p.colors)));
    return uniqueSorted(all);
  }, [products]);

  const filteredProducts = products.filter(p => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.description && p.description.toLowerCase().includes(q)) ||
      (p.brand && p.brand.toLowerCase().includes(q)) ||
      (p.gender && p.gender.toLowerCase().includes(q)) ||
      (p.age && p.age.toLowerCase().includes(q)) ||
      attributeLabels(p.colors).some(c => c.toLowerCase().includes(q)) ||
      (p.category && p.category.toLowerCase().includes(q));
    if (!matchSearch) return false;
    if (facetFilters.category && (p.category || '').trim() !== facetFilters.category) return false;
    if (facetFilters.brand && (p.brand || '').trim() !== facetFilters.brand) return false;
    if (facetFilters.gender && (p.gender || '').trim() !== facetFilters.gender) return false;
    if (facetFilters.age && (p.age || '').trim() !== facetFilters.age) return false;
    if (facetFilters.color) {
      const colors = attributeLabels(p.colors).map(c => c.toLowerCase());
      if (!colors.includes(facetFilters.color.toLowerCase())) return false;
    }
    // legacy category chip still works if set without facet
    if (selectedCategory && !facetFilters.category && p.category !== selectedCategory) return false;
    return true;
  });

  const activeFacetCount = [
    facetFilters.category,
    facetFilters.brand,
    facetFilters.gender,
    facetFilters.age,
    facetFilters.color,
  ].filter(Boolean).length;

  const allFilteredSelected =
    filteredProducts.length > 0 && filteredProducts.every(p => selectedIds.has(p.id));

  const categorySlug = (name: string) =>
    `cat-${encodeURIComponent(name.trim().toLowerCase())}`;

  const openMenu = (panel: typeof menuPanel = 'root') => {
    setMenuPanel(panel);
    setCategoryMenuOpen(true);
  };

  const clearFacets = () => {
    setFacetFilters({ category: null, brand: null, gender: null, age: null, color: null });
    setSelectedCategory(null);
    pendingScrollCategory.current = null;
  };

  const applyFacet = (
    patch: Partial<typeof facetFilters>,
    scrollToCategory?: string | null
  ) => {
    setFacetFilters(prev => ({ ...prev, ...patch }));
    if (patch.category !== undefined) setSelectedCategory(patch.category);
    setCategoryMenuOpen(false);
    setMenuPanel('root');
    if (scrollToCategory) {
      pendingScrollCategory.current = scrollToCategory;
      setScrollTick(t => t + 1);
    } else {
      catalogScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const goToCategory = (cat: string | null) => {
    if (!cat) {
      clearFacets();
      setCategoryMenuOpen(false);
      catalogScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    applyFacet({ category: cat }, cat);
  };

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredProducts.forEach(p => next.delete(p.id));
        return next;
      });
      return;
    }
    setSelectedIds(prev => {
      const next = new Set(prev);
      filteredProducts.forEach(p => next.add(p.id));
      return next;
    });
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    if (!confirm(`¿Eliminar ${ids.length} producto${ids.length === 1 ? '' : 's'}? Esta acción no se puede deshacer.`)) {
      return;
    }
    setBulkDeleting(true);
    let ok = 0;
    let fail = 0;
    try {
      for (const id of ids) {
        try {
          const response = await fetch(`${API_BASE_URL}/catalog/${id}`, {
            method: 'DELETE',
            headers: apiHeaders,
          });
          const data = await response.json();
          if (data.success) ok += 1;
          else fail += 1;
        } catch {
          fail += 1;
        }
      }
      if (ok > 0) {
        setHasUnpublishedChanges(true);
        await fetchProducts();
      }
      if (fail === 0) {
        setMessage({ type: 'success', text: `${ok} producto${ok === 1 ? '' : 's'} eliminado${ok === 1 ? '' : 's'}` });
      } else {
        setMessage({
          type: 'error',
          text: `Eliminados: ${ok}. Fallaron: ${fail}.`,
        });
      }
      exitSelectMode();
    } finally {
      setBulkDeleting(false);
    }
  };

  const groupedProducts = useMemo(() => {
    const groups: Record<string, Product[]> = {};
    filteredProducts.forEach(p => {
      const cat = p.category?.trim() || 'General';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(p);
    });
    const knownOrder = CANTONADA_CATEGORIES.map(c => c.name);
    const extra = Object.keys(groups).filter(k => !knownOrder.includes(k)).sort();
    const order = [...knownOrder, ...extra];
    return order.filter(cat => groups[cat]?.length).map(cat => [cat, groups[cat]!] as const);
  }, [filteredProducts]);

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
  }, [loading, groupedProducts, viewMode, scrollTick]);

  const toNum = (v: unknown): number => {
    const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
    return Number.isFinite(n) ? n : 0;
  };

  const getPrice = (product: Product) => {
    if (product.variations?.length > 0) {
      const v = product.variations[0];
      return toNum(v.precioVenta ?? v.precioUnitario ?? product.price);
    }
    return toNum(product.price);
  };

  const formatPrice = (n: unknown) => toNum(n).toFixed(2);

  const MenuCard = ({
    name,
    description,
    price,
    image,
    onEdit,
    onDelete,
    preview,
    selectMode: cardSelectMode,
    selected,
    onToggleSelect,
    brand,
    age,
    gender,
    colors,
    sizes,
  }: {
    name: string;
    description: string;
    price: number | string;
    image: string;
    onEdit?: () => void;
    onDelete?: () => void;
    preview?: boolean;
    selectMode?: boolean;
    selected?: boolean;
    onToggleSelect?: () => void;
    brand?: string;
    age?: string;
    gender?: string;
    colors?: any[];
    sizes?: any[];
  }) => {
    const brandLabel = (brand || '').trim();
    const genderAge = [gender, age].map(x => (x || '').trim()).filter(Boolean).join(' · ');
    const swatches = colorSwatches(colors);
    const sizeLabels = attributeLabels(sizes);
    return (
    <div
      className={`bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition relative ${
        preview ? 'ring-2 ring-red-200' : ''
      } ${selected ? 'ring-2 ring-red-500' : ''}`}
      onClick={cardSelectMode ? onToggleSelect : undefined}
      role={cardSelectMode ? 'button' : undefined}
      tabIndex={cardSelectMode ? 0 : undefined}
      onKeyDown={
        cardSelectMode
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggleSelect?.();
              }
            }
          : undefined
      }
    >
      <div className="relative group">
        <img src={image} alt={name} className="w-full h-40 sm:h-48 object-cover pointer-events-none" />
        {cardSelectMode ? (
          <div className="absolute top-2 left-2 z-10">
            <span
              className={`inline-flex items-center justify-center w-11 h-11 rounded-full shadow-md ${
                selected ? 'bg-red-600 text-white' : 'bg-white/95 text-gray-500'
              }`}
              aria-hidden
            >
              {selected ? <CheckSquare className="w-6 h-6" /> : <Square className="w-6 h-6" />}
            </span>
          </div>
        ) : (
          !preview && onEdit && onDelete && (
            <div className="absolute top-2 right-2 flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
              <button type="button" onClick={(e) => { e.stopPropagation(); onEdit(); }} className="p-2.5 bg-white rounded-lg shadow hover:bg-red-50 text-gray-700" title="Editar">
                <Pencil className="w-4 h-4" />
              </button>
              <button type="button" onClick={(e) => { e.stopPropagation(); onDelete(); }} className="p-2.5 bg-white rounded-lg shadow hover:bg-red-50 text-red-600" title="Eliminar">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )
        )}
      </div>
      <div className="p-3 sm:p-4">
        {brandLabel ? (
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500 mb-0.5">{brandLabel}</p>
        ) : null}
        <h4 className="font-semibold text-base sm:text-lg text-gray-900 mb-1 sm:mb-2 line-clamp-2">{name}</h4>
        {genderAge ? <p className="text-xs text-gray-500 mb-1">{genderAge}</p> : null}
        {swatches.length > 0 && (
          <div className="flex items-center gap-1 mb-2 flex-wrap">
            {swatches.slice(0, 5).map((c, i) => (
              <span
                key={`${c.name}-${i}`}
                title={c.name}
                className="w-3.5 h-3.5 rounded-full border border-gray-200"
                style={{ backgroundColor: c.hex || '#d1d5db' }}
              />
            ))}
          </div>
        )}
        {sizeLabels.length > 0 ? (
          <p className="text-[11px] text-gray-500 mb-2">Tallas: {sizeLabels.slice(0, 6).join(', ')}</p>
        ) : null}
        {description ? (
          <p className="text-gray-600 text-sm mb-3 line-clamp-2">{description}</p>
        ) : null}
        <div className="flex justify-between items-center gap-2">
          <span className="text-lg sm:text-xl font-bold text-red-600 shrink-0">S/ {formatPrice(price)}</span>
          {!preview && !cardSelectMode && onEdit && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onEdit(); }}
              className="bg-red-600 text-white px-4 py-2.5 rounded-lg hover:bg-red-700 transition text-sm font-semibold min-h-[40px]"
            >
              Editar
            </button>
          )}
        </div>
      </div>
    </div>
    );
  };

  const ProductCard = ({ product }: { product: Product }) => {
    const mainImage = product.images?.[0]?.preview || product.images?.[0]?.url || PLACEHOLDER;
    const selected = selectedIds.has(product.id);
    return (
      <MenuCard
        name={product.name}
        description={product.description || ''}
        price={getPrice(product)}
        image={mainImage}
        onEdit={() => openEditProduct(product)}
        onDelete={() => handleDeleteProduct(product)}
        selectMode={selectMode}
        selected={selected}
        onToggleSelect={() => toggleSelectProduct(product.id)}
        brand={product.brand}
        age={product.age}
        gender={product.gender}
        colors={product.colors}
        sizes={product.sizes}
      />
    );
  };

  return (
    <div
      ref={catalogScrollRef}
      className={`relative h-full w-full overflow-y-auto overflow-x-hidden custom-scrollbar ${selectMode ? 'pb-36' : 'pb-20'} md:pb-0 ${isDark ? 'bg-[#111] text-white' : 'bg-gray-50 text-gray-900'}`}
    >
      {categoryMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-[170] bg-black/50"
            onClick={() => {
              setCategoryMenuOpen(false);
              setMenuPanel('root');
            }}
            aria-hidden
          />
          <aside
            className="fixed top-0 left-0 bottom-0 z-[171] w-[min(90vw,320px)] shadow-2xl flex flex-col bg-[#111] text-white"
            role="dialog"
            aria-label="Menú Categorías, Marcas, Género, Edad, Color"
          >
            <div className="flex items-center gap-2 px-3 py-3 border-b border-white/10">
              {menuPanel !== 'root' && (
                <button
                  type="button"
                  onClick={() => setMenuPanel('root')}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-white/10 min-h-[40px]"
                  aria-label="Volver"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-white/45">
                  {menuPanel === 'root' ? 'Explorar' : 'Filtrar / editar'}
                </p>
                <p className="text-base font-bold truncate">
                  {menuPanel === 'root' && (brandName || 'Menú')}
                  {menuPanel === 'categories' && 'Categorías'}
                  {menuPanel === 'brands' && 'Marcas'}
                  {menuPanel === 'genders' && 'Género'}
                  {menuPanel === 'ages' && 'Edad'}
                  {menuPanel === 'colors' && 'Color'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCategoryMenuOpen(false);
                  setMenuPanel('root');
                }}
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-white/10 min-h-[40px]"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="px-4 py-2 text-[11px] text-white/50 border-b border-white/5">
              Filtra el listado. Para editar marca/género/edad/color, abre un producto.
            </p>
            <nav className="flex-1 overflow-y-auto py-1">
              {menuPanel === 'root' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      clearFacets();
                      setCategoryMenuOpen(false);
                      catalogScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full text-left px-4 py-3.5 text-sm font-semibold min-h-[48px] border-b border-white/5 hover:bg-white/5"
                  >
                    Todo el catálogo
                  </button>
                  {[
                    { key: 'categories' as const, label: 'Categorías', count: categories.length },
                    { key: 'brands' as const, label: 'Marcas', count: menuBrands.length },
                    { key: 'genders' as const, label: 'Género', count: menuGenders.length },
                    { key: 'ages' as const, label: 'Edad', count: menuAges.length },
                    { key: 'colors' as const, label: 'Color', count: menuColors.length },
                  ].map(item => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setMenuPanel(item.key)}
                      className="w-full flex items-center justify-between px-4 py-3.5 text-sm font-medium min-h-[52px] hover:bg-white/5"
                    >
                      <span>{item.label}</span>
                      <span className="inline-flex items-center gap-2 text-white/40">
                        {item.count > 0 ? <span className="text-xs">{item.count}</span> : null}
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </button>
                  ))}
                </>
              )}

              {menuPanel === 'categories' &&
                (categories.length ? (
                  categories.map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => goToCategory(cat)}
                      className={`w-full flex items-center justify-between px-4 py-3.5 text-sm min-h-[48px] hover:bg-white/5 ${
                        facetFilters.category === cat ? 'text-red-400 font-semibold' : ''
                      }`}
                    >
                      <span>{cat}</span>
                      <ChevronRight className="w-4 h-4 text-white/30" />
                    </button>
                  ))
                ) : (
                  <p className="px-4 py-6 text-sm text-white/50">Sin categorías. Créalas al editar productos.</p>
                ))}

              {menuPanel === 'brands' &&
                (menuBrands.length ? (
                  menuBrands.map(b => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => applyFacet({ brand: b })}
                      className={`w-full text-left px-4 py-3.5 text-sm min-h-[48px] hover:bg-white/5 ${
                        facetFilters.brand === b ? 'text-red-400 font-semibold' : ''
                      }`}
                    >
                      {b}
                    </button>
                  ))
                ) : (
                  <p className="px-4 py-6 text-sm text-white/50">
                    Sin marcas. Edita un producto y rellena el campo Marca.
                  </p>
                ))}

              {menuPanel === 'genders' &&
                (menuGenders.length ? (
                  menuGenders.map(g => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => applyFacet({ gender: g })}
                      className={`w-full text-left px-4 py-3.5 text-sm min-h-[48px] hover:bg-white/5 ${
                        facetFilters.gender === g ? 'text-red-400 font-semibold' : ''
                      }`}
                    >
                      {g}
                    </button>
                  ))
                ) : (
                  <p className="px-4 py-6 text-sm text-white/50">
                    Sin género. Edita un producto y rellena Género.
                  </p>
                ))}

              {menuPanel === 'ages' &&
                (menuAges.length ? (
                  menuAges.map(a => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => applyFacet({ age: a })}
                      className={`w-full text-left px-4 py-3.5 text-sm min-h-[48px] hover:bg-white/5 ${
                        facetFilters.age === a ? 'text-red-400 font-semibold' : ''
                      }`}
                    >
                      {a}
                    </button>
                  ))
                ) : (
                  <p className="px-4 py-6 text-sm text-white/50">
                    Sin edad. Edita un producto y rellena Edad.
                  </p>
                ))}

              {menuPanel === 'colors' &&
                (menuColors.length ? (
                  menuColors.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => applyFacet({ color: c })}
                      className={`w-full text-left px-4 py-3.5 text-sm min-h-[48px] hover:bg-white/5 ${
                        facetFilters.color === c ? 'text-red-400 font-semibold' : ''
                      }`}
                    >
                      {c}
                    </button>
                  ))
                ) : (
                  <p className="px-4 py-6 text-sm text-white/50">
                    Sin colores. Edita un producto y rellena Color.
                  </p>
                ))}
            </nav>
          </aside>
        </>
      )}

      {/* Header + banner + búsqueda (scrollean junto con productos) */}
      <div className={`px-3 sm:px-4 md:px-8 py-4 sm:py-6 md:py-8 border-b ${isDark ? 'border-white/10 bg-[#0f0f0f]' : 'border-gray-200 bg-white'}`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="flex items-center justify-start gap-2 sm:gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => openMenu('root')}
              className={`inline-flex items-center justify-center gap-1 px-2.5 h-11 rounded-xl shrink-0 border min-h-[44px] ${
                isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-white border-gray-200 text-gray-800 shadow-sm'
              }`}
              title="Categorías, Marcas, Género, Edad, Color"
              aria-label="Abrir menú Categorías, Marcas, Género, Edad, Color"
            >
              <Menu className="w-5 h-5" />
              <span className="hidden sm:inline text-xs font-semibold">Todo</span>
              {activeFacetCount > 0 && (
                <span className="min-w-[1.1rem] h-5 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {activeFacetCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => iconInputRef.current?.click()}
              disabled={uploadingIcon}
              title="Cambiar icono"
              className="relative group shrink-0 p-1 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {uploadingIcon ? (
                <Loader2 className="h-8 w-8 text-red-600 animate-spin" />
              ) : brandIconUrl ? (
                <img src={brandIconUrl} alt="" className="h-8 w-8 rounded-lg object-cover" />
              ) : (
                <UtensilsCrossed className="h-8 w-8 text-red-600" />
              )}
              <span className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow opacity-0 group-hover:opacity-100 transition-opacity">
                <Pencil className="w-3 h-3 text-gray-500" />
              </span>
            </button>
            <input ref={iconInputRef} type="file" accept="image/*" className="hidden" onChange={handleIconUpload} />
            {editingBrandName ? (
              <input
                autoFocus
                value={brandDraft}
                onChange={e => setBrandDraft(e.target.value)}
                onBlur={handleBrandNameSave}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleBrandNameSave();
                  if (e.key === 'Escape') setEditingBrandName(false);
                }}
                placeholder="Ej: Mi negocio"
                className="text-xl sm:text-2xl font-bold text-gray-900 border-b-2 border-red-500 outline-none bg-transparent min-w-0 w-full max-w-[220px] sm:max-w-none sm:min-w-[180px]"
              />
            ) : (
              <button
                type="button"
                onClick={() => { setBrandDraft(brandName); setEditingBrandName(true); }}
                className="flex items-center gap-2 group text-left min-w-0"
                title="Clic para editar nombre"
              >
                <span className="text-xl sm:text-2xl font-bold text-gray-900 truncate">
                  {brandName || 'Mi Catálogo'}
                </span>
                <Pencil className="w-4 h-4 text-gray-400 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 md:flex md:flex-wrap items-center justify-stretch md:justify-end gap-2 sm:gap-3 shrink-0 w-full md:w-auto">
            <button
              onClick={openNewProduct}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-full font-medium border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 shadow-sm text-sm min-h-[44px]"
            >
              Nuevo Producto
            </button>
            <button
              onClick={handleSync}
              disabled={syncing}
              className={`inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-full font-medium border transition text-sm min-h-[44px] ${
                syncing ? 'opacity-50 cursor-not-allowed' : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50 shadow-sm'
              }`}
            >
              <RefreshCcw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Sincronizando...' : 'Sincronizar ERP'}
            </button>
          </div>
        </div>

        {/* Banner con imagen o video de fondo */}
        <div className="relative w-full h-36 sm:h-44 md:h-52 rounded-xl overflow-hidden mb-4 sm:mb-6 group">
          {bannerIsVideo ? (
            <video
              key={displayBackground}
              className="absolute inset-0 w-full h-full object-cover"
              src={displayBackground}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
            />
          ) : (
            <div
              className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
              style={bannerLayerStyle}
            />
          )}
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative z-10 flex flex-col items-center justify-center h-full text-center px-4 pointer-events-none">
            {uploadingBackground ? (
              <Loader2 className="w-8 h-8 text-white animate-spin" />
            ) : (
              <h1 className="text-2xl sm:text-3xl md:text-5xl font-bold text-white tracking-tight drop-shadow-lg line-clamp-2">
                {brandName || 'Mi Catálogo'}
              </h1>
            )}
          </div>
          <button
            type="button"
            onClick={() => backgroundInputRef.current?.click()}
            disabled={uploadingBackground || applyingTemplate}
            className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-full bg-white/95 text-gray-900 text-xs sm:text-sm font-semibold shadow-lg hover:bg-white transition disabled:opacity-60 min-h-[40px]"
          >
            {uploadingBackground || applyingTemplate ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ImageIcon className="w-4 h-4 text-red-600" />
            )}
            <span className="hidden xs:inline sm:inline">Subir foto o video</span>
            <span className="sm:hidden">Foto/video</span>
          </button>
        </div>
        <input
          ref={backgroundInputRef}
          type="file"
          accept="image/*,video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
          className="hidden"
          onChange={handleBackgroundUpload}
        />

        {backgroundPickerOpen && (
          <div
            className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
            onClick={() => !(uploadingBackground || applyingTemplate) && setBackgroundPickerOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Tema del catálogo"
          >
            <div
              className="w-full sm:max-w-2xl max-h-[88vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-gray-100 bg-white/95 backdrop-blur">
                <div>
                  <p className="text-base font-semibold text-gray-900">Tema del catálogo</p>
                  <p className="text-xs text-gray-500">
                    Plantillas con diseño (layout + tipografía), no solo color
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBackgroundPickerOpen(false)}
                  className="p-2 rounded-full hover:bg-gray-100 text-gray-500"
                  aria-label="Cerrar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2.5">
                    Temas demo
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                    {CATALOG_THEMES.map((tpl) => {
                      const selected = catalogThemeId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          disabled={uploadingBackground || applyingTemplate}
                          onClick={() => applyCatalogTheme(tpl)}
                          className={`relative text-left rounded-xl overflow-hidden border-2 transition focus:outline-none focus:ring-2 focus:ring-red-500/40 disabled:opacity-60 ${
                            selected ? 'border-red-500 shadow-md' : 'border-gray-200 hover:border-gray-400'
                          }`}
                        >
                          <div className="h-24 sm:h-28 w-full relative p-2.5" style={{ background: tpl.preview }}>
                            <div
                              className="absolute bottom-2 left-2 right-2 h-8 rounded-sm opacity-90"
                              style={{
                                background: tpl.cardBg,
                                border: tpl.cardBorder,
                                boxShadow: tpl.cardShadow,
                                borderRadius: tpl.cardRadius,
                              }}
                            />
                          </div>
                          <div className="px-2.5 py-2 bg-white">
                            <p className="text-sm font-semibold text-gray-900 truncate">{tpl.name}</p>
                            <p className="text-[11px] text-gray-500 line-clamp-2">{tpl.description}</p>
                            {tpl.tag && (
                              <span className="text-[10px] font-medium text-red-600 uppercase tracking-wide">
                                {tpl.tag}
                              </span>
                            )}
                          </div>
                          {selected && (
                            <span className="absolute top-2 right-2 inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-600 text-white shadow">
                              <CheckCircle2 className="w-4 h-4" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Subir plantilla
                  </p>
                  <button
                    type="button"
                    disabled={uploadingBackground || applyingTemplate}
                    onClick={() => themeFileInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-gray-300 text-gray-800 font-medium hover:border-red-400 hover:bg-red-50/50 transition disabled:opacity-60 min-h-[48px]"
                  >
                    {applyingTemplate ? (
                      <Loader2 className="w-5 h-5 animate-spin text-red-600" />
                    ) : (
                      <Upload className="w-5 h-5 text-red-600" />
                    )}
                    Subir tema (.json)
                  </button>
                  <button
                    type="button"
                    disabled={uploadingBackground || applyingTemplate}
                    onClick={() => backgroundInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-50 transition disabled:opacity-60 min-h-[44px]"
                  >
                    {uploadingBackground ? (
                      <Loader2 className="w-4 h-4 animate-spin text-red-600" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-red-600" />
                    )}
                    Cambiar imagen o video del banner
                  </button>
                  <p className="text-[11px] text-gray-500 leading-snug">
                    El JSON define el estilo completo (colores, cards, tipografía). Aquí puedes subir una imagen o un
                    video corto (máx. 45 s / 40 MB) para el banner.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
        <input
          ref={themeFileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleThemeJsonUpload}
        />

        {publicPageUrl && (
          <div className="mb-4 sm:mb-6 p-3 sm:p-4 rounded-xl bg-red-50 border border-red-100 flex flex-col gap-3">
            <div className="flex items-start gap-2 min-w-0">
              <Globe className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">Tu catálogo en internet</p>
                <p className="text-[13px] leading-snug text-gray-700 break-all">{publicPageUrl}</p>
                <p className="text-xs mt-1 text-gray-500">
                  Última publicación: {formatPublishedAt(publishedAt)}
                  {hasUnpublishedChanges && (
                    <span className="ml-2 text-amber-700 font-medium">· Cambios sin publicar</span>
                  )}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
              <button
                type="button"
                onClick={handlePublish}
                disabled={publishing}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold min-h-[44px] ${
                  hasUnpublishedChanges
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-white border border-green-200 text-green-700 hover:bg-green-50'
                } disabled:opacity-50`}
              >
                {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                Publicar
              </button>
              <button
                type="button"
                onClick={copyPublicLink}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-medium border border-red-200 bg-white hover:bg-red-50 text-red-700 min-h-[44px]"
              >
                <Copy className="w-4 h-4" />
                Copiar
              </button>
              <a
                href={publicPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold bg-red-600 hover:bg-red-700 text-white min-h-[44px]"
              >
                <ExternalLink className="w-4 h-4" />
                Ver página
              </a>
              <button
                type="button"
                onClick={openBackgroundPicker}
                disabled={uploadingBackground || applyingTemplate}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-medium border border-red-200 bg-white hover:bg-red-50 text-red-700 min-h-[44px] disabled:opacity-60"
              >
                {uploadingBackground || applyingTemplate ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Palette className="w-4 h-4" />
                )}
                Cambiar tema
              </button>
            </div>
          </div>
        )}

        {message && (
          <div className={`mb-4 p-3 rounded-lg flex items-center gap-2 text-sm ${
            message.type === 'success'
              ? 'bg-green-50 border border-green-200 text-green-700'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}>
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {message.text}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar marca, color, etc."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className={`w-full pl-10 pr-4 py-3 rounded-xl text-sm border outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 min-h-[44px] ${
                isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-white border-gray-200 shadow-sm'
              }`}
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar -mx-0.5 px-0.5">
            {[
              { label: 'Categorías', panel: 'categories' as const },
              { label: 'Marcas', panel: 'brands' as const },
              { label: 'Género', panel: 'genders' as const },
              { label: 'Edad', panel: 'ages' as const },
              { label: 'Color', panel: 'colors' as const },
            ].map(item => (
              <button
                key={item.panel}
                type="button"
                onClick={() => openMenu(item.panel)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border min-h-[36px] ${
                  isDark
                    ? 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                    : 'border-gray-200 bg-white text-gray-800 shadow-sm hover:border-gray-300'
                }`}
              >
                {item.label}
              </button>
            ))}
            {activeFacetCount > 0 && (
              <button
                type="button"
                onClick={clearFacets}
                className="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold text-red-600 hover:underline min-h-[36px]"
              >
                Limpiar filtros
              </button>
            )}
          </div>

          {activeFacetCount > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {facetFilters.category && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 text-red-700 border border-red-100 px-2.5 py-1 text-[11px] font-semibold">
                  Cat: {facetFilters.category}
                  <button type="button" onClick={() => applyFacet({ category: null })} aria-label="Quitar categoría">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {facetFilters.brand && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 text-red-700 border border-red-100 px-2.5 py-1 text-[11px] font-semibold">
                  Marca: {facetFilters.brand}
                  <button type="button" onClick={() => applyFacet({ brand: null })} aria-label="Quitar marca">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {facetFilters.gender && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 text-red-700 border border-red-100 px-2.5 py-1 text-[11px] font-semibold">
                  Género: {facetFilters.gender}
                  <button type="button" onClick={() => applyFacet({ gender: null })} aria-label="Quitar género">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {facetFilters.age && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 text-red-700 border border-red-100 px-2.5 py-1 text-[11px] font-semibold">
                  Edad: {facetFilters.age}
                  <button type="button" onClick={() => applyFacet({ age: null })} aria-label="Quitar edad">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {facetFilters.color && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 text-red-700 border border-red-100 px-2.5 py-1 text-[11px] font-semibold">
                  Color: {facetFilters.color}
                  <button type="button" onClick={() => applyFacet({ color: null })} aria-label="Quitar color">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[120px]">
            <button
              onClick={() => openMenu('categories')}
              className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium min-h-[44px] ${
                isDark ? 'border-white/10 bg-white/5' : 'border-gray-200 bg-white shadow-sm'
              }`}
            >
              <Filter className="w-4 h-4" />
              {facetFilters.category || selectedCategory || 'Filtros'}
            </button>
          </div>

          <div className={`flex items-center p-1 rounded-xl ${isDark ? 'bg-white/5' : 'bg-white border border-gray-200 shadow-sm'}`}>
            <button
              onClick={() => { setViewMode('grid'); setStyleSaved(false); }}
              className={`p-2.5 rounded-md transition min-h-[40px] min-w-[40px] ${viewMode === 'grid' ? 'bg-red-600 text-white' : 'text-gray-400'}`}
              title="Vista cuadrícula (página pública)"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => { setViewMode('list'); setStyleSaved(false); }}
              className={`p-2.5 rounded-md transition min-h-[40px] min-w-[40px] ${viewMode === 'list' ? 'bg-red-600 text-white' : 'text-gray-400'}`}
              title="Vista lista (página pública)"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleSaveStyle}
            disabled={savingStyle || styleSaved}
            className={`inline-flex flex-1 sm:flex-none items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition min-h-[44px] ${
              styleSaved
                ? 'border-green-200 bg-green-50 text-green-700'
                : 'border-red-300 bg-red-600 text-white hover:bg-red-700'
            } disabled:opacity-70`}
            title="Guarda cuadrícula/lista para la página pública"
          >
            {savingStyle ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Palette className="w-4 h-4" />
            )}
            {styleSaved ? 'Estilo guardado' : 'Guardar estilo'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (selectMode) exitSelectMode();
              else setSelectMode(true);
            }}
            disabled={filteredProducts.length === 0 && !selectMode}
            className={`inline-flex flex-1 sm:flex-none items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition min-h-[44px] ${
              selectMode
                ? 'border-red-500 bg-red-50 text-red-700'
                : isDark
                  ? 'border-white/10 bg-white/5 text-white'
                  : 'border-gray-200 bg-white text-gray-700 shadow-sm'
            } disabled:opacity-50`}
          >
            {selectMode ? <X className="w-4 h-4" /> : <CheckSquare className="w-4 h-4" />}
            {selectMode ? 'Cancelar' : 'Seleccionar'}
          </button>

          {selectMode && (
            <button
              type="button"
              onClick={toggleSelectAll}
              className={`inline-flex flex-1 sm:flex-none items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition min-h-[44px] ${
                allFilteredSelected
                  ? 'border-red-500 bg-red-600 text-white'
                  : isDark
                    ? 'border-white/10 bg-white/5 text-white'
                    : 'border-gray-200 bg-white text-gray-800 shadow-sm'
              }`}
            >
              {allFilteredSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
              {allFilteredSelected ? 'Quitar todo' : 'Seleccionar todo'}
            </button>
          )}
          </div>
        </div>
      </div>

      {/* Productos */}
      <div className="px-3 sm:px-4 md:px-8 py-4 sm:py-6 md:py-8">
        {loading && !syncing && (
          <div className="flex flex-col items-center justify-center h-64 gap-4">
            <Loader2 className="w-10 h-10 text-red-600 animate-spin" />
            <p className="text-sm text-gray-500">Cargando catálogo...</p>
          </div>
        )}

        {syncing && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-100 flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-red-600 animate-spin" />
            <span className="text-red-700 text-sm font-medium">Sincronizando con ERP Iconos...</span>
          </div>
        )}

        {!loading && products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <PackageX className="w-16 h-16 mb-4 text-gray-300" />
            <p className="text-xl font-bold text-gray-600 mb-2">Tu catálogo está vacío</p>
            <p className="text-gray-500 mb-6">
              Crea productos manualmente o sincroniza desde tu ERP Iconos.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={openNewProduct}
                className="inline-flex items-center gap-2 bg-red-600 text-white px-6 py-2.5 rounded-full font-semibold hover:bg-red-700 transition"
              >
                <Plus className="w-4 h-4" />
                Nuevo Producto
              </button>
              <button
                onClick={handleSync}
                disabled={syncing}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-medium border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                <RefreshCcw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                Sincronizar ERP
              </button>
            </div>
          </div>
        ) : !loading && filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <PackageX className="w-16 h-16 mb-4 text-gray-300" />
            <p className="text-xl font-bold text-gray-600 mb-2">No se encontraron productos</p>
            <p className="text-gray-500 text-sm">Prueba con otros filtros</p>
          </div>
        ) : !loading && viewMode === 'grid' ? (
          <div
            className="space-y-16"
            data-apli-catalog-sim={previewThemeId || catalogThemeId || undefined}
          >
            {((previewThemeId || catalogThemeId) === 'streetwear' ||
              (previewThemeId || catalogThemeId) === 'streetwear-blanco') && (
              <div data-apli-theme-chrome="streetwear-header">
                <span className="sw-splat tl" aria-hidden />
                <span className="sw-splat tr" aria-hidden />
                <span className="sw-crown" aria-hidden>
                  ♛
                </span>
                <h2 className="sw-title">CATÁLOGO</h2>
                <p className="sw-slogan">Walk in style</p>
              </div>
            )}
            {(previewThemeId || catalogThemeId) === 'industrial' && (
              <div data-apli-theme-chrome="industrial-header">
                <div className="ind-top">
                  <div className="ind-brand-chip">
                    <span className="ind-brand-mark" aria-hidden>
                      R
                    </span>
                    <span className="ind-brand-name">{brandName || 'Mi Tienda'}</span>
                  </div>
                  <div className="ind-title-block">
                    <h2 className="ind-title">Catálogo de Productos</h2>
                  </div>
                </div>
                <div className="ind-ribbon">Productos disponibles en nuestra tienda online.</div>
              </div>
            )}
            {previewThemeId && (
              <div className="rounded-xl bg-black text-white px-4 py-2.5 text-xs sm:text-sm font-medium flex flex-wrap items-center gap-2">
                <span>
                  Simulación: <strong>{previewThemeId}</strong> — así se verá el diseño aquí.
                </span>
                <span className="opacity-80">Pulsa Publicar para el enlace público.</span>
              </div>
            )}
            {groupedProducts.map(([category, items]) => (
              <div key={category} id={categorySlug(category)} className="scroll-mt-16">
                <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-8 text-center">{category}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  {items.map((product, idx) => (
                    <div key={product.id} data-apli-card-num={String(idx + 1).padStart(2, '0')}>
                      <ProductCard product={product} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {((previewThemeId || catalogThemeId) === 'streetwear' ||
              (previewThemeId || catalogThemeId) === 'streetwear-blanco') && (
              <div data-apli-theme-chrome="streetwear-footer">
                <div className="sw-brand">♛ {brandName || 'Mi Tienda'}</div>
                <div className="sw-sub">Walk in style</div>
              </div>
            )}
          </div>
        ) : !loading && (
          <div className={`rounded-lg border overflow-x-auto shadow-sm ${isDark ? 'border-white/10' : 'border-gray-200 bg-white'}`}>
            <table className="w-full text-left min-w-[560px]">
              <thead>
                <tr className={`text-xs font-semibold uppercase tracking-wide border-b ${
                  isDark ? 'bg-white/5 border-white/10 text-gray-400' : 'bg-gray-50 border-gray-200 text-gray-500'
                }`}>
                  {selectMode && (
                    <th className="px-3 py-3 w-12">
                      <button
                        type="button"
                        onClick={toggleSelectAll}
                        className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-red-600"
                        title={allFilteredSelected ? 'Quitar todo' : 'Seleccionar todo'}
                      >
                        {allFilteredSelected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                      </button>
                    </th>
                  )}
                  <th className="px-4 py-3">Producto</th>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="px-4 py-3">Precio</th>
                  <th className="px-4 py-3">Stock</th>
                  {!selectMode && <th className="px-4 py-3 text-right">Acciones</th>}
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-gray-100'}`}>
                {filteredProducts.map(product => {
                  const mainImage = product.images?.[0]?.preview || product.images?.[0]?.url || PLACEHOLDER;
                  const selected = selectedIds.has(product.id);
                  return (
                    <tr
                      key={product.id}
                      className={`${isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'} ${selected ? (isDark ? 'bg-red-500/10' : 'bg-red-50') : ''} ${selectMode ? 'cursor-pointer' : ''}`}
                      onClick={selectMode ? () => toggleSelectProduct(product.id) : undefined}
                    >
                      {selectMode && (
                        <td className="px-3 py-3">
                          <span className={`inline-flex items-center justify-center w-10 h-10 rounded-full ${selected ? 'text-red-600' : 'text-gray-400'}`}>
                            {selected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                          </span>
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img src={mainImage} className="w-12 h-12 rounded-lg object-cover" alt="" />
                          <div>
                            <p className="font-semibold text-sm">{product.name}</p>
                            {product.description && (
                              <p className="text-xs text-gray-500 truncate max-w-[200px]">{product.description}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{product.category || '—'}</td>
                      <td className="px-4 py-3 font-bold text-red-600">S/ {formatPrice(getPrice(product))}</td>
                      <td className="px-4 py-3">
                        <span className={product.stock > 0 ? 'text-gray-700' : 'text-red-600 font-semibold'}>
                          {product.stock}
                        </span>
                      </td>
                      {!selectMode && (
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => openEditProduct(product)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-600" title="Editar">
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDeleteProduct(product)} className="p-2 rounded-lg hover:bg-red-50 text-red-600" title="Eliminar">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectMode && (
        <div className="fixed bottom-[72px] md:bottom-4 left-0 right-0 z-[160] px-3 sm:px-4 pointer-events-none">
          <div className={`pointer-events-auto mx-auto max-w-lg flex items-center gap-2 rounded-2xl border shadow-xl px-3 py-2.5 ${
            isDark ? 'bg-[#1a1a1a] border-white/10' : 'bg-white border-gray-200'
          }`}>
            <button
              type="button"
              onClick={toggleSelectAll}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-semibold min-h-[44px] shrink-0 border border-gray-200 bg-gray-50 text-gray-800"
            >
              {allFilteredSelected ? <CheckSquare className="w-4 h-4 text-red-600" /> : <Square className="w-4 h-4" />}
              Todo
            </button>
            <div className="flex-1 min-w-0 text-sm font-semibold truncate px-1">
              {selectedIds.size === 0
                ? 'Toca productos'
                : `${selectedIds.size} seleccionado${selectedIds.size === 1 ? '' : 's'}`}
            </div>
            <button
              type="button"
              onClick={handleBulkDelete}
              disabled={selectedIds.size === 0 || bulkDeleting}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[44px] bg-red-600 text-white disabled:opacity-40 shrink-0"
            >
              {bulkDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              Eliminar
            </button>
          </div>
        </div>
      )}

      <ProductFormModal
        open={modalOpen}
        product={editingProduct}
        token={token}
        activeSlotId={activeSlotId}
        theme={theme}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setMessage({ type: 'success', text: editingProduct ? 'Producto actualizado' : 'Producto creado' });
          fetchProducts();
          setHasUnpublishedChanges(true);
        }}
      />
    </div>
  );
};

export default Catalog;
