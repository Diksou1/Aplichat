/** Temas visuales completos del catálogo público (no solo el banner). */

export type CatalogThemeId =
  | 'classic'
  | 'streetwear'
  | 'streetwear-blanco'
  | 'industrial'
  | 'deportivo'
  | 'lujo'
  | 'pop'
  | 'tinta'
  | 'vitrina'
  | 'custom';

export type CatalogThemeTokens = {
  id: CatalogThemeId;
  name: string;
  /** Mini preview del picker (CSS background) */
  preview: string;
  tag?: string;
  description: string;
  accentColor: string;
  pageBg: string;
  pageFg: string;
  mutedFg: string;
  cardBg: string;
  cardBorder: string;
  cardRadius: string;
  cardShadow: string;
  navBg: string;
  navFg: string;
  headingFont: string;
  bodyFont: string;
  buttonRadius: string;
  productImageRadius: string;
  heroOverlay: string;
  /** CSS vars extras opcionales */
  chipBg?: string;
  chipFg?: string;
};

export const CATALOG_THEMES: CatalogThemeTokens[] = [
  {
    id: 'classic',
    name: 'Clásico',
    tag: 'Default',
    description: 'Grilla limpia, blanco y acento rojo',
    preview: 'linear-gradient(145deg,#f3f4f6 0%,#fff 55%,#e5e7eb 100%)',
    accentColor: '#dc2626',
    pageBg: '#f9fafb',
    pageFg: '#111827',
    mutedFg: '#6b7280',
    cardBg: '#ffffff',
    cardBorder: '1px solid #e5e7eb',
    cardRadius: '12px',
    cardShadow: '0 4px 14px rgba(0,0,0,.08)',
    navBg: '#ffffff',
    navFg: '#111827',
    headingFont: '"Segoe UI", system-ui, sans-serif',
    bodyFont: '"Segoe UI", system-ui, sans-serif',
    buttonRadius: '9999px',
    productImageRadius: '0px',
    heroOverlay: 'transparent',
    chipBg: '#ffffff',
    chipFg: '#374151',
  },
  {
    id: 'streetwear',
    name: 'Streetwear',
    tag: 'Diseño',
    description: 'Plantilla graffiti: marcos, números, tipografía urbana',
    preview: 'url(/catalog-templates/streetwear-catalogo.jpg) center/cover',
    accentColor: '#ffffff',
    pageBg: '#000000',
    pageFg: '#ffffff',
    mutedFg: '#d4d4d4',
    cardBg: '#000000',
    cardBorder: '2px solid #ffffff',
    cardRadius: '4px',
    cardShadow: '4px 4px 0 rgba(255,255,255,0.35)',
    navBg: '#000000',
    navFg: '#ffffff',
    headingFont: '"Oswald", "Arial Narrow", sans-serif',
    bodyFont: '"Oswald", system-ui, sans-serif',
    buttonRadius: '2px',
    productImageRadius: '0px',
    heroOverlay: 'transparent',
    chipBg: '#000000',
    chipFg: '#ffffff',
  },
  {
    id: 'streetwear-blanco',
    name: 'Streetwear Blanco',
    tag: 'Diseño',
    description: 'Misma plantilla urbana, fondo blanco',
    preview: 'linear-gradient(145deg,#ffffff 0%,#f3f3f3 40%,#ffffff 70%),repeating-linear-gradient(-45deg,#111 0 6px,#fff 6px 14px)',
    accentColor: '#111111',
    pageBg: '#ffffff',
    pageFg: '#111111',
    mutedFg: '#525252',
    cardBg: '#ffffff',
    cardBorder: '2px solid #111111',
    cardRadius: '0px',
    cardShadow: '4px 4px 0 #111111',
    navBg: '#ffffff',
    navFg: '#111111',
    headingFont: '"Oswald", "Arial Narrow", Impact, sans-serif',
    bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    buttonRadius: '2px',
    productImageRadius: '0px',
    heroOverlay: 'transparent',
    chipBg: '#111111',
    chipFg: '#ffffff',
  },
  {
    id: 'industrial',
    name: 'Industrial',
    tag: 'Diseño',
    description: 'Catálogo técnico: blanco, rojo y negro',
    preview: 'url(/catalog-templates/industrial-catalogo.webp) center/cover',
    accentColor: '#e30613',
    pageBg: '#f2f2f2',
    pageFg: '#111111',
    mutedFg: '#6b7280',
    cardBg: '#ffffff',
    cardBorder: '1px solid #e5e7eb',
    cardRadius: '0px',
    cardShadow: '0 8px 24px rgba(0,0,0,.08)',
    navBg: '#ffffff',
    navFg: '#111111',
    headingFont: '"Oswald", "Arial Narrow", system-ui, sans-serif',
    bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    buttonRadius: '2px',
    productImageRadius: '0px',
    heroOverlay: 'transparent',
    chipBg: '#111111',
    chipFg: '#ffffff',
  },
  {
    id: 'deportivo',
    name: 'Deportivo',
    tag: 'Diseño',
    description: 'Atlético: franjas, números de dorsal, acento lima',
    preview: 'linear-gradient(135deg,#0a0a0a 0%,#111 40%,#c8ff00 40%,#c8ff00 55%,#0a0a0a 55%)',
    accentColor: '#c8ff00',
    pageBg: '#0a0a0a',
    pageFg: '#f5f5f5',
    mutedFg: '#a3a3a3',
    cardBg: '#111111',
    cardBorder: '2px solid #c8ff00',
    cardRadius: '0px',
    cardShadow: '6px 6px 0 #c8ff00',
    navBg: '#000000',
    navFg: '#f5f5f5',
    headingFont: '"Oswald", "Arial Narrow", system-ui, sans-serif',
    bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    buttonRadius: '2px',
    productImageRadius: '0px',
    heroOverlay: 'transparent',
    chipBg: '#c8ff00',
    chipFg: '#0a0a0a',
  },
  {
    id: 'lujo',
    name: 'Lujo',
    tag: 'Diseño',
    description: 'Elegante: negro, oro y tipografía de editorial',
    preview: 'linear-gradient(160deg,#050505 0%,#1a1510 50%,#c5a572 100%)',
    accentColor: '#c5a572',
    pageBg: '#0b0b0b',
    pageFg: '#f3e9d7',
    mutedFg: '#a89880',
    cardBg: '#141210',
    cardBorder: '1px solid #c5a572',
    cardRadius: '0px',
    cardShadow: '0 12px 40px rgba(197,165,114,.18)',
    navBg: '#050505',
    navFg: '#f3e9d7',
    headingFont: 'Georgia, "Times New Roman", serif',
    bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    buttonRadius: '0px',
    productImageRadius: '0px',
    heroOverlay: 'transparent',
    chipBg: '#c5a572',
    chipFg: '#0b0b0b',
  },
  {
    id: 'pop',
    name: 'Pop',
    tag: 'Diseño',
    description: 'Cómic: bordes gruesos, badges y contraste fuerte',
    preview: 'linear-gradient(145deg,#ffffff 0%,#ffe566 35%,#ff2e63 70%,#00c2ff 100%)',
    accentColor: '#ff2e63',
    pageBg: '#fffdf5',
    pageFg: '#111111',
    mutedFg: '#525252',
    cardBg: '#ffffff',
    cardBorder: '3px solid #111111',
    cardRadius: '4px',
    cardShadow: '6px 6px 0 #111111',
    navBg: '#111111',
    navFg: '#ffffff',
    headingFont: '"Oswald", Impact, "Arial Black", sans-serif',
    bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    buttonRadius: '4px',
    productImageRadius: '0px',
    heroOverlay: 'transparent',
    chipBg: '#00c2ff',
    chipFg: '#111111',
  },
  {
    id: 'tinta',
    name: 'Tinta',
    tag: 'Diseño',
    description: 'Editorial japonesa: sello, reglas y papel frío',
    preview: 'linear-gradient(180deg,#eceae4 0%,#f7f6f2 40%,#111 40%,#111 48%,#eceae4 48%)',
    accentColor: '#b91c1c',
    pageBg: '#eceae4',
    pageFg: '#171717',
    mutedFg: '#57534e',
    cardBg: '#f7f6f2',
    cardBorder: '1px solid #171717',
    cardRadius: '0px',
    cardShadow: 'none',
    navBg: '#f7f6f2',
    navFg: '#171717',
    headingFont: 'Georgia, "Times New Roman", serif',
    bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    buttonRadius: '0px',
    productImageRadius: '0px',
    heroOverlay: 'transparent',
    chipBg: '#171717',
    chipFg: '#f7f6f2',
  },
  {
    id: 'vitrina',
    name: 'Vitrina',
    tag: 'Diseño',
    description: 'Tienda blanca: título negro, precio en rojo y grilla amplia',
    preview: 'linear-gradient(#000 0 14%, #fff 14% 100%)',
    accentColor: '#e32b2b',
    pageBg: '#ffffff',
    pageFg: '#000000',
    mutedFg: '#767677',
    cardBg: '#ffffff',
    cardBorder: 'none',
    cardRadius: '0px',
    cardShadow: 'none',
    navBg: '#ffffff',
    navFg: '#000000',
    headingFont: '"Arial Narrow", "Oswald", Impact, sans-serif',
    bodyFont: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    buttonRadius: '0px',
    productImageRadius: '0px',
    heroOverlay: 'transparent',
    chipBg: '#000000',
    chipFg: '#ffffff',
  },
];

export function getCatalogTheme(
  themeId?: string | null,
  customTheme?: Record<string, string> | null
): CatalogThemeTokens {
  const id = String(themeId || 'classic').toLowerCase();
  if (id === 'custom' && customTheme && typeof customTheme === 'object') {
    const base = CATALOG_THEMES[0];
    return {
      ...base,
      id: 'custom' as CatalogThemeId,
      name: customTheme.name || 'Personalizado',
      description: customTheme.description || 'Tema subido',
      preview: customTheme.preview || customTheme.pageBg || base.preview,
      accentColor: customTheme.accentColor || base.accentColor,
      pageBg: customTheme.pageBg || base.pageBg,
      pageFg: customTheme.pageFg || base.pageFg,
      mutedFg: customTheme.mutedFg || base.mutedFg,
      cardBg: customTheme.cardBg || base.cardBg,
      cardBorder: customTheme.cardBorder || base.cardBorder,
      cardRadius: customTheme.cardRadius || base.cardRadius,
      cardShadow: customTheme.cardShadow || base.cardShadow,
      navBg: customTheme.navBg || base.navBg,
      navFg: customTheme.navFg || base.navFg,
      headingFont: customTheme.headingFont || base.headingFont,
      bodyFont: customTheme.bodyFont || base.bodyFont,
      buttonRadius: customTheme.buttonRadius || base.buttonRadius,
      productImageRadius: customTheme.productImageRadius || base.productImageRadius,
      heroOverlay: customTheme.heroOverlay || base.heroOverlay,
      chipBg: customTheme.chipBg || base.chipBg,
      chipFg: customTheme.chipFg || base.chipFg,
      tag: 'Custom',
    };
  }
  return CATALOG_THEMES.find((t) => t.id === id) || CATALOG_THEMES[0];
}

/** CSS custom properties para aplicar el tema en el DOM. */
export function catalogThemeCssVars(theme: CatalogThemeTokens): Record<string, string> {
  return {
    '--cat-page-bg': theme.pageBg,
    '--cat-page-fg': theme.pageFg,
    '--cat-muted': theme.mutedFg,
    '--cat-card-bg': theme.cardBg,
    '--cat-card-border': theme.cardBorder,
    '--cat-card-radius': theme.cardRadius,
    '--cat-card-shadow': theme.cardShadow,
    '--cat-nav-bg': theme.navBg,
    '--cat-nav-fg': theme.navFg,
    '--cat-heading-font': theme.headingFont,
    '--cat-body-font': theme.bodyFont,
    '--cat-btn-radius': theme.buttonRadius,
    '--cat-img-radius': theme.productImageRadius,
    '--cat-hero-overlay': theme.heroOverlay,
    '--cat-accent': theme.accentColor,
    '--cat-chip-bg': theme.chipBg || theme.cardBg,
    '--cat-chip-fg': theme.chipFg || theme.pageFg,
  };
}

/** @deprecated usar CATALOG_THEMES */
export const CATALOG_BANNER_TEMPLATES = CATALOG_THEMES;
export type CatalogBannerTemplate = CatalogThemeTokens;
