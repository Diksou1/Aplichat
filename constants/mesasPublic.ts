/** Rutas públicas de mesas en vivo: /mesas/:companyId */
export function parsePublicMesasCompanyId(): string | null {
  if (typeof window === 'undefined') return null;
  const m = window.location.pathname.match(/^\/mesas\/([^/]+)/);
  return m?.[1] ? decodeURIComponent(m[1]) : null;
}
