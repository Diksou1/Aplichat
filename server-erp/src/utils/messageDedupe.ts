const TTL_MS = 120_000;
const seen = new Map<string, number>();

function purgeExpired(now: number) {
  if (seen.size < 500) return;
  for (const [key, at] of seen) {
    if (now - at > TTL_MS) seen.delete(key);
  }
}

/** Evita procesar el mismo mensaje CRM más de una vez. */
export function shouldProcessInboundMessage(messageId: string | undefined | null): boolean {
  const id = String(messageId || '').trim();
  if (!id) return true;
  const now = Date.now();
  purgeExpired(now);
  if (seen.has(id)) return false;
  seen.set(id, now);
  return true;
}
