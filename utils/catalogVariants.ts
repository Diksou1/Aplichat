export type VariantKind = 'physical';

export interface CatalogVariantOption {
  key: string;
  kind: VariantKind;
  label: string;
  stock: number;
  price: number;
  colorHex?: string;
  talla?: string;
  color?: string;
  medida?: string;
}

export interface ProductWithVariants {
  id: string;
  name: string;
  price: number | string;
  stock: number;
  variations?: any[];
  sizes?: any[];
  colors?: any[];
  variantStock?: any[];
  variant_stock?: any[];
}

function toNum(v: unknown): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : 0;
}

function colorHex(colors: any[] | undefined, name: string): string | undefined {
  if (!colors?.length || !name) return undefined;
  const found = colors.find(
    c => String(c.nombre || c.name || '').toUpperCase() === name.toUpperCase()
  );
  return found?.hex || found?.color;
}

function buildPhysicalVariantLabel(v: Record<string, unknown>): string {
  const talla = String(v.talla ?? v.size ?? '').trim();
  const color = String(v.color ?? v.colorNombre ?? '').trim();
  const medida = String(v.medida ?? v.measure ?? v.tamaño ?? v.tamano ?? '').trim();
  const parts: string[] = [];
  if (talla) parts.push(`Talla ${talla}`);
  if (medida) parts.push(medida.startsWith('Medida') ? medida : `Medida ${medida}`);
  if (color) parts.push(color);
  if (parts.length) return parts.join(' / ');
  if (v.label) return String(v.label);
  return 'Variante';
}

function isPhysicalVariantEntry(v: Record<string, unknown>): boolean {
  const talla = String(v.talla ?? v.size ?? '').trim();
  const color = String(v.color ?? v.colorNombre ?? '').trim();
  const medida = String(v.medida ?? v.measure ?? v.tamaño ?? v.tamano ?? '').trim();
  return !!(talla || color || medida);
}

/**
 * Variantes físicas del menú público: talla, color, medida, etc.
 * No incluye presentaciones de precio (Unidad, Docena, Ciento).
 */
export function getCatalogVariants(product: ProductWithVariants): CatalogVariantOption[] {
  const rawStock = product.variantStock ?? product.variant_stock ?? [];
  if (!Array.isArray(rawStock) || rawStock.length === 0) return [];

  return rawStock
    .filter(v => v && typeof v === 'object' && isPhysicalVariantEntry(v as Record<string, unknown>))
    .map(v => {
      const talla = String(v.talla ?? v.size ?? '').trim();
      const color = String(v.color ?? v.colorNombre ?? '').trim();
      const medida = String(v.medida ?? v.measure ?? v.tamaño ?? v.tamano ?? '').trim();
      const label = buildPhysicalVariantLabel(v as Record<string, unknown>);
      return {
        key: [talla, medida, color].filter(Boolean).join('|') || label,
        kind: 'physical' as const,
        label,
        stock: toNum(v.cantidad ?? v.stock ?? v.qty),
        price: toNum(product.price),
        talla: talla || undefined,
        color: color || undefined,
        medida: medida || undefined,
        colorHex: colorHex(product.colors, color),
      };
    });
}

export function productNeedsVariantPicker(product: ProductWithVariants): boolean {
  return getCatalogVariants(product).length > 0;
}

export function getDefaultProductPrice(product: ProductWithVariants): number {
  return toNum(product.price);
}
