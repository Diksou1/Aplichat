import React from 'react';
import { UtensilsCrossed } from 'lucide-react';

/** Página neutra en la raíz del dominio de menús (sin CRM). */
export default function CatalogHostLanding() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center">
      <UtensilsCrossed className="w-12 h-12 text-red-600 mb-4" />
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Menú digital</h1>
      <p className="text-gray-600 max-w-md">
        Usa el enlace completo que te compartió el restaurante para ver su carta.
      </p>
    </div>
  );
}
