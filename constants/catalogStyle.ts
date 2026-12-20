export const CATALOG_DEFAULT_BANNER_GRADIENT =
  'linear-gradient(135deg, rgb(55 65 81) 0%, rgb(31 41 55) 50%, rgb(17 24 39) 100%)';

export type CatalogThemeId =
  | 'classic'
  | 'streetwear'
  | 'streetwear-blanco'
  | 'industrial'
  | 'deportivo'
  | 'lujo'
  | 'pop'
  | 'tinta'
  | 'custom';

export interface CatalogPublicStyle {
  viewMode: 'grid' | 'list';
  showHero: boolean;
  showCategories: boolean;
  accentColor: string;
  /** Tema visual completo del catálogo público */
  themeId: CatalogThemeId;
  /** Tokens cuando themeId === 'custom' (plantilla subida) */
  customTheme?: Record<string, string> | null;
}

export const DEFAULT_CATALOG_STYLE: CatalogPublicStyle = {
  viewMode: 'grid',
  showHero: true,
  showCategories: true,
  accentColor: '#dc2626',
  themeId: 'classic',
  customTheme: null,
};

const THEME_IDS: CatalogThemeId[] = [
  'classic',
  'streetwear',
  'streetwear-blanco',
  'industrial',
  'deportivo',
  'lujo',
  'pop',
  'tinta',
  'custom',
];

export function parseThemeId(raw: unknown): CatalogThemeId {
  const id = String(raw || '').toLowerCase();
  return (THEME_IDS.includes(id as CatalogThemeId) ? id : 'classic') as CatalogThemeId;
}

export function parseCatalogStyle(raw: unknown): CatalogPublicStyle {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CATALOG_STYLE };
  const o = raw as Record<string, unknown>;
  return {
    viewMode: o.viewMode === 'list' ? 'list' : 'grid',
    showHero: o.showHero !== false,
    showCategories: o.showCategories !== false,
    accentColor:
      typeof o.accentColor === 'string' && o.accentColor
        ? o.accentColor
        : DEFAULT_CATALOG_STYLE.accentColor,
    themeId: parseThemeId(o.themeId),
    customTheme:
      o.customTheme && typeof o.customTheme === 'object'
        ? (o.customTheme as Record<string, string>)
        : null,
  };
}

/** Fondos css:…, URL de imagen o video → estilo CSS del banner (solo imagen/css). */
export function isCatalogBannerVideo(url: string): boolean {
  const u = String(url || '').trim().toLowerCase();
  if (!u || u.startsWith('css:')) return false;
  if (/\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(u)) return true;
  if (u.includes('/videos/')) return true;
  return false;
}

export function resolveCatalogBannerStyle(backgroundUrl: string): Record<string, string> {
  const bg = String(backgroundUrl || '').trim();
  if (!bg) return { background: CATALOG_DEFAULT_BANNER_GRADIENT };
  if (bg.startsWith('css:')) {
    return { background: bg.slice(4) };
  }
  if (isCatalogBannerVideo(bg)) {
    return { background: '#0a0a0a' };
  }
  return {
    backgroundImage: `url(${bg})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
