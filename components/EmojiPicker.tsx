import React, { useRef, useEffect } from 'react';
import { Search, Smile, Users, Leaf, Coffee, MapPin, Activity, Lightbulb, Hash, Flag } from 'lucide-react';
import { emojiCategories, emojisByCategory } from './emojiData';

interface EmojiPickerProps {
  show: boolean;
  onClose: () => void;
  onEmojiSelect: (emoji: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  activeCategory: string;
  onCategoryChange: (categoryId: string) => void;
  position?: 'bottom' | 'left' | 'right' | 'top';
  className?: string;
}

export const EmojiPicker: React.FC<EmojiPickerProps> = ({
  show,
  onClose,
  onEmojiSelect,
  searchQuery,
  onSearchChange,
  activeCategory,
  onCategoryChange,
  position = 'bottom',
  className = ''
}) => {
  const pickerRef = useRef<HTMLDivElement>(null);

  // Reposicionamiento dinámico como WhatsApp - calcula posición antes de renderizar
  useEffect(() => {
    if (!show || !pickerRef.current) {
      console.log('🎯 EmojiPicker useEffect - show:', show, 'pickerRef.current:', !!pickerRef.current);
      return;
    }

    const picker = pickerRef.current;
    console.log('🎯 EmojiPicker useEffect - Iniciando cálculo de posición');
    
    // ✅ Buscar el botón del emoji (puede estar en un portal, así que buscar por atributo)
    let container: HTMLElement | null = null;
    
    // Primero intentar obtener del parentElement (si no está en portal)
    if (picker.parentElement && picker.parentElement !== document.body) {
      container = picker.parentElement as HTMLElement;
      console.log('🎯 EmojiPicker - Usando parentElement como container');
    } else {
      // Si está en portal, buscar el botón por su atributo data-emoji-button
      container = document.querySelector('[data-emoji-button="true"]') as HTMLElement;
      console.log('🎯 EmojiPicker - Buscando botón por data-emoji-button:', !!container);
    }
    
    if (!container) {
      console.error('❌ EmojiPicker: No se encontró el botón contenedor');
      // Intentar buscar de otra manera
      const allButtons = document.querySelectorAll('button');
      console.log('🎯 EmojiPicker - Total de botones encontrados:', allButtons.length);
      return;
    }
    
    console.log('✅ EmojiPicker - Botón encontrado, calculando posición');

    // Obtener posición del contenedor (botón)
    const containerRect = container.getBoundingClientRect();
    const pickerHeight = 320; // altura del picker
    const pickerWidth = 340; // ancho del picker
    const margin = 8; // espacio entre botón y picker

    let top: number;
    let left: number;

    if (position === 'top') {
      // Intentar aparecer arriba
      const spaceAbove = containerRect.top;
      const spaceBelow = window.innerHeight - containerRect.bottom;

      if (spaceAbove >= pickerHeight + margin) {
        // Hay espacio arriba, aparecer arriba
        top = containerRect.top - pickerHeight - margin;
        picker.classList.remove('top-full', 'mt-2');
        picker.classList.add('bottom-full', 'mb-2');
      } else if (spaceBelow >= pickerHeight + margin) {
        // No hay espacio arriba, pero sí abajo, aparecer abajo
        top = containerRect.bottom + margin;
        picker.classList.remove('bottom-full', 'mb-2');
        picker.classList.add('top-full', 'mt-2');
      } else {
        // No hay espacio ni arriba ni abajo, ajustar a lo disponible
        if (spaceBelow > spaceAbove) {
          top = containerRect.bottom + margin;
          picker.classList.remove('bottom-full', 'mb-2');
          picker.classList.add('top-full', 'mt-2');
        } else {
          top = Math.max(0, containerRect.top - pickerHeight - margin);
          picker.classList.remove('top-full', 'mt-2');
          picker.classList.add('bottom-full', 'mb-2');
        }
      }
    } else {
      // position === 'bottom' - aparecer debajo
      const spaceBelow = window.innerHeight - containerRect.bottom;
      
      if (spaceBelow >= pickerHeight + margin) {
        // Hay espacio abajo, aparecer abajo
        top = containerRect.bottom + margin;
        picker.classList.remove('bottom-full', 'mb-2');
        picker.classList.add('top-full', 'mt-2');
      } else {
        // No hay espacio abajo, aparecer arriba
        top = containerRect.top - pickerHeight - margin;
        picker.classList.remove('top-full', 'mt-2');
        picker.classList.add('bottom-full', 'mb-2');
      }
    }

    // Calcular left (alineación)
    if (className.includes('right-0')) {
      left = containerRect.right - pickerWidth;
    } else {
      left = containerRect.left;
    }

    // Asegurar que no se salga por los lados
    if (left + pickerWidth > window.innerWidth) {
      left = window.innerWidth - pickerWidth - margin;
    }
    if (left < 0) {
      left = margin;
    }

    // Aplicar posición fija calculada (más confiable que absolute para evitar overflow)
    picker.style.position = 'fixed';
    picker.style.top = `${Math.max(0, top)}px`;
    picker.style.left = `${Math.max(0, left)}px`;
    picker.style.zIndex = '99999'; // ✅ z-index MUY alto para estar por encima de todo (incluyendo canvas y transforms)
    picker.style.width = '340px'; // ✅ Asegurar tamaño explícito
    picker.style.height = '320px'; // ✅ Asegurar tamaño explícito
    picker.style.backgroundColor = '#233138'; // ✅ Asegurar fondo sólido
    picker.style.display = 'flex'; // ✅ Asegurar display
    picker.style.flexDirection = 'column'; // ✅ Asegurar flex direction
    picker.style.pointerEvents = 'auto'; // ✅ Asegurar que reciba clicks
    picker.style.borderRadius = '8px'; // ✅ Asegurar border radius
    picker.style.boxShadow = '0 10px 40px rgba(0,0,0,0.4)'; // ✅ Asegurar sombra
    
    console.log('✅ EmojiPicker - Posición aplicada:', {
      top: `${Math.max(0, top)}px`,
      left: `${Math.max(0, left)}px`,
      zIndex: '99999',
      position: 'fixed',
      width: '340px',
      height: '320px',
      backgroundColor: '#233138'
    });
  }, [show, position, className]);

  // ✅ NO retornar null aquí - necesitamos que el componente se monte para que el useEffect funcione
  // El useEffect necesita el ref para calcular la posición
  if (!show) {
    // Si no se muestra, retornar un div invisible para mantener el ref
    return null;
  }

  const getPositionClasses = () => {
    switch (position) {
      case 'left':
        return 'absolute right-full mr-2 top-0';
      case 'right':
        return 'absolute left-full ml-2 top-0';
      case 'top':
        // Inicialmente aparece arriba del botón (bottom-full)
        // Se ajustará automáticamente si se sale de la pantalla
        if (className.includes('right-0')) {
          return 'absolute bottom-full right-0 mb-2';
        }
        return 'absolute bottom-full left-0 mb-2';
      case 'bottom':
      default:
        // Aparece debajo del botón (top-full = debajo del elemento) - ESTABLE
        if (className.includes('right-0')) {
          return 'absolute top-full right-0 mt-2';
        }
        return 'absolute top-full left-0 mt-2';
    }
  };

  const getIcon = (iconType: string) => {
    switch (iconType) {
      case 'smile': return <Smile className="w-4 h-4" />;
      case 'users': return <Users className="w-4 h-4" />;
      case 'leaf': return <Leaf className="w-4 h-4" />;
      case 'coffee': return <Coffee className="w-4 h-4" />;
      case 'map-pin': return <MapPin className="w-4 h-4" />;
      case 'activity': return <Activity className="w-4 h-4" />;
      case 'lightbulb': return <Lightbulb className="w-4 h-4" />;
      case 'hash': return <Hash className="w-4 h-4" />;
      case 'flag': return <Flag className="w-4 h-4" />;
      default: return <Smile className="w-4 h-4" />;
    }
  };

  return (
    <>
      {/* Overlay para cerrar al hacer click fuera - va FUERA del picker */}
      {/* ✅ pointer-events: auto para poder cerrar, pero z-index menor que el picker */}
      <div 
        className="fixed inset-0 z-40"
        style={{ pointerEvents: 'auto' }} // ✅ SÍ debe recibir clicks para cerrar
        onMouseDown={(e) => {
          // ✅ Prevenir que el overlay cause blur en el editor
          e.preventDefault();
        }}
        onClick={(e) => {
          // ✅ Solo cerrar si el click NO fue en el picker
          const target = e.target as HTMLElement;
          if (target && !target.closest('[data-emoji-picker]')) {
            onClose();
          }
        }}
      />
      {/* Emoji Picker - posición fija calculada dinámicamente (estilo WhatsApp) */}
      <div 
        ref={pickerRef}
        data-emoji-picker="true"
        className={`bg-[#233138] border border-[#1a1a1a] rounded-lg shadow-2xl flex flex-col ${className}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation(); // ✅ CLAVE: Prevenir que el click llegue a handleClickOutside
        }}
        onMouseDown={(e) => {
          e.preventDefault(); // ✅ Prevenir que el picker robe el foco
          e.stopPropagation(); // ✅ CLAVE: Prevenir que el click llegue a handleClickOutside
        }}
        style={{
          position: 'fixed',
          zIndex: 99999, // ✅ z-index MUY alto para estar por encima de todo
          pointerEvents: 'auto', // ✅ El picker SÍ debe recibir clicks
          width: '340px', // ✅ Tamaño explícito
          height: '320px', // ✅ Tamaño explícito
          backgroundColor: '#233138', // ✅ Fondo sólido explícito
          borderRadius: '8px', // ✅ Border radius explícito
          boxShadow: '0 10px 40px rgba(0,0,0,0.4)', // ✅ Sombra para visibilidad
          display: 'flex', // ✅ Display explícito
          flexDirection: 'column', // ✅ Flex direction explícito
          overflow: 'hidden' // ✅ Evitar overflow
        }}
      >
        {/* Barra de búsqueda de emojis */}
        <div className="p-2 border-b border-[#1a1a1a]">
          <div className="bg-[#1a1a1a] rounded-lg flex items-center px-3 py-1.5">
            <Search className="w-4 h-4 text-white/70 mr-2" />
            <input 
              type="text" 
              placeholder="Buscar emojis..."
              className="flex-1 bg-transparent text-white text-sm outline-none placeholder-white/50"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onMouseDown={(e) => {
                e.preventDefault(); // CLAVE: Prevenir que el input robe el foco
                e.stopPropagation();
              }}
              onFocus={(e) => {
                e.preventDefault(); // CLAVE: Prevenir que el input robe el foco
                e.target.blur(); // Forzar blur inmediatamente
              }}
              tabIndex={-1} // CLAVE: Hacer el input no-focusable
            />
          </div>
        </div>
        
        {/* Tabs de categorías */}
        <div className="flex items-center gap-0.5 px-1.5 py-1.5 border-b border-[#1a1a1a] overflow-x-auto no-scrollbar">
          {emojiCategories.map(category => (
            <button
              key={category.id}
              onClick={() => onCategoryChange(category.id)}
              onMouseDown={(e) => {
                e.preventDefault(); // CLAVE: Prevenir que el click robe el foco
                e.stopPropagation();
              }}
              className={`shrink-0 p-1.5 rounded transition-colors flex items-center justify-center ${activeCategory === category.id ? 'bg-[#0d0f0f] text-[#00ff00] border-b-2 border-[#00ff00]' : 'hover:bg-[#0d0f0f] text-white/70'}`}
              title={category.name}
              tabIndex={-1} // CLAVE: Hacer el botón no-focusable
            >
              {getIcon(category.iconType)}
            </button>
          ))}
        </div>
        
        {/* Grid de emojis - más compacto como WhatsApp */}
        <div 
          data-emoji-picker
          className="flex-1 overflow-y-auto p-1 custom-scrollbar"
          style={{ pointerEvents: 'auto' }} // Habilitar eventos solo en el picker
          onMouseDown={(e) => {
            e.preventDefault(); // CLAVE: Prevenir que el click robe el foco
            e.stopPropagation();
          }}
        >
          <div className="grid grid-cols-8 gap-0">
            {(searchQuery 
              ? emojisByCategory[activeCategory]?.filter(emoji => 
                  searchQuery.length === 0 || emoji.includes(searchQuery)
                ) || []
              : emojisByCategory[activeCategory] || []
            ).map((emoji, idx) => {
              // VALIDACIÓN CRÍTICA: Asegurar que emoji es un string individual
              const emojiString = typeof emoji === 'string' ? emoji : String(emoji);
              if (!emojiString || emojiString.length === 0) {
                return null; // No renderizar si el emoji es inválido
              }
              
              return (
                <button
                  key={`${activeCategory}-${idx}`}
                  onMouseDown={(e) => {
                    // ✅ CRÍTICO: preventDefault() BLOQUEA el comportamiento por defecto del navegador
                    // Esto evita que Chrome inserte el emoji automáticamente (causa duplicados)
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onClick={(e) => {
                    // ✅ CRÍTICO: preventDefault() también en onClick para doble seguridad
                    e.preventDefault();
                    e.stopPropagation();
                    
                    // CAPTURAR EL EMOJI DEL BOTÓN ESPECÍFICO (no del contenedor)
                    const button = e.currentTarget as HTMLButtonElement;
                    const emojiValue = button.getAttribute('data-emoji');
                    
                    // VALIDACIÓN: Solo enviar si es un string válido y no es muy largo
                    if (emojiValue && typeof emojiValue === 'string' && emojiValue.length > 0 && emojiValue.length <= 10) {
                      // Llamar al callback con SOLO este emoji
                      onEmojiSelect(emojiValue);
                    } else {
                      console.error('EmojiPicker: emoji inválido capturado:', emojiValue);
                    }
                  }}
                  className="text-lg hover:bg-[#0d0f0f] rounded p-0.5 transition-colors twemoji-button flex items-center justify-center aspect-square min-h-[32px]"
                  title={emojiString}
                  data-emoji={emojiString}
                  tabIndex={-1} // CLAVE: Hacer el botón no-focusable
                >
                  {emojiString}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};

