/** Helpers to display ERP product attributes (marca, edad, género, color, talla). */

export function attributeLabels(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (!item || typeof item !== 'object') return '';
      const o = item as Record<string, unknown>;
      const label = o.nombre ?? o.name ?? o.label ?? o.valor ?? o.talla ?? o.color;
      return label != null ? String(label).trim() : '';
    })
    .filter(Boolean);
}

export function colorSwatches(raw: unknown): Array<{ name: string; hex?: string }> {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item === 'string') return { name: item.trim() };
      if (!item || typeof item !== 'object') return null;
      const o = item as Record<string, unknown>;
      const name = String(o.nombre ?? o.name ?? o.label ?? o.color ?? '').trim();
      if (!name) return null;
      const hexRaw = o.hex ?? o.codigo ?? o.code;
      const hex = hexRaw != null ? String(hexRaw).trim() : undefined;
      return { name, hex: hex || undefined };
    })
    .filter((x): x is { name: string; hex?: string } => !!x);
}

export function hasProductMeta(p: {
  brand?: string | null;
  age?: string | null;
  gender?: string | null;
  colors?: unknown;
  sizes?: unknown;
  warranty?: string | null;
}): boolean {
  return !!(
    (p.brand && String(p.brand).trim()) ||
    (p.age && String(p.age).trim()) ||
    (p.gender && String(p.gender).trim()) ||
    attributeLabels(p.colors).length ||
    attributeLabels(p.sizes).length ||
    (p.warranty && String(p.warranty).trim())
  );
}
