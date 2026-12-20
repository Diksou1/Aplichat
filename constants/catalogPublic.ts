/** Dominio solo para menús públicos (sin CRM). */
export const CATALOG_PUBLIC_ORIGIN =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_CATALOG_PUBLIC_ORIGIN) ||
  'https://apli-catalogo.web.app';

export const CRM_HOSTS = ['apli-chats.web.app', 'waami-api.web.app'];

export function isCatalogPublicHost(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const host = window.location.hostname;
    if (host === new URL(CATALOG_PUBLIC_ORIGIN).hostname) return true;
  } catch {
    /* ignore */
  }
  return false;
}

export function isCrmHost(): boolean {
  if (typeof window === 'undefined') return false;
  return CRM_HOSTS.includes(window.location.hostname);
}

export function parsePublicCatalogCompanyId(): string | null {
  const m = window.location.pathname.match(/^\/catalogo?\/([^/]+)/);
  return m?.[1] || null;
}

export function getPublicCatalogUrl(companyId: string): string {
  return `${CATALOG_PUBLIC_ORIGIN}/catalogo/${companyId}`;
}

/** Company id for local CRM → public catalog links (from crm_auth). */
export function resolveLocalCompanyId(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem('crm_auth');
    if (!raw) return null;
    const auth = JSON.parse(raw);
    const id = auth?.company?.id ?? auth?.user?.company_id;
    return id != null ? String(id) : null;
  } catch {
    return null;
  }
}

/** Si entran por el dominio del CRM al menú, redirigir al dominio público. */
export function redirectCrmCatalogToPublicHost(): boolean {
  if (typeof window === 'undefined') return false;
  const companyId = parsePublicCatalogCompanyId();
  if (!companyId || !isCrmHost()) return false;
  if (isCatalogPublicHost()) return false;
  const target = getPublicCatalogUrl(companyId);
  if (window.location.href.split('?')[0] === target) return false;
  window.location.replace(target);
  return true;
}
