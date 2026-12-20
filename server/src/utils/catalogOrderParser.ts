export interface ParsedCatalogOrderLine {
  name: string;
  variantLabel?: string;
  qty: number;
  lineTotal: number;
}

export interface ParsedCatalogOrder {
  storeName: string;
  items: ParsedCatalogOrderLine[];
  total: number;
  rawText: string;
}

/** WhatsApp suele degradar — y • a "?" al recibir el mensaje. */
export function normalizeCatalogOrderText(text: string): string {
  let raw = String(text || '').trim();
  if (!raw) return raw;
  raw = raw.replace(/^Pedido\s*(?:[—\-]|\.{1,3}|\?)\s*/im, 'Pedido — ');
  raw = raw.replace(/\n\s*(?:[•\-\*⚡]|\.{1,3}|\?)\s*/g, '\n• ');
  raw = raw.replace(/\s+x\s*(\d+)\s*(?:[—\-]|\.{1,3}|\?)\s*S\//gi, ' x$1 — S/');
  return raw;
}

const HEADER_RE = /^Pedido\s*—\s*(.+?)\s*$/im;
const TOTAL_RE = /^Total:\s*S\/\s*([\d.,]+)\s*$/im;
const ITEM_RE = /^[•\-\*⚡]\s*(.+?)\s+x(\d+)\s*—\s*S\/\s*([\d.,]+)\s*$/gim;
const VARIANT_RE = /^(.+?)\s*\(([^)]+)\)\s*$/;

function parseMoney(value: string): number {
  const normalized = value.replace(',', '.').trim();
  const n = Number.parseFloat(normalized);
  return Number.isFinite(n) ? n : 0;
}

function splitNameAndVariant(label: string): { name: string; variantLabel?: string } {
  const trimmed = label.trim();
  const m = trimmed.match(VARIANT_RE);
  if (!m) return { name: trimmed };
  return { name: m[1].trim(), variantLabel: m[2].trim() };
}

/** Detecta y parsea mensajes generados por el menú público (`buildOrderMessage`). */
export function parseCatalogOrderMessage(text: string): ParsedCatalogOrder | null {
  if (!text || typeof text !== 'string') return null;

  const rawText = normalizeCatalogOrderText(text);
  if (!rawText) return null;

  const headerMatch = rawText.match(HEADER_RE);
  if (!headerMatch) return null;

  const storeName = headerMatch[1].trim();
  if (!storeName) return null;

  const items: ParsedCatalogOrderLine[] = [];
  for (const match of rawText.matchAll(ITEM_RE)) {
    const { name, variantLabel } = splitNameAndVariant(match[1]);
    const qty = Number.parseInt(match[2], 10);
    const lineTotal = parseMoney(match[3]);
    if (!name || !Number.isFinite(qty) || qty <= 0) continue;
    items.push({ name, variantLabel, qty, lineTotal });
  }

  if (items.length === 0) return null;

  const totalMatch = rawText.match(TOTAL_RE);
  const total = totalMatch ? parseMoney(totalMatch[1]) : items.reduce((s, i) => s + i.lineTotal, 0);

  return { storeName, items, total, rawText };
}

export function isCatalogOrderMessage(text: string): boolean {
  return parseCatalogOrderMessage(text) !== null;
}
