function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/** Consultas de tienda que SÍ debe atender el bot. */
const STORE_TOPIC = [
  'precio', 'precios', 'cuesta', 'vale', 'costo', 'stock', 'disponible', 'disponibilidad',
  'producto', 'productos', 'catalogo', 'catálogo', 'comprar', 'pedido', 'envio', 'envío',
  'delivery', 'horario', 'horarios', 'abren', 'cierran', 'atienden', 'direccion', 'dirección',
  'ubicacion', 'ubicación', 'donde estan', 'dónde están', 'tienda', 'local', 'que venden',
  'qué venden', 'ofrecen', 'tallas', 'talla', 'color', 'marca', 'promocion', 'promoción',
  'descuento', 'oferta', 'imagen', 'foto', 'menu', 'menú', 'reserva', 'mesa', 'yape', 'pago',
];

/** Preguntas fuera del negocio (matemáticas, trivia, etc.). */
const OFF_TOPIC_PATTERNS: RegExp[] = [
  /\b\d+\s*[\+\-\*\/x×]\s*\d+/,
  /\bcu[aá]nto es\b/,
  /\bcu[aá]nta es\b/,
  /\bsuma de\b/,
  /\bresta de\b/,
  /\bmultiplicaci[oó]n\b/,
  /\bdivisi[oó]n\b/,
  /\bquien invent[oó]\b/,
  /\bcapital de\b/,
  /\bclima en\b/,
  /\bnoticias de\b/,
  /\bchiste\b/,
  /\bpoema\b/,
  /\bcuentame un chiste\b/,
  /\btraduce\b/,
  /\btraducir\b/,
];

export function isStoreRelatedMessage(text: string | null | undefined): boolean {
  if (!text?.trim()) return false;
  const t = normalize(text);
  return STORE_TOPIC.some((k) => t.includes(k));
}

export function isOffTopicMessage(text: string | null | undefined): boolean {
  if (!text?.trim()) return false;
  const t = normalize(text);
  if (isStoreRelatedMessage(text)) return false;
  if (OFF_TOPIC_PATTERNS.some((re) => re.test(t))) return true;
  // Pregunta genérica sin relación a tienda
  if (/\?/.test(text) && t.length < 120 && !isStoreRelatedMessage(text)) {
    if (/\b(quien|quién|cuando|cuándo|por que|por qué|como se|cómo se)\b/.test(t)) return true;
  }
  return false;
}
