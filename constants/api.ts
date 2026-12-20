/** Local API base — mirrors production `${originBackend}/api` heuristic. */
function resolveApiBase(): string {
  try {
    const env = (import.meta as any)?.env?.VITE_API_BASE_URL;
    if (env && typeof env === 'string' && env.trim()) {
      return env.replace(/\/$/, '');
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

  // Production-style default (Cloud Run backend used by apli-chats.web.app)
  return 'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api';
}

export const API_BASE_URL = resolveApiBase();

/** Base without trailing /api — used for webhook URLs and public pages. */
export const PUBLIC_API_BASE = API_BASE_URL.replace(/\/api\/?$/, '') || 'http://localhost:3001';
