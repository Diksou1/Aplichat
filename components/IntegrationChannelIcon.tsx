import React, { useState } from 'react';

/** Prefijo correcto para assets en public/ (Vite: import.meta.env.BASE_URL). */
export function publicAssetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const p = path.startsWith('/') ? path : `/${path}`;
  if (base === '/') return p;
  return `${base.replace(/\/$/, '')}${p}`;
}

/**
 * Prueba varias rutas hasta que una PNG cargue.
 */
export const IntegrationChannelIcon: React.FC<{
  label: string;
  file: string;
  fallbackEmoji: string;
  className?: string;
}> = ({ label, file, fallbackEmoji, className = '' }) => {
  const candidates = [
    publicAssetUrl(`/images-redes/${file}`),
    publicAssetUrl(`/Images%20redes/${file}`),
    publicAssetUrl(`/Images redes/${file}`),
  ];
  const [index, setIndex] = useState(0);

  if (index >= candidates.length) {
    return (
      <span
        className={`flex w-full h-full items-center justify-center text-xl ${className}`}
        aria-hidden
      >
        {fallbackEmoji}
      </span>
    );
  }

  return (
    <img
      src={candidates[index]}
      alt={label}
      className={`w-full h-full object-contain p-1 ${className}`}
      onError={() => setIndex((i) => i + 1)}
    />
  );
};
