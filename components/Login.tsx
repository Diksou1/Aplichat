import React, { useState } from 'react';

interface LoginProps {
  onLogin: (authData: any) => void;
  apiBaseUrl: string;
}

export const Login: React.FC<LoginProps> = ({ onLogin, apiBaseUrl }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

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

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-md bg-white/5 border border-white/10 rounded-3xl p-8 space-y-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[4px] text-[#e7c90a]">Apli Chat</p>
          <h1 className="text-3xl font-black mt-2">Iniciar sesión</h1>
        </div>
        <label className="block text-sm">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-xl bg-black/40 border border-white/10 px-4 py-3 outline-none"
            required
          />
        </label>
        <label className="block text-sm">
          Contraseña
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-xl bg-black/40 border border-white/10 px-4 py-3 outline-none"
            required
          />
        </label>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[#e7c90a] text-black font-black py-3 disabled:opacity-60"
        >
          {loading ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  );
};
