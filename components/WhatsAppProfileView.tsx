
import React, { useState, useEffect } from 'react';
import { 
  X, 
  Camera, 
  ChevronRight, 
  MapPin, 
  Mail, 
  Globe, 
  Info, 
  Tag, 
  Building2,
  Briefcase,
  ChevronLeft,
  Search,
  Plus,
  Trash2,
  Edit2,
  RefreshCcw
} from 'lucide-react';

interface BotProfile {
  name: string;
  avatar: string;
  about: string;
  address?: string;
  email?: string;
  websites?: string[];
  vertical?: string;
  description?: string;
}

interface WhatsAppProfileViewProps {
  onClose: () => void;
  onRefresh?: () => void;
  initialProfile?: BotProfile | null;
}

export const WhatsAppProfileView: React.FC<WhatsAppProfileViewProps> = ({ onClose, onRefresh, initialProfile }) => {
  const [profile, setProfile] = useState<BotProfile | null>(initialProfile || null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeSearch, setActiveSearch] = useState(false);

  useEffect(() => {
    if (initialProfile) {
      setProfile(initialProfile);
    }
  }, [initialProfile]);

  // Categorías de negocio comunes en WhatsApp
  const getCategoryName = (vertical?: string) => {
    const mapping: Record<string, string> = {
      "RETAIL": "Compras y ventas minoristas",
      "AUTO": "Servicios automotrices",
      "BEAUTY": "Belleza, cosmética y cuidado personal",
      "EDUCATION": "Educación",
      "FINANCE": "Finanzas",
      "FOOD_BEVERAGE": "Gastronomía",
      "HOTEL": "Hotelería",
      "HEALTH": "Salud y medicina",
      "NONPROFIT": "Organización sin fines de lucro",
      "PROF_SERVICES": "Servicios profesionales",
      "ENTERTAIN": "Entretenimiento y recreación",
      "TRAVEL": "Viajes y eventos",
      "HEALTHCARE": "Salud y medicina",
      "OTHER": "Otros"
    };
    return mapping[vertical || ""] || vertical || "Seleccionar categoría";
  };

  const META_EDIT_URL = "https://business.facebook.com/latest/settings/whatsapp_account/";

  return (
    <div className="fixed inset-0 z-[9999] bg-[#161616] flex flex-col overflow-hidden animate-in fade-in duration-300">
      {/* Header Full Width */}
      <div className="h-[64px] bg-[#1a1a1a] flex items-center px-4 md:px-20 shrink-0 border-b border-[#252524]">
        <div className="flex items-center gap-6 w-full max-w-5xl mx-auto">
          <X 
            className="w-6 h-6 cursor-pointer text-[#d1d7db] hover:text-white transition-colors" 
            onClick={onClose}
          />
          <div className="flex items-center gap-3">
            <span className="text-[19px] font-bold text-[#d1d7db]">Phone Profile</span>
            <button 
              onClick={() => {
                setIsRefreshing(true);
                onRefresh?.();
                setTimeout(() => setIsRefreshing(false), 1000);
              }}
              className={`p-1.5 rounded-full hover:bg-[#252524] transition-all text-[#8696a0] hover:text-[#00ff00] ${isRefreshing ? 'animate-spin text-[#00ff00]' : ''}`}
              title="Actualizar datos de Meta"
            >
              <RefreshCcw className="w-5 h-5" />
            </button>
          </div>
          <div className="ml-auto">
            <a 
              href={META_EDIT_URL} 
              target="_blank" 
              rel="noopener noreferrer"
              className="bg-[#00ff00] text-black px-8 py-2 rounded-full text-sm font-bold hover:bg-[#00cc00] transition-all flex items-center gap-2"
            >
              <Edit2 className="w-4 h-4" />
              Editar en Meta
            </a>
          </div>
        </div>
      </div>

      {/* Main Content Scrollable - Meta Developers Layout */}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#161616]">
        <div className="max-w-4xl mx-auto w-full px-6 py-10 space-y-10">
          <p className="text-[#8696a0] text-sm -mt-4">Choose the photo, name and number people see on WhatsApp.</p>

          {/* Foto del perfil */}
          <section className="space-y-4">
            <h3 className="text-[#e9edef] text-[16px] font-bold">Foto del perfil</h3>
            <p className="text-[#8696a0] text-sm">Se mostrará en tu perfil de empresa.</p>
            <div className="flex items-center gap-8">
              <div className="w-[120px] h-[120px] rounded-full overflow-hidden relative group">
                <img 
                  src={profile?.avatar || "https://picsum.photos/seed/bot/120"} 
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  <Camera className="w-6 h-6 text-white" />
                </div>
              </div>
              <button className="bg-[#1a1a1a] text-[#e9edef] border border-[#252524] px-4 py-2 rounded-lg text-sm font-bold hover:bg-[#252524] flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Elegir archivo
              </button>
            </div>
          </section>

          <div className="h-px bg-[#252524]"></div>

          {/* Nombre visible */}
          <section className="space-y-4">
            <h3 className="text-[#e9edef] text-[16px] font-bold">Nombre visible</h3>
            <div className="flex flex-col gap-3">
              <span className="text-[#d1d7db] text-[17px] font-medium">{profile?.name}</span>
              <button className="bg-[#1a1a1a] text-[#e9edef] border border-[#252524] px-4 py-2 rounded-lg text-sm font-bold hover:bg-[#252524] self-start">
                Editar
              </button>
            </div>
          </section>

          <div className="h-px bg-[#252524]"></div>

          {/* Cuenta de empresa oficial */}
          <section className="space-y-3">
            <h3 className="text-[#e9edef] text-[16px] font-bold flex items-center gap-2">
              Cuenta de empresa oficial
              <div className="w-4 h-4 bg-[#0095f6] rounded-full flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-2.5 h-2.5 text-white fill-current"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
              </div>
            </h3>
            <p className="text-[#8696a0] text-sm leading-relaxed">
              Una cuenta de empresa oficial tiene una marca de verificación azul junto a su nombre. Esto significa que WhatsApp confirmó que la cuenta pertenece a una marca auténtica y destacada. <button className="text-[#00ff00] hover:underline">Más información</button>
            </p>
            <button className="bg-[#1a1a1a] text-[#8696a0] border border-[#252524] px-4 py-2 rounded-lg text-sm font-bold cursor-not-allowed opacity-50">
              Enviar solicitud
            </button>
          </section>

          <div className="h-px bg-[#252524]"></div>

          {/* Información de la empresa */}
          <section className="space-y-8">
            <div>
              <h3 className="text-[#e9edef] text-[16px] font-bold">Información de la empresa</h3>
              <p className="text-[#8696a0] text-sm">Agrega algunos detalles sobre tu negocio</p>
            </div>

            <div className="space-y-6">
              {/* Categoría */}
              <div className="space-y-2">
                <label className="text-[13px] text-[#8696a0] font-bold uppercase tracking-wider">Categoría</label>
                <div className="bg-[#1a1a1a] border border-[#252524] rounded-xl p-4 flex justify-between items-center group hover:border-[#00ff00] transition-colors cursor-pointer">
                  <span className="text-[#d1d7db]">{getCategoryName(profile?.vertical)}</span>
                  <ChevronRight className="w-5 h-5 text-[#8696a0]" />
                </div>
              </div>

              {/* Descripción */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[13px] text-[#8696a0] font-bold uppercase tracking-wider">Descripción ∙ Opcional</label>
                  <span className="text-[11px] text-[#8696a0] tracking-widest">{profile?.description?.length || 0}/512</span>
                </div>
                <div className="bg-[#1a1a1a] border border-[#252524] rounded-xl p-4 min-h-[100px] group hover:border-[#00ff00] transition-colors">
                  <p className={`text-[#d1d7db] leading-relaxed ${!profile?.description ? 'opacity-40 italic' : ''}`}>
                    {profile?.description || "Ingresa la descripción comercial"}
                  </p>
                </div>
              </div>

              {/* Dirección */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[13px] text-[#8696a0] font-bold uppercase tracking-wider">Dirección ∙ Opcional</label>
                  <span className="text-[11px] text-[#8696a0] tracking-widest">{profile?.address?.length || 0}/256</span>
                </div>
                <div className="bg-[#1a1a1a] border border-[#252524] rounded-xl p-4 group hover:border-[#00ff00] transition-colors">
                  <p className="text-[#d1d7db] opacity-60">
                    {profile?.address || "Ingresa la dirección comercial"}
                  </p>
                </div>
              </div>

              {/* Email */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[13px] text-[#8696a0] font-bold uppercase tracking-wider">Correo electrónico ∙ Opcional</label>
                  <span className="text-[11px] text-[#8696a0] tracking-widest">{profile?.email?.length || 0}/128</span>
                </div>
                <div className="bg-[#1a1a1a] border border-[#252524] rounded-xl p-4 group hover:border-[#00ff00] transition-colors text-[#d1d7db]">
                  {profile?.email || "Ingresa el correo electrónico del negocio"}
                </div>
              </div>

              {/* Sitios Web */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[13px] text-[#8696a0] font-bold uppercase tracking-wider">Sitio web ∙ Opcional</label>
                    <span className="text-[11px] text-[#8696a0] tracking-widest">{profile?.websites?.[0]?.length || 0}/256</span>
                  </div>
                  <div className="bg-[#1a1a1a] border border-[#252524] rounded-xl p-4 group hover:border-[#00ff00] transition-colors text-[#d1d7db]">
                    {profile?.websites?.[0] || "https://www.ejemplo.com"}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[13px] text-[#8696a0] font-bold uppercase tracking-wider">Sitio web ∙ Opcional</label>
                    <span className="text-[11px] text-[#8696a0] tracking-widest">{profile?.websites?.[1]?.length || 0}/256</span>
                  </div>
                  <div className="bg-[#1a1a1a] border border-[#252524] rounded-xl p-4 group hover:border-[#00ff00] transition-colors text-[#d1d7db]">
                    {profile?.websites?.[1] || "https://www.ejemplo.com"}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Footer - Estilo Meta */}
          <div className="pt-10 pb-20 flex justify-end gap-3">
             <button 
               className="px-6 py-2 rounded-lg text-[#e9edef] font-bold hover:bg-[#252524] transition-colors"
               onClick={onClose}
             >
               Cancelar
             </button>
             <a 
               href={META_EDIT_URL} 
               target="_blank" 
               rel="noopener noreferrer"
               className="px-8 py-2 bg-[#00ff00] text-black rounded-lg font-bold hover:bg-[#00cc00] transition-colors flex items-center gap-2"
             >
               <Edit2 className="w-4 h-4" />
               Editar en Meta
             </a>
          </div>
        </div>
      </div>
    </div>
  );
};
