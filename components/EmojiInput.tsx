// Input component that displays emojis as SVG images (like WhatsApp Web)
// Uses contentEditable instead of input for better emoji cursor alignment
import React, { useEffect, useRef, useState, useCallback } from 'react';
import twemoji from 'twemoji';
import DOMPurify from 'dompurify';

interface EmojiInputProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  placeholder?: string;
  className?: string;
}

export const EmojiInput: React.FC<EmojiInputProps> = ({
  value,
  onChange,
  onKeyDown,
  placeholder = 'Mensaje',
  className = ''
}) => {
  const editableRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = useState(false);
  const originalTextRef = useRef<string>(''); // Guardar texto original antes de parsear
  
  // Detectar si el contentEditable está realmente vacío
  const isEmpty = useCallback((el: HTMLElement): boolean => {
    if (!el) return true;
    const text = el.textContent?.trim() || '';
    const hasImages = el.querySelectorAll('img.emoji').length > 0;
    return text === '' && !hasImages;
  }, []);
  
  // Limpiar el input - solo eliminar divs vacíos (WhatsApp NO usa ZWSP ni hacks)
  const cleanInput = useCallback((el: HTMLElement) => {
    if (!el) return;
    
    // Eliminar divs vacíos (Chrome los inserta con pre-wrap)
    el.querySelectorAll('div').forEach(div => {
      if (div.innerHTML === '<br>' || div.textContent?.trim() === '') {
        div.remove();
      }
    });
  }, []);
  
  // Autosize CORRECTO (controla el wrapper, NO el contentEditable) - SOLUCIÓN WHATSAPP
  const autoResize = useCallback(() => {
    if (!editableRef.current || !wrapperRef.current) return;
    
    const input = editableRef.current;
    const wrapper = wrapperRef.current;
    
    // Limpiar DOM básico (solo divs vacíos)
    cleanInput(input);
    
    // Reset height del wrapper para obtener scrollHeight preciso
    wrapper.style.height = 'auto';
    
    // Calcular nueva altura basada en el scrollHeight del input
    const scrollHeight = input.scrollHeight;
    const maxHeight = 130; // WhatsApp usa ~130px
    const minHeight = 22; // line-height
    
    // Aplicar altura al WRAPPER (sin transición)
    const newHeight = Math.min(Math.max(scrollHeight, minHeight), maxHeight);
    wrapper.style.height = `${newHeight}px`;
    
    // Configurar overflow del wrapper
    if (newHeight >= maxHeight) {
      wrapper.style.overflowY = 'auto';
    } else {
      wrapper.style.overflowY = 'hidden';
    }
  }, [cleanInput]);
  
  // Forzar limpieza cuando queda vacío - SOLUCIÓN WHATSAPP
  // Solo limpiar DOM, WhatsApp NO usa ZWSP ni hacks
  const forceCleanEmpty = useCallback((el: HTMLElement) => {
    if (!el) return;
    if (isEmpty(el)) {
      cleanInput(el); // Solo limpiar DOM básico
      // Ajustar altura del wrapper
      autoResize();
    }
  }, [isEmpty, autoResize, cleanInput]);

  // Extract original text with emojis from contentEditable
  const extractOriginalText = useCallback((el: HTMLElement): string => {
    if (!el) return '';
    
    let text = '';
    
    const walker = document.createTreeWalker(
      el,
      NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
      null
    );
    
    let node;
    while (node = walker.nextNode()) {
      if (node.nodeType === Node.TEXT_NODE) {
        const textContent = node.textContent || '';
        text += textContent;
      } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'IMG') {
        const img = node as HTMLImageElement;
        const alt = img.alt || img.getAttribute('alt') || '';
        if (alt) {
          text += alt;
        } else {
          const dataEmoji = img.getAttribute('data-emoji') || '';
          if (dataEmoji) {
            text += dataEmoji;
          }
        }
      }
    }
    
    return text;
  }, []);

  // Posicionar cursor al final del contenido
  const placeCaretAtEnd = useCallback((element: HTMLElement) => {
    if (!element) return;
    
    const range = document.createRange();
    const selection = window.getSelection();
    
    if (!selection) return;
    
    // Si el elemento está vacío, no hacer nada
    if (element.childNodes.length === 0) return;
    
    // Obtener el último nodo
    const lastNode = element.lastChild;
    if (!lastNode) return;
    
    // Si el último nodo es una imagen (emoji), posicionar después de ella
    if (lastNode.nodeType === Node.ELEMENT_NODE && (lastNode as HTMLElement).tagName === 'IMG') {
      // Verificar si ya hay un nodo de texto después
      const nextSibling = lastNode.nextSibling;
      if (nextSibling && nextSibling.nodeType === Node.TEXT_NODE) {
        // Usar el nodo de texto existente
        range.setStart(nextSibling, 0);
        range.collapse(true);
      } else {
        // Insertar un nodo de texto vacío después de la última imagen para el cursor
        const textNode = document.createTextNode('\u200B'); // Zero Width Space invisible
        element.appendChild(textNode);
        range.setStart(textNode, 1);
        range.collapse(true);
      }
    } else if (lastNode.nodeType === Node.TEXT_NODE) {
      // Si es un nodo de texto, posicionar al final (ignorar ZWSP si existe)
      const textContent = lastNode.textContent || '';
      const position = textContent.replace(/\u200B/g, '').length;
      range.setStart(lastNode, position);
      range.collapse(true);
    } else {
      // Para otros nodos, seleccionar todo y colapsar al final
      range.selectNodeContents(element);
      range.collapse(false);
    }
    
    // Aplicar la selección
    selection.removeAllRanges();
    selection.addRange(range);
    
    // NO llamar focus() aquí: en móvil abre el teclado al abrir un chat.
    // Solo reposicionar caret si el usuario ya está escribiendo.
    if (document.activeElement !== element) {
      return;
    }
  }, []);

  // Parse emojis in the contentEditable element
  const parseEmojisInElement = useCallback((element: HTMLElement) => {
    if (element) {
      const originalText = element.textContent || '';
      originalTextRef.current = originalText;
      
      // Limpiar imágenes de emojis anteriores para evitar duplicados
      const existingEmojis = element.querySelectorAll('img.emoji');
      existingEmojis.forEach(img => {
        const imgElement = img as HTMLImageElement;
        const alt = imgElement.alt || imgElement.getAttribute('alt') || '';
        if (alt) {
          const textNode = document.createTextNode(alt);
          imgElement.parentNode?.replaceChild(textNode, imgElement);
        } else {
          imgElement.remove();
        }
      });
      
      // Parsear emojis - Twemoji mantendrá el alt con el emoji original
      twemoji.parse(element, {
        folder: 'svg',
        ext: '.svg',
        className: 'emoji',
        size: 'svg'
      });
      
      // CRÍTICO: Posicionar cursor al final después de parsear emojis
      // Esto asegura que el cursor se mantenga visible y al final
      setTimeout(() => {
        placeCaretAtEnd(element);
      }, 0);
    }
  }, [placeCaretAtEnd]);

  // Update content when value changes externally
  useEffect(() => {
    if (editableRef.current) {
      // Si el valor es vacío, limpiar completamente el contentEditable
      if (value === '' || !value) {
        // Limpiar cuando está vacío (WhatsApp NO usa ZWSP ni hacks)
        editableRef.current.innerHTML = '';
        originalTextRef.current = '';
        // Asegurar que el placeholder se muestre
        setIsFocused(false);
        // Ajustar altura del wrapper
        autoResize();
        return;
      }
      
      // Get current text content (without emoji images)
      const currentText = extractOriginalText(editableRef.current);
      
      // Only update if the content is different to avoid cursor jumps
      if (currentText !== value) {
        // Limpiar primero para evitar contenido duplicado
        editableRef.current.textContent = '';
        editableRef.current.innerHTML = '';
        
        // Update content
        editableRef.current.textContent = value;
        originalTextRef.current = value;
        
        // Re-parse emojis
        parseEmojisInElement(editableRef.current);
        
        // Ajustar altura después de actualizar
        setTimeout(() => {
          autoResize();
        }, 0);
      }
    }
  }, [value, parseEmojisInElement, extractOriginalText, autoResize, placeCaretAtEnd]);

  // Handle input changes
  const handleInput = useCallback(() => {
    if (editableRef.current) {
      const element = editableRef.current;
      
      // Limpiar DOM básico (solo divs vacíos)
      cleanInput(element);
      
      // Si está vacío después del input, limpiar
      if (isEmpty(element)) {
        forceCleanEmpty(element);
        originalTextRef.current = '';
        onChange('');
        return;
      }
      
      // Capturar el texto INMEDIATAMENTE antes de parsear
      const rawText = element.textContent || '';
      
      // Si hay imágenes ya parseadas, necesitamos reconstruir desde ellas
      const images = element.querySelectorAll('img.emoji');
      let text = rawText;
      
      if (images.length > 0 && rawText.length === 0) {
        // Solo hay imágenes, extraer de sus alt
        text = extractOriginalText(element);
      } else if (images.length > 0) {
        // Hay texto e imágenes mezclados, reconstruir
        text = extractOriginalText(element);
      }
      
      originalTextRef.current = text;
      onChange(text);
      
      // Ajustar altura INMEDIATAMENTE antes de parsear emojis
      autoResize();
      
      // Re-parse emojis after text change (esto convertirá Unicode a imágenes)
      setTimeout(() => {
        if (editableRef.current && !isEmpty(editableRef.current)) {
          parseEmojisInElement(editableRef.current);
          // Ajustar altura DESPUÉS de parsear emojis (puede cambiar ligeramente)
          autoResize();
          // Asegurar que el cursor se mantenga visible y al final
          placeCaretAtEnd(editableRef.current);
        }
      }, 0);
    }
  }, [onChange, parseEmojisInElement, extractOriginalText, isEmpty, forceCleanEmpty, cleanInput, autoResize, placeCaretAtEnd]);

  // Handle paste
  const handlePaste = useCallback((e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, text);
    
    // Ajustar altura después de pegar
    setTimeout(() => {
      if (editableRef.current) {
        autoResize();
      }
    }, 0);
  }, [autoResize]);

  // Handle key down
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    // Controlar Backspace explícitamente - SOLUCIÓN WHATSAPP
    if (e.key === 'Backspace' && editableRef.current) {
      const element = editableRef.current;
      // Verificar si está vacío
      if (element.textContent?.trim() === '' && 
          element.querySelectorAll('img.emoji').length === 0) {
        e.preventDefault();
        element.innerHTML = '';
        autoResize();
        return;
      }
    }
    
    // Handle Enter key - solo enviar si NO está presionado Shift
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (onKeyDown) {
        onKeyDown(e);
      }
      return;
    }
    
    // Shift + Enter: permitir nueva línea (no hacer nada, dejar que el navegador maneje)
    if (e.key === 'Enter' && e.shiftKey) {
      // No prevenir el comportamiento por defecto, permitir nueva línea
      // No llamar a onKeyDown para evitar enviar el mensaje
      return;
    }
    
    // Let other keys work normally
    if (onKeyDown) {
      onKeyDown(e);
    }
  }, [onKeyDown, autoResize]);

  // Handle focus
  const handleFocus = useCallback(() => {
    setIsFocused(true);
    
    // Limpiar DOM básico al enfocar (WhatsApp NO usa ZWSP ni hacks)
    if (editableRef.current) {
      cleanInput(editableRef.current);
    }
    
    // Ajustar altura al enfocar
    setTimeout(() => {
      autoResize();
    }, 0);
  }, [autoResize, cleanInput]);

  // Handle blur
  const handleBlur = useCallback(() => {
    setIsFocused(false);
  }, []);

  // Ajustar altura inicial y cuando cambie el contenido
  useEffect(() => {
    autoResize();
  }, [autoResize]);

  return (
    <div
      ref={wrapperRef}
      className="input-wrapper flex-1"
      style={{
        maxHeight: '130px',     // WhatsApp usa ~130px
        overflowY: 'auto',
        overflowX: 'hidden',
        display: 'block',       // NO flex
        width: '100%'
      }}
    >
      <div
        ref={editableRef}
        contentEditable
        spellCheck={false}
        onInput={handleInput}
        onPaste={handlePaste}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className={`message-input bg-transparent text-white text-[15px] outline-none ${className} ${
          !value && !isFocused ? 'empty' : ''
        }`}
        style={{
          fontSize: '15px',      // Medidas exactas WhatsApp
          lineHeight: '22px',    // CLAVE: altura de línea exacta
          paddingTop: '6px',    // CLAVE: centra visualmente
          paddingBottom: '6px', // CLAVE: centra visualmente
          minHeight: '22px',     // Mínimo = line-height
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          paddingLeft: '0',
          paddingRight: '0',
          margin: '0',
          caretColor: '#ffffff',
          width: '100%',
          textAlign: 'left',
          resize: 'none'
          // SIN height, SIN overflow - el wrapper lo controla
          // WhatsApp NO controla el cursor, controla el espacio alrededor del texto
        }}
        data-placeholder={!value && !isFocused ? placeholder : ''}
      />
    </div>
  );
};
