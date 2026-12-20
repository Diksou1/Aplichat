function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s?!]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const GREETING_SHORT = new Set([
  'hola', 'holaa', 'holaaa', 'ola', 'hi', 'hello', 'hey', 'buenas', 'saludos',
  'que tal', 'buenos dias', 'buen dia', 'buenas tardes', 'buenas noches',
]);

const GREETING_PATTERNS = [
  /^(hola|holaa+|ola|hi|hey|buenas?)\b/,
  /\b(buenos dias|buen dia|buenas tardes|buenas noches)\b/,
  /\b(como estas|como esta|que tal)\b/,
];

export function isGreetingMessage(text: string | null | undefined): boolean {
  if (!text?.trim()) return false;
  const t = normalize(text);
  if (t.length > 80 && /\b(precio|producto|stock|catalogo|comprar|pedido)\b/.test(t)) return false;
  if (t.length <= 45 && GREETING_SHORT.has(t)) return true;
  if (t.length <= 60 && GREETING_PATTERNS.some((re) => re.test(t))) return true;
  return false;
}

/** Hora local Perú — Cloud Run corre en UTC. */
function limaHour(): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Lima',
    hour: 'numeric',
    hour12: false,
  }).formatToParts(new Date());
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
  // Some engines return 24 for midnight
  return hour === 24 ? 0 : hour;
}

export function buildGreetingReply(): string {
  const hour = limaHour();
  let saludo = 'Hola, buen día';
  if (hour >= 12 && hour < 19) saludo = 'Hola, buenas tardes';
  else if (hour >= 19 || hour < 5) saludo = 'Hola, buenas noches';

  return `${saludo}. ¿En qué puedo ayudarte? Si quieres el catálogo, escríbeme *catálogo*.`;
}
