import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useIsLightTheme } from './AccountSwitcher';

interface LoginProps {
  onLogin: (authData: any) => void;
  apiBaseUrl: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: Record<string, unknown>) => void;
          renderButton: (parent: HTMLElement, config: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const GIS_SCRIPT_ID = 'google-identity-services';
/** Client ID público de OAuth Web (no es secreto; se usa si el backend no responde). */
const FALLBACK_GOOGLE_CLIENT_ID =
  '79455911942-hicgk1vs52vpcubqftlma8aeqnrl9i8k.apps.googleusercontent.com';

function loadGoogleIdentityScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  const existing = document.getElementById(GIS_SCRIPT_ID);
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('No se pudo cargar Google')), { once: true });
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.id = GIS_SCRIPT_ID;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('No se pudo cargar Google'));
    document.head.appendChild(script);
  });
}

export const Login: React.FC<LoginProps> = ({ onLogin, apiBaseUrl }) => {
  const isLight = useIsLightTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const googleButtonRef = useRef<HTMLDivElement | null>(null);
  const onLoginRef = useRef(onLogin);
  onLoginRef.current = onLogin;

  const handleGoogleCredential = useCallback(async (credential: string) => {
    setLoading(true);
    setError(null);
    setGoogleError(null);
    try {
      const res = await fetch(`${apiBaseUrl}/saas/google-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'No se pudo iniciar sesión con Google');
      onLoginRef.current(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión con Google');
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let clientId = '';
        for (let attempt = 0; attempt < 2 && !clientId; attempt++) {
          try {
            const res = await fetch(`${apiBaseUrl}/google-config`);
            const json = await res.json().catch(() => ({}));
            clientId = String(json?.clientId || '').trim();
          } catch {
            // reintento
          }
          if (!clientId && attempt === 0) {
            await new Promise((r) => window.setTimeout(r, 1500));
          }
        }
        if (cancelled) return;
        if (!clientId) clientId = FALLBACK_GOOGLE_CLIENT_ID;
        setGoogleClientId(clientId);
        await loadGoogleIdentityScript();
        if (cancelled || !googleButtonRef.current || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (resp: { credential?: string }) => {
            if (resp?.credential) void handleGoogleCredential(resp.credential);
          },
          ux_mode: 'popup',
          context: 'signin',
          auto_select: false,
        });
        googleButtonRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          type: 'standard',
          theme: isLight ? 'outline' : 'filled_black',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          width: 320,
          locale: 'es',
        });
      } catch (e: any) {
        if (!cancelled) setGoogleError(e?.message || 'No se pudo cargar el acceso con Google.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiBaseUrl, handleGoogleCredential, isLight]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiBaseUrl}/saas/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo iniciar sesión');
      onLogin(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const card = isLight
    ? 'bg-white border-gray-200 text-gray-900 shadow-2xl'
    : 'bg-white/5 border-white/10 text-white';
  const field = isLight
    ? 'bg-gray-50 border-gray-200 text-gray-900 focus:border-[#128c4a]'
    : 'bg-black/40 border-white/10 text-white focus:border-[#e7c90a]';
  const label = isLight ? 'text-gray-700' : 'text-white';
  const divider = isLight ? 'border-gray-200 text-gray-400' : 'border-white/10 text-white/40';

  return (
    <div
      className={`min-h-screen flex items-center justify-center p-6 ${
        isLight ? 'bg-gray-100' : 'bg-black text-white'
      }`}
    >
      <div className={`w-full max-w-md rounded-3xl border p-8 space-y-5 ${card}`}>
        <div>
          <p className="text-[10px] font-black uppercase tracking-[4px] text-[#e7c90a]">Apli Chat</p>
          <h1 className="text-3xl font-black mt-2">Iniciar sesión</h1>
          <p className={`text-xs mt-1 ${isLight ? 'text-gray-500' : 'text-white/50'}`}>
            Accede con tu cuenta de Google para entrar a tu CRM.
          </p>
        </div>

        <div className="flex justify-center min-h-[44px]">
          {googleClientId ? (
            <div ref={googleButtonRef} className="flex justify-center" />
          ) : googleError ? (
            <p className="text-xs text-red-500 text-center">{googleError}</p>
          ) : (
            <p className={`text-xs ${isLight ? 'text-gray-500' : 'text-white/50'}`}>
              Cargando acceso con Google…
            </p>
          )}
        </div>

        <div className={`flex items-center gap-3 text-[10px] uppercase tracking-widest ${divider}`}>
          <span className="h-px flex-1 bg-current opacity-25" />
          o con correo y contraseña
          <span className="h-px flex-1 bg-current opacity-25" />
        </div>

        <form onSubmit={submit} className="space-y-4">
          <label className={`block text-sm ${label}`}>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`mt-1 w-full rounded-xl border px-4 py-3 outline-none ${field}`}
              required
            />
          </label>
          <label className={`block text-sm ${label}`}>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`mt-1 w-full rounded-xl border px-4 py-3 outline-none ${field}`}
              required
            />
          </label>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#e7c90a] text-black font-black py-3 disabled:opacity-60"
          >
            {loading ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
};
