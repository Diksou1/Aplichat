/** Local API base — mirrors production `${originBackend}/api` heuristic. */
const CRM_API_BASE = 'https://aplichat-backend.onrender.com/api';

function resolveApiBase(): string {
  try {
    const env = (import.meta as any)?.env?.VITE_API_BASE_URL;
    if (env && typeof env === 'string' && env.trim()) {
      const value = env.trim().replace(/\/$/, '');
      // Blindaje: el backend del ERP (apli-iqi1) NO es la API del CRM.
      // Si la variable quedó apuntando ahí, se ignora para no mezclar datos de empresas.
      if (!/apli-iqi1\.onrender\.com/i.test(value)) {
        return value;
      }
      console.warn('[api] VITE_API_BASE_URL apunta al backend del ERP; se usa el backend del CRM.');
    }
  } catch {
    // ignore
  }

  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      // Same-origin via Vite proxy → :3001 (evita CORS)
      return '/api';
    }
  }

  // Production default: backend del CRM en Render
  return CRM_API_BASE;
}

export const API_BASE_URL = resolveApiBase();

/** Base without trailing /api — used for webhook URLs and public pages. */
export const PUBLIC_API_BASE = API_BASE_URL.replace(/\/api\/?$/, '') || 'http://localhost:3001';
