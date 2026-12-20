// Image Editor Component - Opens when selecting an image to send
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  RotateCcw, 
  Crop, 
  Wand2, 
  Edit3, 
  Type, 
  Square, 
  Sparkles, 
  Smile, 
  Download,
  Settings,
  Plus,
  RotateCw,
  RotateCcw as RotateLeft,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Trash2,
  ChevronDown,
  Users,
  Leaf,
  Coffee,
  MapPin,
  Activity,
  Lightbulb,
  Hash,
  Flag,
  Search,
  Maximize2,
  Circle,
  Minus,
  ArrowRight
} from 'lucide-react';
import { EmojiPicker } from './EmojiPicker';

// Componente para renderizar preview pixelado en tiempo real
const BlurPixelatedPreview: React.FC<{
  imageUrl: string;
  x: number;
  y: number;
  width: number;
  height: number;
  pixelateIntensity: number;
  imgRect: DOMRect;
  containerRect: DOMRect;
  scaleX: number;
  scaleY: number;
}> = ({ imageUrl, x, y, width, height, pixelateIntensity, imgRect, containerRect, scaleX, scaleY }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Calcular dimensiones en pantalla
      const screenWidth = width * scaleX;
      const screenHeight = height * scaleY;

      canvas.width = screenWidth;
      canvas.height = screenHeight;

      // Las coordenadas x, y, width, height están en píxeles de imagen natural
      // Necesitamos calcular las coordenadas en la imagen cargada
      const imgNaturalWidth = img.naturalWidth || img.width;
      const imgNaturalHeight = img.naturalHeight || img.height;
      
      // Calcular el factor de escala entre la imagen natural y la mostrada en pantalla
      const imgToScreenScaleX = imgRect.width / imgNaturalWidth;
      const imgToScreenScaleY = imgRect.height / imgNaturalHeight;
      
      // Coordenadas en la imagen natural (que es lo que tenemos en x, y, width, height)
      const sourceX = Math.max(0, Math.floor(x));
      const sourceY = Math.max(0, Math.floor(y));
      const sourceWidth = Math.min(width, imgNaturalWidth - sourceX);
      const sourceHeight = Math.min(height, imgNaturalHeight - sourceY);

      if (sourceWidth > 0 && sourceHeight > 0) {
        // Paso 1: Downscale (reducir resolución) - factor de pixelado
        const pixelatedWidth = Math.max(1, Math.floor(sourceWidth / pixelateIntensity));
        const pixelatedHeight = Math.max(1, Math.floor(sourceHeight / pixelateIntensity));

        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = pixelatedWidth;
        tempCanvas.height = pixelatedHeight;
        const tempCtx = tempCanvas.getContext('2d');
        
        if (tempCtx) {
          // Dibujar área reducida directamente desde la imagen
          tempCtx.imageSmoothingEnabled = false;
          tempCtx.drawImage(
            img,
            sourceX, sourceY, sourceWidth, sourceHeight,
            0, 0, pixelatedWidth, pixelatedHeight
          );

          // Paso 2: Upscale sin suavizado (nearest-neighbor)
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            tempCanvas,
            0, 0, pixelatedWidth, pixelatedHeight,
            0, 0, screenWidth, screenHeight
          );
        }
      }
    };
    img.src = imageUrl;
  }, [imageUrl, x, y, width, height, pixelateIntensity, imgRect, containerRect, scaleX, scaleY]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ imageRendering: 'pixelated' }}
    />
  );
};

interface ImageItem {
  id: string;
  file: File;
  preview: string; // Base64 data URL para preview
  text: string;
  editedPreview?: string; // Base64 data URL para edición
}

interface ImageEditorProps {
  imageFile: File;
  imageFiles?: File[];
  onClose: () => void;
  onSave: (items: ImageItem[]) => void;
  stickerMode?: boolean;
}

interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

type FilterType = 'none' | 'pop' | 'bw' | 'cold' | 'chrome' | 'cinema';
type FontFamily = 'Sans Serif' | 'Serif' | 'Norican' | 'Bryndan Write' | 'Oswald';
type TextAlign = 'left' | 'center' | 'right';
type ShapeType = 'rectangle' | 'circle' | 'line' | 'arrow';

// Snapshot del estado de edición (para "viaje en el tiempo")
interface TextEditSnapshot {
  contentHTML: string; // Contenido HTML del editor
  caretRange: Range | null; // Posición del caret
  text: string; // Texto plano
}

// ❌ ELIMINADO: TextMode y snapshot - duplicaban estados existentes
// Estado se determina por: activeTextId !== null (editando) vs null (objeto)

interface TextElement {
  id: string;
  text: string;
  x: number; // Posición en coordenadas de imagen natural
  y: number;
  fontSize: number;
  color: string;
  fontFamily: FontFamily;
  align: TextAlign;
  backgroundColor?: string; // Color de fondo del texto
  rotation?: number; // Rotación en grados
  scale?: number; // Escala (1 = 100%)
  // ❌ ELIMINADO: mode y snapshot - redundantes con activeTextId
}

interface ShapeElement {
  id: string;
  type: ShapeType;
  x: number; // Posición en coordenadas de imagen natural
  y: number;
  width: number;
  height: number;
  fillColor?: string; // Color de relleno (undefined = invisible/transparente)
  strokeColor?: string; // Color de borde (undefined = invisible/transparente)
  strokeWidth: number; // Grosor del borde
  rotation?: number; // Rotación en grados
}

type BlurType = 'light' | 'strong';

interface BlurArea {
  id: string;
  x: number; // Posición en coordenadas de imagen natural
  y: number;
  width: number;
  height: number;
  blurType: BlurType; // Tipo de desenfoque
  pixelateIntensity?: number; // Intensidad de pixelado (1-50, solo para blurType === 'strong')
}

interface EmojiElement {
  id: string;
  emoji: string; // El emoji como string
  x: number; // Posición en coordenadas de imagen natural
  y: number;
  fontSize: number; // Tamaño del emoji
  rotation?: number; // Rotación en grados
  scale?: number; // Escala (1 = 100%)
}

interface ImageState {
  rotation: number;
  cropArea: CropArea | null;
  originalPreview: string;
  filter: FilterType;
  paintData?: string; // Base64 del canvas de pintura
  texts: TextElement[]; // Múltiples textos sobre la imagen
  shapes: ShapeElement[]; // Múltiples formas sobre la imagen
  blurAreas: BlurArea[]; // Áreas de desenfoque
  emojis: EmojiElement[]; // Emojis sobre la imagen
}

interface CropOverlayProps {
  cropArea: CropArea;
  imageRef: HTMLImageElement;
  containerRef: HTMLDivElement;
  onHandleMouseDown: (e: React.MouseEvent, handle: string) => void;
  stickerMode?: boolean;
}

const CropOverlay: React.FC<CropOverlayProps> = ({ cropArea, imageRef, containerRef, onHandleMouseDown, stickerMode = false }) => {
  const containerRect = containerRef.getBoundingClientRect();
  const imgRect = imageRef.getBoundingClientRect();
  
  // Calcular escala entre imagen natural y renderizada
  const scaleX = imgRect.width / imageRef.naturalWidth;
  const scaleY = imgRect.height / imageRef.naturalHeight;
  
  // Convertir coordenadas de imagen natural a coordenadas del contenedor
  const x = (cropArea.x * scaleX) + (imgRect.left - containerRect.left);
  const y = (cropArea.y * scaleY) + (imgRect.top - containerRect.top);
  const width = cropArea.width * scaleX;
  const height = cropArea.height * scaleY;
  
  const handleSize = 12;
  const handleOffset = handleSize / 2;
  
  const handles = [
    { id: 'nw', x: x - handleOffset, y: y - handleOffset, cursor: 'nw-resize' },
    { id: 'ne', x: x + width - handleOffset, y: y - handleOffset, cursor: 'ne-resize' },
    { id: 'sw', x: x - handleOffset, y: y + height - handleOffset, cursor: 'sw-resize' },
    { id: 'se', x: x + width - handleOffset, y: y + height - handleOffset, cursor: 'se-resize' },
    { id: 'n', x: x + width / 2 - handleOffset, y: y - handleOffset, cursor: 'n-resize' },
    { id: 's', x: x + width / 2 - handleOffset, y: y + height - handleOffset, cursor: 's-resize' },
    { id: 'e', x: x + width - handleOffset, y: y + height / 2 - handleOffset, cursor: 'e-resize' },
    { id: 'w', x: x - handleOffset, y: y + height / 2 - handleOffset, cursor: 'w-resize' },
  ];
  
  return (
    <div className="absolute inset-0 pointer-events-none">
      {/* Overlay oscuro */}
      <div
        className="absolute bg-black/50"
        style={{
          clipPath: `polygon(
            0% 0%,
            0% 100%,
            ${x}px 100%,
            ${x}px ${y}px,
            ${x + width}px ${y}px,
            ${x + width}px ${y + height}px,
            ${x}px ${y + height}px,
            ${x}px 100%,
            100% 100%,
            100% 0%
          )`
        }}
      />
      
      {/* Borde del área de recorte */}
      <div
        className="absolute border-2 border-white pointer-events-auto"
        style={{
          left: `${x}px`,
          top: `${y}px`,
          width: `${width}px`,
          height: `${height}px`,
          cursor: stickerMode ? 'move' : 'default'
        }}
        onMouseDown={(e) => onHandleMouseDown(e, 'move')}
      />
      
      {/* 8 puntos de control */}
      {!stickerMode && handles.map(handle => (
        <div
          key={handle.id}
          className="absolute bg-white border-2 border-[#00ff00] rounded-full pointer-events-auto cursor-pointer hover:scale-110 transition-transform"
          style={{
            left: `${handle.x}px`,
            top: `${handle.y}px`,
            width: `${handleSize}px`,
            height: `${handleSize}px`,
            cursor: handle.cursor
          }}
          onMouseDown={(e) => onHandleMouseDown(e, handle.id)}
        />
      ))}
    </div>
  );
};

export const ImageEditor: React.FC<ImageEditorProps> = ({ imageFile, imageFiles, onClose, onSave, stickerMode = false }) => {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [selectedImageId, setSelectedImageId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [editorMode, setEditorMode] = useState<'idle' | 'text' | 'shape'>('idle');
  const [panel, setPanel] = useState<'INITIAL' | 'TEXT' | 'SHAPES'>('INITIAL');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Estados para recorte y rotación
  const [imageStates, setImageStates] = useState<Record<string, ImageState>>({});
  const [isDragging, setIsDragging] = useState(false);
  const [dragHandle, setDragHandle] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Estados para pintar
  const [isDrawing, setIsDrawing] = useState(false);
  const [brushColor, setBrushColor] = useState('#ff0000'); // Color por defecto
  const [brushSize, setBrushSize] = useState(5); // Tamaño de pincel por defecto
  const [showColorPicker, setShowColorPicker] = useState(false);
  const paintCanvasRef = useRef<HTMLCanvasElement>(null);
  const paintContextRef = useRef<CanvasRenderingContext2D | null>(null);

  // Estados para texto - MODELO CANVA/FIGMA
  // Editor temporal (contentEditable) - separado de objetos finales
  const [activeTextEditor, setActiveTextEditor] = useState<{
    id: string | null; // null = nuevo texto, string = editando texto existente
    x: number; // Posición en coordenadas de imagen natural
    y: number;
    text: string; // Contenido actual del editor
    fontSize: number;
    color: string;
    fontFamily: FontFamily;
    align: TextAlign;
    backgroundColor?: string;
    rotation: number;
    scale: number;
  } | null>(null);
  const textEditorRef = useRef<HTMLDivElement>(null);
  const [activeTextId, setActiveTextId] = useState<string | null>(null); // ID del texto activo
  // ✅ MODELO WHATSAPP: Estados claros del texto
  const [textMode, setTextMode] = useState<'idle' | 'selected' | 'editing'>('idle');
  const [textColor, setTextColor] = useState('#4a4a4a'); // Gris oscuro por defecto
  const [textFontFamily, setTextFontFamily] = useState<FontFamily>('Sans Serif');
  const [textAlign, setTextAlign] = useState<TextAlign>('left');
  const [textBackgroundColor, setTextBackgroundColor] = useState<string | undefined>(undefined);
  const [showFontPicker, setShowFontPicker] = useState(false);
  const [isDraggingText, setIsDraggingText] = useState(false);
  const [textDragStart, setTextDragStart] = useState({ x: 0, y: 0 });
  const [showTextEmojiPicker, setShowTextEmojiPicker] = useState(false);
  const [showInputEmojiPicker, setShowInputEmojiPicker] = useState(false); // Para el input "Escribe un mensaje"
  const [activeEmojiCategory, setActiveEmojiCategory] = useState('category-0');
  const [emojiSearchQuery, setEmojiSearchQuery] = useState('');
  const savedRangesRef = useRef<Map<string, Range | null>>(new Map()); // Guardar rangos por textId
  // ✅ Refs para excluir del click outside (estilo WhatsApp)
  const textEmojiButtonRef = useRef<HTMLButtonElement>(null); // Ref para el botón de emoji del editor de texto
  const textEmojiPickerRef = useRef<HTMLDivElement>(null); // Ref para el picker de emojis del editor de texto
  const textSnapshotsRef = useRef<Map<string, TextEditSnapshot>>(new Map()); // Snapshots por textId
  const [isRotatingText, setIsRotatingText] = useState(false);
  const [isScalingText, setIsScalingText] = useState(false);
  const [transformStart, setTransformStart] = useState({ 
    x: 0, 
    y: 0, 
    angle: 0, 
    distance: 0,
    width: 0,
    height: 0,
    startX: 0,
    startY: 0,
    centerX: 0,
    centerY: 0
  });

  // Estados para formas
  const [selectedShapeType, setSelectedShapeType] = useState<ShapeType>('rectangle');
  const [shapeFillColor, setShapeFillColor] = useState<string | undefined>(undefined); // undefined = invisible
  const [shapeStrokeColor, setShapeStrokeColor] = useState<string | undefined>('#ffffff'); // Color blanco por defecto
  const [shapeStrokeWidth, setShapeStrokeWidth] = useState<number>(2);
  const [showShapeFillColorPicker, setShowShapeFillColorPicker] = useState(false);
  const [showShapeStrokeColorPicker, setShowShapeStrokeColorPicker] = useState(false);
  const [isDrawingShape, setIsDrawingShape] = useState(false);
  const [shapeStart, setShapeStart] = useState({ x: 0, y: 0 });
  const [activeShapeId, setActiveShapeId] = useState<string | null>(null); // ID de la forma activa
  // Mantener selectedShapeId para compatibilidad temporal
  const selectedShapeId = activeShapeId;
  const setSelectedShapeId = setActiveShapeId;
  const [tempShape, setTempShape] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [showShapeDropdown, setShowShapeDropdown] = useState(false);
  const [isDraggingShape, setIsDraggingShape] = useState(false);
  const [isRotatingShape, setIsRotatingShape] = useState(false);
  const [isScalingShape, setIsScalingShape] = useState(false);
  const [shapeDragStart, setShapeDragStart] = useState({ x: 0, y: 0 });
  const [shapeTransformStart, setShapeTransformStart] = useState({ width: 0, height: 0, rotation: 0, centerX: 0, centerY: 0 });
  
  // Estados para desenfocar
  const [activeBlurId, setActiveBlurId] = useState<string | null>(null);
  const [selectedBlurType, setSelectedBlurType] = useState<BlurType>('light');
  const [pixelateIntensity, setPixelateIntensity] = useState<number>(20); // Factor de pixelado (1-50)
  const [showIntensitySlider, setShowIntensitySlider] = useState<boolean>(true); // Mostrar/ocultar slider de intensidad
  const [isDraggingBlur, setIsDraggingBlur] = useState(false);
  const [isResizingBlur, setIsResizingBlur] = useState(false);
  const [blurResizeHandle, setBlurResizeHandle] = useState<string | null>(null); // 'nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'
  const [blurDragStart, setBlurDragStart] = useState({ x: 0, y: 0 });
  const [blurResizeStart, setBlurResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0, mouseX: 0, mouseY: 0 });
  
  // Función para deseleccionar TODO cuando se hace click fuera
  const handleDeselectAll = useCallback((alsoDeactivateTool: boolean = false) => {
    // Deseleccionar todos los elementos activos
    setActiveTextId(null);
    setTextMode('idle'); // ✅ MODELO WHATSAPP: Resetear modo de texto
    setActiveShapeId(null);
    setActiveBlurId(null);
    setActiveEmojiId(null);
    
    // Cerrar todos los paneles y dropdowns
    setShowShapeDropdown(false);
    setShowEmojiPicker(false);
    setShowTextEmojiPicker(false);
    setShowInputEmojiPicker(false);
    
    // Resetear estados de edición
    setEditorMode('idle');
    setPanel('INITIAL');
    
    // Si se hace clic fuera del canvas, activar automáticamente el panel de Editor pro
    // Esto redirige al usuario al panel principal cuando hace clic fuera de cualquier elemento
    if (alsoDeactivateTool) {
      setActiveTool('editor-pro');
    }
  }, []);

  // Estados para emojis
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [activeEmojiId, setActiveEmojiId] = useState<string | null>(null);
  const [isDraggingEmoji, setIsDraggingEmoji] = useState(false);
  const [isRotatingEmoji, setIsRotatingEmoji] = useState(false);
  const [isScalingEmoji, setIsScalingEmoji] = useState(false);
  const [emojiDragStart, setEmojiDragStart] = useState({ x: 0, y: 0 });
  const [emojiTransformStart, setEmojiTransformStart] = useState({ 
    width: 0, 
    height: 0, 
    rotation: 0, 
    centerX: 0, 
    centerY: 0,
    startX: 0,
    startY: 0,
    startDistance: 0,
    initialScale: 1
  });
  
  // Refs para animaciones de formas
  const shapeDropdownRef = useRef<HTMLDivElement>(null);
  const shapeControlsRef = useRef<HTMLDivElement>(null);
  const shapeColorPickerRef = useRef<HTMLDivElement>(null);
  const shapeStrokePickerRef = useRef<HTMLDivElement>(null);

  // Sistema de historial (undo/redo)
  const [history, setHistory] = useState<Record<string, ImageState[]>>({});
  const [historyIndex, setHistoryIndex] = useState<Record<string, number>>({});

  // Convertir File a Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // Inicializar imágenes (múltiples o una sola)
  useEffect(() => {
    const initializeImages = async () => {
      // Usar imageFiles si está disponible, sino usar imageFile
      const filesToLoad = imageFiles && imageFiles.length > 0 ? imageFiles : (imageFile ? [imageFile] : []);
      
      if (filesToLoad.length === 0) {
        onClose();
        return;
      }

      try {
        setIsLoading(true);
        const initialImages: ImageItem[] = [];
        const initialStates: Record<string, ImageState> = {};
        const initialHistory: Record<string, ImageState[]> = {};
        const initialHistoryIndex: Record<string, number> = {};

        // Cargar todas las imágenes
        for (let i = 0; i < filesToLoad.length; i++) {
          const file = filesToLoad[i];
          const preview = await fileToBase64(file);
          const imageId = (i + 1).toString();
          
          const imageItem: ImageItem = {
            id: imageId,
            file: file,
            preview,
            text: ''
          };
          initialImages.push(imageItem);
          
          // Inicializar estado de la imagen
          const initialState: ImageState = {
            rotation: 0,
            cropArea: null,
            originalPreview: preview,
            filter: 'none',
            texts: [],
            shapes: [],
            blurAreas: [],
            emojis: []
          };
          initialStates[imageId] = initialState;
          
          // Inicializar historial con el estado inicial
          initialHistory[imageId] = [initialState];
          initialHistoryIndex[imageId] = 0;
        }
        
        setImages(initialImages);
        setSelectedImageId('1');
        setImageStates(initialStates);
        setHistory(initialHistory);
        setHistoryIndex(initialHistoryIndex);
      } catch (error) {
        console.error('Error loading images:', error);
        onClose();
      } finally {
        setIsLoading(false);
      }
    };

    initializeImages();
  }, [imageFile, imageFiles, onClose]);

  // Inicializar estado para nuevas imágenes
  useEffect(() => {
    images.forEach(img => {
      if (!imageStates[img.id]) {
        const initialState: ImageState = {
          rotation: 0,
          cropArea: null,
          originalPreview: img.preview,
          filter: 'none',
          texts: [],
          shapes: [],
          blurAreas: [],
          emojis: []
        };
        setImageStates(prev => ({
          ...prev,
          [img.id]: initialState
        }));
        
        // Inicializar historial para nueva imagen
        setHistory(prev => ({
          ...prev,
          [img.id]: [initialState]
        }));
        setHistoryIndex(prev => ({
          ...prev,
          [img.id]: 0
        }));
      }
    });
  }, [images]);

  const selectedImage = images.find(img => img.id === selectedImageId) || images[0];
  const currentState = selectedImage ? imageStates[selectedImage.id] : null;
  
        // ❌ ELIMINADO: useEffect que creaba textos automáticamente
        // Los textos SOLO se crean por click explícito del usuario (onCanvasClick, onTextButtonClick)

  // CLAVE: Enfocar el editor cuando el texto está en modo creating/editing
  useEffect(() => {
    if (!activeTextId || !selectedImage) return;
    
    const currentState = imageStates[selectedImage.id];
    const textElement = currentState?.texts.find(t => t.id === activeTextId);
    if (!textElement) return;
    
    // ❌ ELIMINADO: textMode y mode - usar activeTextId !== null para determinar si está editando
    const isEditing = activeTextId === textElement.id;
    
    if (isEditing) {
      // Enfocar el editor después de que React renderice
      setTimeout(() => {
        const editorElement = document.querySelector(`[data-text-id="${activeTextId}"]`) as HTMLElement;
        // ✅ Proteger focus() - verificar que el elemento existe y está en el DOM
        if (editorElement && document.contains(editorElement) && editorElement.contentEditable === 'true') {
          editorElement.focus();
          
          // Si hay un snapshot, restaurar el caret
          const snapshot = textSnapshotsRef.current.get(activeTextId);
          if (snapshot && snapshot.caretRange) {
            try {
              const sel = window.getSelection();
              if (sel) {
                sel.removeAllRanges();
                sel.addRange(snapshot.caretRange);
                savedRangesRef.current.set(activeTextId, snapshot.caretRange.cloneRange());
              }
            } catch (e) {
              // Si el range es inválido, posicionar al final
              const range = document.createRange();
              range.selectNodeContents(editorElement);
              range.collapse(false);
              const sel = window.getSelection();
              if (sel) {
                sel.removeAllRanges();
                sel.addRange(range);
                savedRangesRef.current.set(activeTextId, range.cloneRange());
              }
            }
          } else {
            // Si no hay snapshot, posicionar al final
            const range = document.createRange();
            range.selectNodeContents(editorElement);
            range.collapse(false);
            const sel = window.getSelection();
            if (sel) {
              sel.removeAllRanges();
              sel.addRange(range);
              savedRangesRef.current.set(activeTextId, range.cloneRange());
            }
          }
        }
      }, 10);
    }
  }, [activeTextId, imageStates, selectedImage]);

  // MODELO PERSISTENTE: Finalizar editor cuando se hace click fuera (blur)
  const handleTextBlur = (textElement: TextElement, e: React.FocusEvent<HTMLDivElement>) => {
    if (!selectedImage || activeTool !== 'text') return;
    
    // ✅ NO procesar blur si el emoji picker está abierto (previene cierre accidental)
    if (showTextEmojiPicker) {
      return;
    }
    
    // ✅ NO procesar blur si el click fue en el botón del emoji o en el picker
    const relatedTarget = e.relatedTarget as HTMLElement;
    if (relatedTarget) {
      const isEmojiButton = relatedTarget.closest('[data-emoji-button="true"]') !== null;
      const isEmojiPicker = relatedTarget.closest('[data-emoji-picker]') !== null;
      if (isEmojiButton || isEmojiPicker) {
        return; // ✅ Ignorar blur si el foco va al botón o picker
      }
    }
    
    // ✅ También verificar si el elemento activo actual es el botón o picker
    const activeElement = document.activeElement as HTMLElement;
    if (activeElement) {
      const isActiveEmojiButton = activeElement.closest('[data-emoji-button="true"]') !== null;
      const isActiveEmojiPicker = activeElement.closest('[data-emoji-picker]') !== null;
      if (isActiveEmojiButton || isActiveEmojiPicker) {
        return; // ✅ Ignorar blur si el elemento activo es el botón o picker
      }
    }
    
    // Solo procesar si este era el editor activo
    if (activeTextEditor?.id !== textElement.id) return;
    
    const textContent = e.currentTarget.textContent || '';
    
    const currentState = imageStates[selectedImage.id];
    
    // ❌ ELIMINADO: Lógica destructiva que borra texto vacío y resetea activeTool
    // El blur NO significa "terminé de editar" - se dispara por emoji picker, re-renders, etc.
    // La eliminación de texto vacío debe ser solo por acción explícita (Cancelar, Esc, confirmación)
    
    // Solo guardar texto si cambió (sin lógica destructiva)
    const newTexts = (currentState?.texts || []).map(t =>
      t.id === textElement.id
        ? { ...t, text: textContent }
        : t
    );
    
    const newState = {
      ...currentState,
      texts: newTexts
    };
    
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    
    // Desactivar edición pero mantener visible (sin resetear activeTool)
    setActiveTextEditor(null);
    setActiveTextId(null);
    setShowTextEmojiPicker(false);
    
    // ❌ ELIMINADO: setActiveTool(null) - activeTool es estado global y no debe cambiar por blur
    
    // Solo agregar al historial si el texto cambió
    const oldText = currentState?.texts.find(t => t.id === textElement.id);
    if (!oldText || oldText.text !== textContent) {
      addToHistory(selectedImage.id, newState);
    }
  };

  // MODELO PERSISTENTE: Crear nueva caja de texto en posición del click
  const createNewTextAtClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedImage || !imageRef.current || !containerRef.current) return;
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const scaleX = img.naturalWidth / imgRect.width;
    const scaleY = img.naturalHeight / imgRect.height;
    
    const x = (e.clientX - imgRect.left) * scaleX;
    const y = (e.clientY - imgRect.top) * scaleY;
    
    const newText: TextElement = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      text: '',
      x,
      y,
      fontSize: 32,
      color: textColor,
      fontFamily: textFontFamily,
      align: textAlign,
      backgroundColor: textBackgroundColor || '#ffffff',
      rotation: 0,
      scale: 1,
      // ❌ ELIMINADO: mode - redundante con activeTextId
    };
    
    const currentState = imageStates[selectedImage.id];
    const newTexts = [...(currentState?.texts || []), newText];
    const newState = {
      ...currentState,
      texts: newTexts
    };
    
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    
    // Activar esta caja para edición
    setActiveTextEditor({
      id: newText.id,
      x: newText.x,
      y: newText.y,
      text: '',
      fontSize: 32,
      color: textColor,
      fontFamily: textFontFamily,
      align: textAlign,
      backgroundColor: textBackgroundColor || '#ffffff',
      rotation: 0,
      scale: 1
    });
    
    setActiveTextId(newText.id);
    addToHistory(selectedImage.id, newState);
    
    // Enfocar después de que React renderice
    setTimeout(() => {
      const textElement = document.querySelector(`[data-text-id="${newText.id}"]`) as HTMLElement;
      // ✅ Proteger focus() - verificar que el elemento existe y está en el DOM
      if (textElement && document.contains(textElement)) {
        textElement.focus();
        // Posicionar cursor al inicio del contenido vacío
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(textElement);
        range.collapse(true);
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
    }, 50);
  };

  // MODELO PERSISTENTE: Activar edición al hacer click en una caja existente
  const handleTextClick = (textElement: TextElement, e: React.MouseEvent<HTMLDivElement>) => {
    // Solo funciona si estamos en modo texto
    if (activeTool !== 'text') {
      // Si no estamos en modo texto, activar el modo texto primero
      setActiveTool('text');
      // Esperar un tick y luego activar la edición
      setTimeout(() => {
        activateTextEditing(textElement, e.currentTarget);
      }, 10);
      return;
    }
    
    e.stopPropagation();
    
    // Si ya está editando esta caja, no hacer nada
    if (activeTextEditor?.id === textElement.id) return;
    
    // Si hay otro editor activo, finalizarlo primero
    if (activeTextEditor && activeTextEditor.id !== textElement.id) {
      const activeElement = document.querySelector(`[data-text-id="${activeTextEditor.id}"]`) as HTMLElement;
      if (activeElement) {
        activeElement.blur(); // Esto disparará handleTextBlur
        // Esperar a que se procese el blur antes de activar la nueva caja
        setTimeout(() => {
          activateTextEditing(textElement, e.currentTarget);
        }, 10);
        return;
      }
    }
    
    activateTextEditing(textElement, e.currentTarget);
  };

  // Función para detectar si un texto está realmente vacío (robusta, sin hacks)
  const isTextEmpty = (el: HTMLElement | null): boolean => {
    if (!el) return true;

    // Usar innerText en lugar de textContent para ignorar elementos ocultos
    const text = el.innerText
      .replace(/\u00A0/g, '') // Eliminar &nbsp;
      .trim();

    return text.length === 0;
  };

  // Función para guardar la selección actual del contenteditable
  const saveTextSelection = (textId: string) => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    // CLAVE: Verificar que el range pertenece al editor correcto
    const editorElement = document.querySelector(`[data-text-id="${textId}"]`) as HTMLElement;
    if (!editorElement) return;

    // Solo guardar si el range está dentro del editor
    if (editorElement.contains(range.startContainer) && editorElement.contains(range.endContainer)) {
      savedRangesRef.current.set(textId, range.cloneRange());
    }
  };

  // Función para guardar snapshot cuando se sale de EDIT_TEXT (viaje en el tiempo)
  const saveTextSnapshot = (textId: string) => {
    const editorElement = document.querySelector(`[data-text-id="${textId}"]`) as HTMLElement;
    if (!editorElement) return;

    const snapshot: TextEditSnapshot = {
      contentHTML: editorElement.innerHTML,
      text: editorElement.textContent || '',
      caretRange: savedRangesRef.current.get(textId) || null
    };

    textSnapshotsRef.current.set(textId, snapshot);

    // Actualizar el estado del texto con el snapshot y cambiar a object
    const currentState = imageStates[selectedImage?.id || ''];
    const textElement = currentState?.texts.find(t => t.id === textId);
    if (textElement) {
      updateText(textId, { 
        text: snapshot.text,
        // ❌ ELIMINADO: snapshot y mode
      });
    }
  };

  // Función para restaurar snapshot cuando se vuelve a EDIT_TEXT
  const restoreTextSnapshot = (textId: string) => {
    const snapshot = textSnapshotsRef.current.get(textId);
    const editorElement = document.querySelector(`[data-text-id="${textId}"]`) as HTMLElement;
    if (!editorElement) return;

    // Si hay snapshot, restaurarlo
    if (snapshot) {
      // Restaurar contenido HTML
      editorElement.innerHTML = snapshot.contentHTML;

      // Restaurar caret si existe
      if (snapshot.caretRange) {
        try {
          const sel = window.getSelection();
          if (sel) {
            sel.removeAllRanges();
            sel.addRange(snapshot.caretRange);
            savedRangesRef.current.set(textId, snapshot.caretRange.cloneRange());
          }
        } catch (e) {
          // Si el range es inválido, posicionar al final
          const range = document.createRange();
          range.selectNodeContents(editorElement);
          range.collapse(false);
          const sel = window.getSelection();
          if (sel) {
            sel.removeAllRanges();
            sel.addRange(range);
            savedRangesRef.current.set(textId, range.cloneRange());
          }
        }
      }
    }

    // Actualizar modo a editing
    const currentState = imageStates[selectedImage?.id || ''];
    const textElement = currentState?.texts.find(t => t.id === textId);
    if (textElement) {
      // ❌ ELIMINADO: mode - el modo se determina por activeTextId
    }
  };

  // Función para insertar emoji usando Range API (estilo WhatsApp)
  const insertEmojiInContentEditable = (textId: string, emoji: string) => {
    // ✅ VALIDACIÓN CRÍTICA: Asegurar que emoji es UN SOLO emoji (string, no array, no HTML)
    if (!emoji || typeof emoji !== 'string') {
      console.error('insertEmojiInContentEditable: emoji debe ser un string, recibido:', emoji);
      return;
    }
    
    // Si emoji es un array (error), tomar solo el primer elemento
    if (Array.isArray(emoji)) {
      console.error('insertEmojiInContentEditable: emoji es un array, tomando solo el primer elemento');
      emoji = emoji[0];
      if (!emoji || typeof emoji !== 'string') {
        return;
      }
    }
    
    // ✅ VALIDACIÓN CRÍTICA: Limitar la longitud (un emoji tiene máximo ~4 caracteres Unicode)
    // Si es más largo, probablemente contiene todo el contenido del picker
    if (emoji.length > 10) {
      console.error('insertEmojiInContentEditable: emoji demasiado largo, posiblemente contiene el picker completo:', emoji.substring(0, 50));
      // NO insertar nada si es demasiado largo - es un error
      return;
    }
    
    // ✅ VALIDACIÓN ADICIONAL: Asegurar que NO contiene HTML tags
    if (emoji.includes('<') || emoji.includes('>')) {
      console.error('insertEmojiInContentEditable: emoji contiene HTML, rechazado:', emoji);
      return;
    }
    
    // Buscar el elemento contenteditable por data-text-id
    const editorElement = document.querySelector(`[data-text-id="${textId}"]`) as HTMLElement;
    if (!editorElement) return;

    // CLAVE: Restaurar el caret ANTES de insertar (estilo WhatsApp)
    const savedRange = savedRangesRef.current.get(textId);
    let range: Range;
    
    if (savedRange) {
      try {
        // Verificar que el range sigue siendo válido y pertenece al editor
        if (editorElement.contains(savedRange.startContainer) && 
            editorElement.contains(savedRange.endContainer)) {
          const sel = window.getSelection();
          if (sel) {
            sel.removeAllRanges();
            sel.addRange(savedRange);
            range = sel.getRangeAt(0);
          } else {
            // Si no hay selección, crear range al final
            range = document.createRange();
            range.selectNodeContents(editorElement);
            range.collapse(false);
          }
        } else {
          // Si el range es inválido, crear uno al final
          range = document.createRange();
          range.selectNodeContents(editorElement);
          range.collapse(false);
        }
      } catch (e) {
        // Si el range es inválido, crear uno al final
        range = document.createRange();
        range.selectNodeContents(editorElement);
        range.collapse(false);
      }
    } else {
      // Si no hay range guardado, crear uno al final
      range = document.createRange();
      range.selectNodeContents(editorElement);
      range.collapse(false);
    }

    // CLAVE: Forzar foco DESPUÉS de restaurar el range
    // ✅ Proteger focus() - verificar que el elemento existe
    if (editorElement && document.contains(editorElement)) {
      editorElement.focus({ preventScroll: true });
    }

    // Asegurar que tenemos un range válido en la selección
    const sel = window.getSelection();
    if (sel) {
      if (sel.rangeCount === 0) {
        sel.addRange(range);
      } else {
        range = sel.getRangeAt(0);
      }
    }

    // ✅ Insertar SOLO el emoji como texto plano (NO nodos HTML, NO innerHTML)
    range.deleteContents(); // Eliminar contenido seleccionado si hay
    
    // ✅ CRÍTICO: Usar createTextNode para insertar SOLO el carácter emoji
    // NO usar insertNode con elementos HTML del picker
    const textNode = document.createTextNode(emoji);
    range.insertNode(textNode);

    // Mover el caret DESPUÉS del emoji insertado
    range.setStartAfter(textNode);
    range.collapse(true);

    // Aplicar el nuevo range
    if (sel) {
      sel.removeAllRanges();
      sel.addRange(range);
      // Guardar el nuevo range para la próxima inserción
      savedRangesRef.current.set(textId, range.cloneRange());
    }

    // ✅ Actualizar el texto en el estado (SOLO si cambió)
    // Usar setTimeout para evitar que el onInput se dispare múltiples veces
    setTimeout(() => {
      // ✅ CRÍTICO: Obtener SOLO texto del contentEditable usando TreeWalker
      // Esto evita capturar contenido del picker si está accidentalmente dentro del DOM
      const textNodes: string[] = [];
      const walker = document.createTreeWalker(
        editorElement,
        NodeFilter.SHOW_TEXT,
        {
          acceptNode: (node) => {
            // ✅ Solo incluir nodos de texto que NO estén dentro del picker
            // Ignorar cualquier nodo que esté dentro de un contenedor con data-emoji-picker
            const parent = node.parentElement;
            if (parent && parent.closest('[data-emoji-picker]')) {
              return NodeFilter.FILTER_REJECT; // Rechazar contenido del picker
            }
            // Ignorar también si está dentro de un botón del picker
            if (parent && (parent.closest('button[data-emoji]') || parent.tagName === 'BUTTON')) {
              return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_ACCEPT;
          }
        }
      );
      
      let node;
      while (node = walker.nextNode()) {
        const text = node.textContent?.trim();
        if (text && text.length > 0) {
          textNodes.push(text);
        }
      }
      
      const cleanText = textNodes.join('');
      
      // ✅ VALIDACIÓN: Si el texto es demasiado largo, probablemente incluye el picker
      if (cleanText.length > 1000) {
        console.error('insertEmojiInContentEditable: Texto demasiado largo después de limpiar, posiblemente incluye picker:', cleanText.substring(0, 100));
        // NO actualizar si es demasiado largo - es un error
        return;
      }
      
      // Actualizar solo si el texto cambió
      const currentState = imageStates[selectedImage?.id || ''];
      const textElement = currentState?.texts.find(t => t.id === textId);
      if (textElement && textElement.text !== cleanText) {
        updateText(textId, { text: cleanText });
      }
    }, 0);
  };

  // Helper para activar edición de una caja de texto
  const activateTextEditing = (textElement: TextElement, element: HTMLElement) => {
    // Activar esta caja para edición
    setActiveTextEditor({
      id: textElement.id,
      x: textElement.x,
      y: textElement.y,
      text: textElement.text, // IMPORTANTE: Mantener el texto existente
      fontSize: textElement.fontSize,
      color: textElement.color,
      fontFamily: textElement.fontFamily,
      align: textElement.align,
      backgroundColor: textElement.backgroundColor,
      rotation: textElement.rotation || 0,
      scale: textElement.scale || 1
    });
    
    setActiveTextId(textElement.id);
    
    // Enfocar después de un pequeño delay y asegurar que el contenido esté presente
    setTimeout(() => {
      const textElementDOM = document.querySelector(`[data-text-id="${textElement.id}"]`) as HTMLElement;
      if (textElementDOM) {
        // IMPORTANTE: Si el elemento está vacío o no tiene el contenido, restaurarlo del estado
        if (!textElementDOM.textContent || textElementDOM.textContent.trim() === '') {
          textElementDOM.textContent = textElement.text || '';
        }
        
        // Asegurar que contentEditable esté activo
        if (textElementDOM.contentEditable !== 'true') {
          textElementDOM.contentEditable = 'true';
        }
        
        // ✅ Proteger focus() - verificar que el elemento existe
        if (textElementDOM && document.contains(textElementDOM)) {
          textElementDOM.focus();
        }
        // Posicionar cursor al final del contenido existente
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(textElementDOM);
        range.collapse(false);
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
    }, 10);
  };
  
  // Función para aplicar formas sobre el canvas
  const applyShapes = async (canvas: HTMLCanvasElement, shapes: ShapeElement[]): Promise<HTMLCanvasElement> => {
    if (!shapes || shapes.length === 0) {
      return canvas;
    }

    return new Promise((resolve) => {
      const shapeCanvas = document.createElement('canvas');
      shapeCanvas.width = canvas.width;
      shapeCanvas.height = canvas.height;
      const shapeCtx = shapeCanvas.getContext('2d');
      
      if (!shapeCtx) {
        resolve(canvas);
        return;
      }

      shapeCtx.imageSmoothingEnabled = true;
      shapeCtx.imageSmoothingQuality = 'high';
      
      // Dibujar imagen base
      shapeCtx.drawImage(canvas, 0, 0);
      
      // Dibujar cada forma
      shapes.forEach(shape => {
        shapeCtx.save();
        
        // Aplicar rotación si existe
        if (shape.rotation) {
          const centerX = shape.x + shape.width / 2;
          const centerY = shape.y + shape.height / 2;
          shapeCtx.translate(centerX, centerY);
          shapeCtx.rotate((shape.rotation * Math.PI) / 180);
          shapeCtx.translate(-centerX, -centerY);
        }
        
        // Configurar estilos
        if (shape.fillColor) {
          shapeCtx.fillStyle = shape.fillColor;
        }
        if (shape.strokeColor) {
          shapeCtx.strokeStyle = shape.strokeColor;
          shapeCtx.lineWidth = shape.strokeWidth;
        }
        
        // Dibujar según el tipo
        switch (shape.type) {
          case 'rectangle':
            if (shape.fillColor) {
              shapeCtx.fillRect(shape.x, shape.y, shape.width, shape.height);
            }
            if (shape.strokeColor) {
              shapeCtx.strokeRect(shape.x, shape.y, shape.width, shape.height);
            }
            break;
            
          case 'circle':
            const centerX = shape.x + shape.width / 2;
            const centerY = shape.y + shape.height / 2;
            const radius = Math.min(shape.width, shape.height) / 2;
            shapeCtx.beginPath();
            shapeCtx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
            if (shape.fillColor) {
              shapeCtx.fill();
            }
            if (shape.strokeColor) {
              shapeCtx.stroke();
            }
            break;
            
          case 'line':
            shapeCtx.beginPath();
            shapeCtx.moveTo(shape.x, shape.y);
            shapeCtx.lineTo(shape.x + shape.width, shape.y + shape.height);
            if (shape.strokeColor) {
              shapeCtx.stroke();
            }
            break;
            
          case 'arrow':
            const arrowLength = Math.sqrt(shape.width * shape.width + shape.height * shape.height);
            const angle = Math.atan2(shape.height, shape.width);
            const arrowHeadLength = Math.min(arrowLength * 0.2, 20);
            const arrowHeadAngle = Math.PI / 6; // 30 grados
            
            shapeCtx.beginPath();
            shapeCtx.moveTo(shape.x, shape.y);
            shapeCtx.lineTo(shape.x + shape.width, shape.y + shape.height);
            
            // Punta de flecha
            const endX = shape.x + shape.width;
            const endY = shape.y + shape.height;
            shapeCtx.lineTo(
              endX - arrowHeadLength * Math.cos(angle - arrowHeadAngle),
              endY - arrowHeadLength * Math.sin(angle - arrowHeadAngle)
            );
            shapeCtx.moveTo(endX, endY);
            shapeCtx.lineTo(
              endX - arrowHeadLength * Math.cos(angle + arrowHeadAngle),
              endY - arrowHeadLength * Math.sin(angle + arrowHeadAngle)
            );
            
            if (shape.strokeColor) {
              shapeCtx.stroke();
            }
            break;
        }
        
        shapeCtx.restore();
      });
      
      resolve(shapeCanvas);
    });
  };

  // Función para aplicar blur sobre el canvas
  const applyBlurAreas = async (canvas: HTMLCanvasElement, blurAreas: BlurArea[]): Promise<HTMLCanvasElement> => {
    if (!blurAreas || blurAreas.length === 0) {
      return canvas;
    }

    return new Promise((resolve) => {
      const blurCanvas = document.createElement('canvas');
      blurCanvas.width = canvas.width;
      blurCanvas.height = canvas.height;
      const blurCtx = blurCanvas.getContext('2d');
      
      if (!blurCtx) {
        resolve(canvas);
        return;
      }

      blurCtx.imageSmoothingEnabled = true;
      blurCtx.imageSmoothingQuality = 'high';
      
      // Dibujar imagen base
      blurCtx.drawImage(canvas, 0, 0);
      
      // Aplicar cada área de blur
      blurAreas.forEach(blurArea => {
        blurCtx.save();
        
        // Crear un canvas temporal para el área de blur
        const tempCanvas = document.createElement('canvas');
        const sourceX = Math.max(0, Math.floor(blurArea.x));
        const sourceY = Math.max(0, Math.floor(blurArea.y));
        const sourceWidth = Math.min(blurArea.width, canvas.width - sourceX);
        const sourceHeight = Math.min(blurArea.height, canvas.height - sourceY);
        
        if (sourceWidth > 0 && sourceHeight > 0) {
          const tempCtx = tempCanvas.getContext('2d');
          
          if (tempCtx) {
            if (blurArea.blurType === 'strong') {
              // Para blur fuerte: usar pixelación/mosaico (NO blur real)
              // Esta es la técnica que usa WhatsApp: downscale + upscale sin suavizado
              const pixelateFactor = blurArea.pixelateIntensity || 20; // Factor de reducción (1-50)
              const pixelatedWidth = Math.max(1, Math.floor(sourceWidth / pixelateFactor));
              const pixelatedHeight = Math.max(1, Math.floor(sourceHeight / pixelateFactor));
              
              // Canvas pequeño para pixelar (downscale)
              tempCanvas.width = pixelatedWidth;
              tempCanvas.height = pixelatedHeight;
              
              // Paso 1: Reducir resolución (downscale) - esto elimina el detalle
              tempCtx.imageSmoothingEnabled = false; // Sin suavizado para mantener bloques
              tempCtx.drawImage(
                canvas,
                sourceX, sourceY, sourceWidth, sourceHeight,
                0, 0, pixelatedWidth, pixelatedHeight
              );
              
              // Paso 2: Escalar de vuelta al tamaño original SIN suavizado (upscale)
              // Esto crea los bloques grandes de píxeles
              blurCtx.imageSmoothingEnabled = false; // CLAVE: sin suavizado = nearest-neighbor
              blurCtx.drawImage(
                tempCanvas,
                0, 0, pixelatedWidth, pixelatedHeight,
                blurArea.x, blurArea.y, sourceWidth, sourceHeight
              );
            } else {
              // Para blur suave: solo aplicar blur normal
              tempCanvas.width = Math.max(1, Math.floor(sourceWidth));
              tempCanvas.height = Math.max(1, Math.floor(sourceHeight));
              
              // Extraer el área de la imagen original
              tempCtx.imageSmoothingEnabled = true;
              tempCtx.drawImage(
                canvas,
                sourceX, sourceY, sourceWidth, sourceHeight,
                0, 0, tempCanvas.width, tempCanvas.height
              );
              
              // Aplicar blur suave
              tempCtx.filter = 'blur(8px)';
              tempCtx.drawImage(tempCanvas, 0, 0);
              
              // Dibujar el área con blur de vuelta
              blurCtx.drawImage(tempCanvas, blurArea.x, blurArea.y);
            }
          }
        }
        
        blurCtx.restore();
      });
      
      resolve(blurCanvas);
    });
  };

  // Función para aplicar emojis sobre el canvas
  const applyEmojis = async (canvas: HTMLCanvasElement, emojis: EmojiElement[]): Promise<HTMLCanvasElement> => {
    if (!emojis || emojis.length === 0) {
      return canvas;
    }

    return new Promise((resolve) => {
      const emojiCanvas = document.createElement('canvas');
      emojiCanvas.width = canvas.width;
      emojiCanvas.height = canvas.height;
      const emojiCtx = emojiCanvas.getContext('2d');
      
      if (!emojiCtx) {
        resolve(canvas);
        return;
      }

      emojiCtx.imageSmoothingEnabled = true;
      emojiCtx.imageSmoothingQuality = 'high';
      
      // Dibujar imagen base
      emojiCtx.drawImage(canvas, 0, 0);
      
      // Dibujar cada emoji
      emojis.forEach(emoji => {
        emojiCtx.save();
        
        // Aplicar rotación y escala
        if (emoji.rotation || emoji.scale) {
          const fontSize = emoji.fontSize * (emoji.scale || 1);
          const centerX = emoji.x + fontSize / 2;
          const centerY = emoji.y + fontSize / 2;
          
          emojiCtx.translate(centerX, centerY);
          if (emoji.rotation) {
            emojiCtx.rotate((emoji.rotation * Math.PI) / 180);
          }
          if (emoji.scale) {
            emojiCtx.scale(emoji.scale, emoji.scale);
          }
          emojiCtx.translate(-centerX, -centerY);
        }
        
        // Dibujar emoji como texto
        emojiCtx.font = `${emoji.fontSize}px Arial`;
        emojiCtx.textAlign = 'left';
        emojiCtx.textBaseline = 'top';
        emojiCtx.fillText(emoji.emoji, emoji.x, emoji.y);
        
        emojiCtx.restore();
      });
      
      resolve(emojiCanvas);
    });
  };

  // Función para aplicar textos sobre el canvas
  const applyTexts = async (canvas: HTMLCanvasElement, texts: TextElement[]): Promise<HTMLCanvasElement> => {
    if (!texts || texts.length === 0) {
      return canvas;
    }

    return new Promise((resolve) => {
      const textCanvas = document.createElement('canvas');
      textCanvas.width = canvas.width;
      textCanvas.height = canvas.height;
      const textCtx = textCanvas.getContext('2d');
      
      if (!textCtx) {
        resolve(canvas);
        return;
      }

      textCtx.imageSmoothingEnabled = true;
      textCtx.imageSmoothingQuality = 'high';
      
      // Dibujar imagen base
      textCtx.drawImage(canvas, 0, 0);

      // Configurar fuente base
      const fontMap: Record<FontFamily, string> = {
        'Sans Serif': 'Arial, sans-serif',
        'Serif': 'Georgia, serif',
        'Norican': "'Norican', cursive",
        'Bryndan Write': "'Bryndan Write', cursive",
        'Oswald': "'Oswald', sans-serif"
      };

      // Dibujar cada texto
      texts.forEach(textElement => {
        if (!textElement.text.trim()) return;

        const fontName = fontMap[textElement.fontFamily] || 'Arial, sans-serif';
        const scale = textElement.scale || 1;
        const rotation = textElement.rotation || 0;
        const fontSize = textElement.fontSize * scale;
        
        textCtx.save();
        
        // Calcular dimensiones del texto primero (sin transformaciones)
        textCtx.font = `${fontSize}px ${fontName}`;
        const metrics = textCtx.measureText(textElement.text);
        const textWidth = metrics.width;
        const textHeight = fontSize * 1.2;
        
        // Calcular centro del texto según alineación
        let centerX = textElement.x;
        if (textElement.align === 'center') {
          centerX = textElement.x;
        } else if (textElement.align === 'right') {
          centerX = textElement.x - textWidth / 2;
        } else {
          centerX = textElement.x + textWidth / 2;
        }
        const centerY = textElement.y + textHeight / 2;
        
        // Aplicar transformaciones si existen
        if (rotation !== 0 || scale !== 1) {
          textCtx.translate(centerX, centerY);
          textCtx.rotate((rotation * Math.PI) / 180);
          textCtx.scale(scale, scale);
          textCtx.translate(-centerX, -centerY);
        }
        
        textCtx.font = `${fontSize}px ${fontName}`;
        textCtx.fillStyle = textElement.color;
        textCtx.textAlign = textElement.align as CanvasTextAlign;
        textCtx.textBaseline = 'top';

        // Si tiene fondo, dibujarlo primero
        if (textElement.backgroundColor) {
          textCtx.fillStyle = textElement.backgroundColor;
          const padding = 8;
          let bgX = textElement.x;
          
          // Ajustar posición según alineación
          if (textElement.align === 'center') {
            bgX = textElement.x - textWidth / 2;
          } else if (textElement.align === 'right') {
            bgX = textElement.x - textWidth;
          }
          
          textCtx.fillRect(
            bgX - padding,
            textElement.y - padding,
            textWidth + padding * 2,
            textHeight + padding * 2
          );
        }

        // Dibujar el texto
        textCtx.fillStyle = textElement.color;
        textCtx.fillText(textElement.text, textElement.x, textElement.y);
        
        textCtx.restore();
      });

      resolve(textCanvas);
    });
  };

  // Función para aplicar filtros usando canvas filters
  const applyFilter = (ctx: CanvasRenderingContext2D, filterType: FilterType) => {
    switch (filterType) {
      case 'pop':
        // Pop: Aumentar saturación y contraste
        ctx.filter = 'saturate(1.3) contrast(1.2) brightness(1.1)';
        break;
      case 'bw':
        // Blanco y Negro
        ctx.filter = 'grayscale(100%)';
        break;
      case 'cold':
        // Frío: Azul y menos cálido
        ctx.filter = 'sepia(20%) hue-rotate(180deg) saturate(1.2)';
        break;
      case 'chrome':
        // Cromo: Alto contraste y saturación
        ctx.filter = 'contrast(1.5) saturate(1.8) brightness(1.1)';
        break;
      case 'cinema':
        // Cine: Tono cálido, contraste medio
        ctx.filter = 'sepia(40%) contrast(1.2) brightness(0.9) saturate(1.1)';
        break;
      case 'none':
      default:
        ctx.filter = 'none';
        break;
    }
  };

  // Aplicar transformaciones a la imagen
  // IMPORTANTE: Primero recortar, luego rotar, luego filtrar
  const applyTransformations = async (img: ImageItem, state: ImageState): Promise<string> => {
    return new Promise((resolve) => {
      const imgElement = new Image();
      imgElement.src = state.originalPreview;
      imgElement.onload = () => {
        let workingCanvas = document.createElement('canvas');
        let workingCtx = workingCanvas.getContext('2d');
        if (!workingCtx) {
          resolve(state.originalPreview);
          return;
        }

        workingCtx.imageSmoothingEnabled = true;
        workingCtx.imageSmoothingQuality = 'high';

        // PASO 1: Aplicar recorte primero (sobre imagen original)
        if (state.cropArea) {
          const cropX = Math.max(0, Math.min(state.cropArea.x, imgElement.width));
          const cropY = Math.max(0, Math.min(state.cropArea.y, imgElement.height));
          const cropWidth = Math.max(50, Math.min(state.cropArea.width, imgElement.width - cropX));
          const cropHeight = Math.max(50, Math.min(state.cropArea.height, imgElement.height - cropY));
          
          workingCanvas.width = cropWidth;
          workingCanvas.height = cropHeight;
          
          // Recortar desde la imagen original usando las coordenadas correctas
          workingCtx.drawImage(
            imgElement,
            cropX,      // x origen en imagen original
            cropY,      // y origen en imagen original
            cropWidth,  // ancho a recortar
            cropHeight, // alto a recortar
            0,          // x destino en canvas
            0,          // y destino en canvas
            cropWidth,  // ancho destino
            cropHeight  // alto destino
          );
        } else {
          // No hay recorte, usar imagen completa
          workingCanvas.width = imgElement.width;
          workingCanvas.height = imgElement.height;
          workingCtx.drawImage(imgElement, 0, 0);
        }

        // PASO 2: Aplicar rotación al resultado del recorte
        let rotatedCanvas = workingCanvas;
        if (state.rotation !== 0) {
          const rad = (state.rotation * Math.PI) / 180;
          const cos = Math.abs(Math.cos(rad));
          const sin = Math.abs(Math.sin(rad));
          const newWidth = workingCanvas.width * cos + workingCanvas.height * sin;
          const newHeight = workingCanvas.width * sin + workingCanvas.height * cos;
          
          const tempCanvas = document.createElement('canvas');
          const tempCtx = tempCanvas.getContext('2d');
          if (tempCtx) {
            tempCanvas.width = newWidth;
            tempCanvas.height = newHeight;
            
            tempCtx.imageSmoothingEnabled = true;
            tempCtx.imageSmoothingQuality = 'high';
            tempCtx.translate(newWidth / 2, newHeight / 2);
            tempCtx.rotate(rad);
            tempCtx.drawImage(
              workingCanvas,
              -workingCanvas.width / 2,
              -workingCanvas.height / 2
            );
            rotatedCanvas = tempCanvas;
          }
        }

        // PASO 3: Aplicar filtro
        let filteredCanvas = rotatedCanvas;
        if (state.filter && state.filter !== 'none') {
          const tempCanvas = document.createElement('canvas');
          const tempCtx = tempCanvas.getContext('2d');
          if (tempCtx) {
            tempCanvas.width = rotatedCanvas.width;
            tempCanvas.height = rotatedCanvas.height;
            
            tempCtx.imageSmoothingEnabled = true;
            tempCtx.imageSmoothingQuality = 'high';
            
            // Aplicar filtro
            applyFilter(tempCtx, state.filter);
            
            // Dibujar imagen con filtro aplicado
            tempCtx.drawImage(rotatedCanvas, 0, 0);
            filteredCanvas = tempCanvas;
          }
        }

        // PASO 4: Aplicar pintura (si existe)
        let paintedCanvas = filteredCanvas;
        if (state.paintData) {
          const paintCanvas = document.createElement('canvas');
          const paintCtx = paintCanvas.getContext('2d');
          if (paintCtx) {
            paintCanvas.width = filteredCanvas.width;
            paintCanvas.height = filteredCanvas.height;
            
            paintCtx.imageSmoothingEnabled = true;
            paintCtx.imageSmoothingQuality = 'high';
            
            // Dibujar imagen base
            paintCtx.drawImage(filteredCanvas, 0, 0);
            
            // Dibujar pintura encima
            const paintImg = new Image();
            paintImg.src = state.paintData;
            paintImg.onload = () => {
              paintCtx.drawImage(paintImg, 0, 0, paintCanvas.width, paintCanvas.height);
              paintedCanvas = paintCanvas;
              
              // PASO 5: Aplicar textos
              applyTexts(paintedCanvas, state.texts || []).then(finalCanvas => {
                resolve(finalCanvas.toDataURL());
              });
            };
            paintImg.onerror = () => {
              // Si falla cargar la pintura, aplicar textos directamente
              applyTexts(filteredCanvas, state.texts || []).then(finalCanvas => {
                resolve(finalCanvas.toDataURL());
              });
            };
            return;
          }
        }

        // PASO 5: Aplicar textos (si no hay pintura)
        applyTexts(filteredCanvas, state.texts || []).then(finalCanvas => {
          resolve(finalCanvas.toDataURL());
        });
      };
      imgElement.onerror = () => resolve(state.originalPreview);
    });
  };

  // Actualizar preview cuando cambia el estado
  useEffect(() => {
    if (selectedImage && currentState) {
      applyTransformations(selectedImage, currentState).then(preview => {
        setImages(prev => prev.map(img => 
          img.id === selectedImage.id ? { ...img, editedPreview: preview } : img
        ));
      });
    }
  }, [currentState?.rotation, currentState?.cropArea, currentState?.filter, currentState?.paintData, selectedImageId]);

  // Durante el recorte, mostrar imagen original (sin rotación) para que el overlay coincida
  // Fuera del recorte, mostrar imagen con todas las transformaciones
  const displayUrl = (activeTool === 'crop' && selectedImage && currentState) 
    ? (currentState.originalPreview || selectedImage.preview)
    : (selectedImage?.editedPreview || selectedImage?.preview || '');

  const handleAddImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length === 0) {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    try {
      const newImagesPromises = imageFiles.map(async (file) => {
        const preview = await fileToBase64(file);
        return {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          file,
          preview,
          text: ''
        } as ImageItem;
      });

      const newImages = await Promise.all(newImagesPromises);
      
      if (newImages.length > 0) {
        setImages(prev => [...prev, ...newImages]);
        setSelectedImageId(newImages[0].id);
      }
    } catch (error) {
      console.error('Error loading images:', error);
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = (id: string) => {
    if (images.length === 1) {
      onClose();
      return;
    }
    setImages(prev => {
      const filtered = prev.filter(img => img.id !== id);
      if (selectedImageId === id && filtered.length > 0) {
        setSelectedImageId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleUpdateText = (id: string, text: string) => {
    setImages(prev => prev.map(img => 
      img.id === id ? { ...img, text } : img
    ));
  };

  // Funciones de recorte
  const initializeCropArea = () => {
    if (!selectedImage || !imageRef.current || !containerRef.current) return;
    
    const img = imageRef.current;
    
    // Usar dimensiones naturales de la imagen original (sin rotación)
    const imgElement = new Image();
    imgElement.src = imageStates[selectedImage.id]?.originalPreview || selectedImage.preview;
    imgElement.onload = () => {
      // En modo sticker, forzar recorte cuadrado y solo mover posición.
      // En modo normal, iniciar con toda la imagen.
      const cropArea: CropArea = stickerMode
        ? (() => {
            const side = Math.min(imgElement.width, imgElement.height);
            return {
              x: Math.floor((imgElement.width - side) / 2),
              y: Math.floor((imgElement.height - side) / 2),
              width: side,
              height: side
            };
          })()
        : {
            x: 0,
            y: 0,
            width: imgElement.width,
            height: imgElement.height
          };
      
      setImageStates(prev => ({
        ...prev,
        [selectedImage.id]: {
          ...prev[selectedImage.id],
          cropArea
        }
      }));
    };
  };

  const handleCropMouseDown = (e: React.MouseEvent, handle: string) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    setDragHandle(handle);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleCropMouseMove = (e: MouseEvent) => {
    if (!isDragging || !dragHandle || !selectedImage || !imageRef.current || !containerRef.current) return;
    
    const img = imageRef.current;
    const imgRect = img.getBoundingClientRect();
    
    // Calcular escala entre imagen renderizada y natural
    const scaleX = img.naturalWidth / imgRect.width;
    const scaleY = img.naturalHeight / imgRect.height;
    
    // Convertir movimiento del mouse a coordenadas de imagen natural
    const deltaX = (e.clientX - dragStart.x) * scaleX;
    const deltaY = (e.clientY - dragStart.y) * scaleY;
    
    const currentState = imageStates[selectedImage.id];
    if (!currentState?.cropArea) return;
    
    let newCropArea = { ...currentState.cropArea };

    // Modo sticker: el área es fija (cuadrada), solo se puede mover.
    if (stickerMode || dragHandle === 'move') {
      newCropArea.x += deltaX;
      newCropArea.y += deltaY;

      // Limitar el movimiento a los bordes de la imagen.
      newCropArea.x = Math.max(0, Math.min(newCropArea.x, img.naturalWidth - newCropArea.width));
      newCropArea.y = Math.max(0, Math.min(newCropArea.y, img.naturalHeight - newCropArea.height));

      setImageStates(prev => ({
        ...prev,
        [selectedImage.id]: {
          ...prev[selectedImage.id],
          cropArea: newCropArea
        }
      }));

      setDragStart({ x: e.clientX, y: e.clientY });
      return;
    }
    
    switch (dragHandle) {
      case 'nw': // Esquina superior izquierda
        newCropArea.x += deltaX;
        newCropArea.y += deltaY;
        newCropArea.width -= deltaX;
        newCropArea.height -= deltaY;
        break;
      case 'ne': // Esquina superior derecha
        newCropArea.y += deltaY;
        newCropArea.width += deltaX;
        newCropArea.height -= deltaY;
        break;
      case 'sw': // Esquina inferior izquierda
        newCropArea.x += deltaX;
        newCropArea.width -= deltaX;
        newCropArea.height += deltaY;
        break;
      case 'se': // Esquina inferior derecha
        newCropArea.width += deltaX;
        newCropArea.height += deltaY;
        break;
      case 'n': // Punto medio superior
        newCropArea.y += deltaY;
        newCropArea.height -= deltaY;
        break;
      case 's': // Punto medio inferior
        newCropArea.height += deltaY;
        break;
      case 'e': // Punto medio derecho
        newCropArea.width += deltaX;
        break;
      case 'w': // Punto medio izquierdo
        newCropArea.x += deltaX;
        newCropArea.width -= deltaX;
        break;
    }
    
    // Obtener dimensiones máximas de forma síncrona usando la imagen ya cargada
    const maxWidth = img.naturalWidth;
    const maxHeight = img.naturalHeight;
    
    // Validar dimensiones mínimas
    const MIN_SIZE = 50;
    if (newCropArea.width < MIN_SIZE) {
      const diff = MIN_SIZE - newCropArea.width;
      newCropArea.width = MIN_SIZE;
      // Si estamos ajustando desde la izquierda, mover x hacia atrás
      if (dragHandle === 'w' || dragHandle === 'nw' || dragHandle === 'sw') {
        newCropArea.x -= diff;
      }
    }
    if (newCropArea.height < MIN_SIZE) {
      const diff = MIN_SIZE - newCropArea.height;
      newCropArea.height = MIN_SIZE;
      // Si estamos ajustando desde arriba, mover y hacia atrás
      if (dragHandle === 'n' || dragHandle === 'nw' || dragHandle === 'ne') {
        newCropArea.y -= diff;
      }
    }
    
    // Validar límites - asegurar que x, y no sean negativos
    if (newCropArea.x < 0) {
      const diff = -newCropArea.x;
      newCropArea.x = 0;
      // Ajustar width para compensar
      newCropArea.width -= diff;
    }
    if (newCropArea.y < 0) {
      const diff = -newCropArea.y;
      newCropArea.y = 0;
      // Ajustar height para compensar
      newCropArea.height -= diff;
    }
    
    // Validar límites - asegurar que no exceda los límites de la imagen
    if (newCropArea.x + newCropArea.width > maxWidth) {
      newCropArea.width = maxWidth - newCropArea.x;
    }
    if (newCropArea.y + newCropArea.height > maxHeight) {
      newCropArea.height = maxHeight - newCropArea.y;
    }
    
    // Asegurar dimensiones válidas después de todas las validaciones
    if (newCropArea.width < MIN_SIZE) newCropArea.width = MIN_SIZE;
    if (newCropArea.height < MIN_SIZE) newCropArea.height = MIN_SIZE;
    
    // Actualizar el estado
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: {
        ...prev[selectedImage.id],
        cropArea: newCropArea
      }
    }));
    
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleCropMouseUp = () => {
    if (selectedImage && isDragging) {
      // Agregar al historial cuando se suelta el mouse
      const currentState = imageStates[selectedImage.id];
      if (currentState) {
        addToHistory(selectedImage.id, { ...currentState });
      }
    }
    setIsDragging(false);
    setDragHandle(null);
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleCropMouseMove);
      document.addEventListener('mouseup', handleCropMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleCropMouseMove);
        document.removeEventListener('mouseup', handleCropMouseUp);
      };
    }
  }, [isDragging, dragHandle, selectedImageId]);

  // Inicializar área de recorte cuando se activa la herramienta
  useEffect(() => {
    if (activeTool === 'crop' && selectedImage && !currentState?.cropArea) {
      setTimeout(() => initializeCropArea(), 100);
    }
  }, [activeTool, selectedImageId]);

  // En modo sticker: abrir siempre en herramienta de recorte.
  useEffect(() => {
    if (stickerMode) setActiveTool('crop');
  }, [stickerMode, selectedImageId]);

  // Inicializar canvas de pintura cuando se activa la herramienta
  useEffect(() => {
    if (activeTool === 'paint' && selectedImage && imageRef.current) {
      setTimeout(() => initializePaintCanvas(), 100);
    }
  }, [activeTool, selectedImageId, displayUrl]);

  // Función para agregar estado al historial
  const addToHistory = (imageId: string, newState: ImageState) => {
    setHistory(prev => {
      const currentHistory = prev[imageId] || [];
      const currentIndex = historyIndex[imageId] ?? -1;
      
      // Si estamos en medio del historial, eliminar todo lo que está después
      const newHistory = currentHistory.slice(0, currentIndex + 1);
      
      // Agregar nuevo estado
      newHistory.push({ ...newState });
      
      // Limitar el tamaño del historial a 50 estados
      const limitedHistory = newHistory.slice(-50);
      
      return {
        ...prev,
        [imageId]: limitedHistory
      };
    });
    
    setHistoryIndex(prev => {
      const newIndex = Math.min((prev[imageId] ?? -1) + 1, 49);
      return {
        ...prev,
        [imageId]: newIndex
      };
    });
  };

  // Funciones de undo/redo
  const handleUndo = () => {
    if (!selectedImage) return;
    
    const currentHistory = history[selectedImage.id] || [];
    const currentIndex = historyIndex[selectedImage.id] ?? 0;
    
    if (currentIndex > 0) {
      const previousState = currentHistory[currentIndex - 1];
      setHistoryIndex(prev => ({
        ...prev,
        [selectedImage.id]: currentIndex - 1
      }));
      setImageStates(prev => ({
        ...prev,
        [selectedImage.id]: { ...previousState }
      }));
    }
  };

  const handleRedo = () => {
    if (!selectedImage) return;
    
    const currentHistory = history[selectedImage.id] || [];
    const currentIndex = historyIndex[selectedImage.id] ?? 0;
    
    if (currentIndex < currentHistory.length - 1) {
      const nextState = currentHistory[currentIndex + 1];
      setHistoryIndex(prev => ({
        ...prev,
        [selectedImage.id]: currentIndex + 1
      }));
      setImageStates(prev => ({
        ...prev,
        [selectedImage.id]: { ...nextState }
      }));
    }
  };

  // Funciones de rotación
  const handleRotateLeft = () => {
    if (!selectedImage) return;
    const newState = {
      ...imageStates[selectedImage.id],
      rotation: (imageStates[selectedImage.id]?.rotation || 0) - 90
    };
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    addToHistory(selectedImage.id, newState);
  };

  const handleRotateRight = () => {
    if (!selectedImage) return;
    const newState = {
      ...imageStates[selectedImage.id],
      rotation: (imageStates[selectedImage.id]?.rotation || 0) + 90
    };
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    addToHistory(selectedImage.id, newState);
  };

  // Función para cambiar filtro
  const handleFilterChange = (filterType: FilterType) => {
    if (!selectedImage) return;
    const newState = {
      ...imageStates[selectedImage.id],
      filter: filterType
    };
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    addToHistory(selectedImage.id, newState);
  };

  // Inicializar canvas de pintura
  const initializePaintCanvas = () => {
    if (!selectedImage || !imageRef.current || !paintCanvasRef.current) return;
    
    const img = imageRef.current;
    const canvas = paintCanvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return;
    
    // Sincronizar tamaño del canvas con la imagen renderizada
    const rect = img.getBoundingClientRect();
    const containerRect = containerRef.current?.getBoundingClientRect();
    
    if (!containerRect) return;
    
    canvas.width = rect.width;
    canvas.height = rect.height;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    canvas.style.left = `${rect.left - containerRect.left}px`;
    canvas.style.top = `${rect.top - containerRect.top}px`;
    
    // Restaurar pintura anterior si existe
    const state = imageStates[selectedImage.id];
    if (state?.paintData) {
      const paintImg = new Image();
      paintImg.src = state.paintData;
      paintImg.onload = () => {
        ctx.drawImage(paintImg, 0, 0, canvas.width, canvas.height);
      };
    }
    
    paintContextRef.current = ctx;
  };

  // Funciones de pintura
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!paintCanvasRef.current || !paintContextRef.current) return;
    
    const canvas = paintCanvasRef.current;
    const ctx = paintContextRef.current;
    const rect = canvas.getBoundingClientRect();
    
    let clientX: number, clientY: number;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    setIsDrawing(true);
    
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !paintCanvasRef.current || !paintContextRef.current) return;
    
    const canvas = paintCanvasRef.current;
    const ctx = paintContextRef.current;
    const rect = canvas.getBoundingClientRect();
    
    let clientX: number, clientY: number;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing || !paintCanvasRef.current || !selectedImage) return;
    
    setIsDrawing(false);
    
    // Guardar estado del canvas
    const canvasData = paintCanvasRef.current.toDataURL();
    const newState = {
      ...imageStates[selectedImage.id],
      paintData: canvasData
    };
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    addToHistory(selectedImage.id, newState);
  };

  // Funciones para manejo de texto
  const addText = () => {
    if (!selectedImage || !imageRef.current || !containerRef.current) return;
    
    const img = imageRef.current;
    const container = containerRef.current;
    const rect = container.getBoundingClientRect();
    const imgRect = img.getBoundingClientRect();
    
    // Calcular posición central de la imagen
    const centerX = (imgRect.left + imgRect.width / 2 - rect.left) / imgRect.width * img.naturalWidth;
    const centerY = (imgRect.top + imgRect.height / 2 - rect.top) / imgRect.height * img.naturalHeight;
    
    const newText: TextElement = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      text: '',
      x: centerX,
      y: centerY,
      fontSize: 32,
      color: '#4a4a4a', // Gris oscuro por defecto
      fontFamily: textFontFamily,
      align: textAlign,
      backgroundColor: '#ffffff', // Fondo blanco por defecto
      rotation: 0,
      scale: 1,
      // ❌ ELIMINADO: mode - redundante con activeTextId
    };
    
    const currentState = imageStates[selectedImage.id];
    const newState = {
      ...currentState,
      texts: [...(currentState?.texts || []), newText]
    };
    
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    
    setActiveTextId(newText.id);
    addToHistory(selectedImage.id, newState);
  };

  const updateText = (id: string, updates: Partial<TextElement>) => {
    if (!selectedImage) return;
    
    const currentState = imageStates[selectedImage.id];
    const newTexts = (currentState?.texts || []).map(text =>
      text.id === id ? { ...text, ...updates } : text
    );
    
    const newState = {
      ...currentState,
      texts: newTexts
    };
    
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    
    // NO agregar al historial aquí - solo cuando se guarda el contenido (blur)
  };

  const deleteText = (id: string) => {
    if (!selectedImage) return;
    
    const currentState = imageStates[selectedImage.id];
    const newTexts = (currentState?.texts || []).filter(text => text.id !== id);
    
    const newState = {
      ...currentState,
      texts: newTexts
    };
    
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    
    if (activeTextId === id) {
      setActiveTextId(null);
    }
    
    addToHistory(selectedImage.id, newState);
  };

  // Funciones para manejo de formas
  const handleShapeMouseDown = (e: React.MouseEvent) => {
    if (!selectedImage || !imageRef.current || !containerRef.current || activeTool !== 'shape') return;
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const scaleX = img.naturalWidth / imgRect.width;
    const scaleY = img.naturalHeight / imgRect.height;
    
    const x = (e.clientX - imgRect.left) * scaleX;
    const y = (e.clientY - imgRect.top) * scaleY;
    
    setIsDrawingShape(true);
    setShapeStart({ x, y });
    setTempShape({ x, y, width: 0, height: 0 });
  };

  const handleShapeDrawMouseMove = (e: MouseEvent) => {
    if (!isDrawingShape || !selectedImage || !imageRef.current || !containerRef.current) return;
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const scaleX = img.naturalWidth / imgRect.width;
    const scaleY = img.naturalHeight / imgRect.height;
    
    const currentX = (e.clientX - imgRect.left) * scaleX;
    const currentY = (e.clientY - imgRect.top) * scaleY;
    
    const width = currentX - shapeStart.x;
    const height = currentY - shapeStart.y;
    
    setTempShape({
      x: shapeStart.x,
      y: shapeStart.y,
      width,
      height
    });
  };

  const handleShapeDrawMouseUp = () => {
    if (!isDrawingShape || !selectedImage || !tempShape) return;
    
    // Crear forma solo si tiene un tamaño mínimo
    if (Math.abs(tempShape.width) > 5 && Math.abs(tempShape.height) > 5) {
      const newShape: ShapeElement = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        type: selectedShapeType,
        x: tempShape.width < 0 ? tempShape.x + tempShape.width : tempShape.x,
        y: tempShape.height < 0 ? tempShape.y + tempShape.height : tempShape.y,
        width: Math.abs(tempShape.width),
        height: Math.abs(tempShape.height),
        fillColor: shapeFillColor,
        strokeColor: shapeStrokeColor || '#ffffff', // Color blanco por defecto
        strokeWidth: shapeStrokeWidth,
        rotation: 0
      };
      
      const currentState = imageStates[selectedImage.id];
      const newShapes = [...(currentState?.shapes || []), newShape];
      const newState = {
        ...currentState,
        shapes: newShapes
      };
      
      setImageStates(prev => ({
        ...prev,
        [selectedImage.id]: newState
      }));
      
      setSelectedShapeId(newShape.id);
      addToHistory(selectedImage.id, newState);
      // Cerrar el dropdown de formas pero mantener el modo "Formas" activo
      setShowShapeDropdown(false);
    }
    
    setIsDrawingShape(false);
    setTempShape(null);
  };

  useEffect(() => {
    if (isDrawingShape) {
      document.addEventListener('mousemove', handleShapeDrawMouseMove);
      document.addEventListener('mouseup', handleShapeDrawMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleShapeDrawMouseMove);
        document.removeEventListener('mouseup', handleShapeDrawMouseUp);
      };
    }
  }, [isDrawingShape, shapeStart, tempShape, selectedImageId]);

  // Sincronizar colores cuando se selecciona una forma
  useEffect(() => {
    if (selectedShapeId && selectedImage) {
      const currentState = imageStates[selectedImage.id];
      const shape = currentState?.shapes?.find(s => s.id === selectedShapeId);
      if (shape) {
        // Sincronizar colores de relleno y borde con la forma seleccionada
        setShapeFillColor(shape.fillColor);
        setShapeStrokeColor(shape.strokeColor);
        setShapeStrokeWidth(shape.strokeWidth);
      }
    }
  }, [selectedShapeId, selectedImage, imageStates]);

  // Sincronizar tipo de blur y intensidad cuando se selecciona un área de blur
  useEffect(() => {
    if (activeBlurId && selectedImage) {
      const currentState = imageStates[selectedImage.id];
      const blur = currentState?.blurAreas?.find(b => b.id === activeBlurId);
      if (blur) {
        setSelectedBlurType(blur.blurType);
        if (blur.pixelateIntensity) {
          setPixelateIntensity(blur.pixelateIntensity);
        }
      }
    }
  }, [activeBlurId, selectedImage, imageStates]);

  // Funciones para manejo de blur
  const addBlurArea = () => {
    if (!selectedImage || !imageRef.current) return;
    
    const img = imageRef.current;
    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;
    
    // Crear rectángulo en el centro de la imagen (30% del tamaño)
    const width = imgWidth * 0.3;
    const height = imgHeight * 0.3;
    const x = (imgWidth - width) / 2;
    const y = (imgHeight - height) / 2;
    
    const newBlur: BlurArea = {
      id: Date.now().toString(),
      x,
      y,
      width,
      height,
      blurType: selectedBlurType,
      pixelateIntensity: selectedBlurType === 'strong' ? pixelateIntensity : undefined
    };
    
    const currentState = imageStates[selectedImage.id];
    const newState = {
      ...currentState,
      blurAreas: [...(currentState?.blurAreas || []), newBlur]
    };
    
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    
    setActiveBlurId(newBlur.id);
    addToHistory(selectedImage.id, newState);
  };

  const updateBlurArea = (id: string, updates: Partial<BlurArea>) => {
    if (!selectedImage) return;
    
    const currentState = imageStates[selectedImage.id];
    const newBlurAreas = (currentState?.blurAreas || []).map(blur =>
      blur.id === id ? { ...blur, ...updates } : blur
    );
    
    const newState = {
      ...currentState,
      blurAreas: newBlurAreas
    };
    
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
  };

  const deleteBlurArea = (id: string) => {
    if (!selectedImage) return;
    
    const currentState = imageStates[selectedImage.id];
    const newBlurAreas = (currentState?.blurAreas || []).filter(blur => blur.id !== id);
    
    const newState = {
      ...currentState,
      blurAreas: newBlurAreas
    };
    
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    
    if (activeBlurId === id) {
      setActiveBlurId(null);
    }
    
    addToHistory(selectedImage.id, newState);
  };

  // Funciones para manejo de emojis
  const addEmoji = (emoji: string) => {
    if (!selectedImage || !imageRef.current) return;
    
    const img = imageRef.current;
    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;
    
    // Colocar emoji en el centro de la imagen
    const fontSize = Math.min(imgWidth, imgHeight) * 0.1;
    const x = (imgWidth - fontSize) / 2;
    const y = (imgHeight - fontSize) / 2;
    
    const newEmoji: EmojiElement = {
      id: Date.now().toString(),
      emoji,
      x,
      y,
      fontSize,
      rotation: 0,
      scale: 1
    };
    
    const currentState = imageStates[selectedImage.id];
    const newState = {
      ...currentState,
      emojis: [...(currentState?.emojis || []), newEmoji]
    };
    
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    
    setActiveEmojiId(newEmoji.id);
    setShowEmojiPicker(false);
    addToHistory(selectedImage.id, newState);
  };

  const updateEmoji = (id: string, updates: Partial<EmojiElement>) => {
    if (!selectedImage) return;
    
    const currentState = imageStates[selectedImage.id];
    const newEmojis = (currentState?.emojis || []).map(emoji =>
      emoji.id === id ? { ...emoji, ...updates } : emoji
    );
    
    const newState = {
      ...currentState,
      emojis: newEmojis
    };
    
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
  };

  const deleteEmoji = (id: string) => {
    if (!selectedImage) return;
    
    const currentState = imageStates[selectedImage.id];
    const newEmojis = (currentState?.emojis || []).filter(emoji => emoji.id !== id);
    
    const newState = {
      ...currentState,
      emojis: newEmojis
    };
    
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    
    if (activeEmojiId === id) {
      setActiveEmojiId(null);
    }
    
    addToHistory(selectedImage.id, newState);
  };

  // Animaciones para el dropdown de formas usando CSS
  useEffect(() => {
    if (showShapeDropdown && shapeDropdownRef.current) {
      const dropdown = shapeDropdownRef.current;
      dropdown.style.opacity = '1';
      dropdown.style.transform = 'translateY(0) scale(1)';
    }
  }, [showShapeDropdown]);

  // Animaciones para el panel de controles de formas
  useEffect(() => {
    if (activeTool === 'shape' && shapeControlsRef.current) {
      shapeControlsRef.current.style.opacity = '1';
      shapeControlsRef.current.style.transform = 'translateY(0)';
    }
  }, [activeTool]);

  // Animaciones para los color pickers
  useEffect(() => {
    if (showShapeFillColorPicker && shapeColorPickerRef.current) {
      shapeColorPickerRef.current.style.opacity = '1';
      shapeColorPickerRef.current.style.transform = 'translateY(0) scale(1)';
    }
  }, [showShapeFillColorPicker]);

  useEffect(() => {
    if (showShapeStrokeColorPicker && shapeStrokePickerRef.current) {
      shapeStrokePickerRef.current.style.opacity = '1';
      shapeStrokePickerRef.current.style.transform = 'translateY(0) scale(1)';
    }
  }, [showShapeStrokeColorPicker]);

  const updateShape = (id: string, updates: Partial<ShapeElement>) => {
    if (!selectedImage) return;
    
    const currentState = imageStates[selectedImage.id];
    const newShapes = (currentState?.shapes || []).map(shape =>
      shape.id === id ? { ...shape, ...updates } : shape
    );
    
    const newState = {
      ...currentState,
      shapes: newShapes
    };
    
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
  };

  const deleteShape = (id: string) => {
    if (!selectedImage) return;
    
    const currentState = imageStates[selectedImage.id];
    const newShapes = (currentState?.shapes || []).filter(shape => shape.id !== id);
    const newState = {
      ...currentState,
      shapes: newShapes
    };
    
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: newState
    }));
    
    if (activeShapeId === id) {
      setActiveShapeId(null);
      setEditorMode('idle');
    }
    
    addToHistory(selectedImage.id, newState);
  };

  // Funciones para arrastrar, rotar y escalar formas
  const handleShapeMouseDownForDrag = (e: React.MouseEvent, shapeId: string) => {
    if (!selectedImage || !imageRef.current || !containerRef.current) return;
    
    setActiveShapeId(shapeId);
    setEditorMode('shape');
    setPanel('SHAPES');
    setActiveTextId(null); // Asegurar que no hay texto activo
    setIsDraggingShape(true);
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const currentState = imageStates[selectedImage.id];
    const shape = currentState?.shapes.find(s => s.id === shapeId);
    if (!shape) return;
    
    const scaleX = imgRect.width / img.naturalWidth;
    const scaleY = imgRect.height / img.naturalHeight;
    
    const shapeScreenX = (shape.x * scaleX) + (imgRect.left - containerRect.left);
    const shapeScreenY = (shape.y * scaleY) + (imgRect.top - containerRect.top);
    
    setShapeDragStart({
      x: e.clientX - shapeScreenX,
      y: e.clientY - shapeScreenY
    });
  };

  const handleShapeMouseMove = (e: MouseEvent) => {
    // Si está escalando, usar la lógica de escalado
    if (isScalingShape && selectedShapeId && selectedImage) {
      handleShapeScaleMove(e);
      return;
    }
    
    // Si está rotando, usar la lógica de rotación
    if (isRotatingShape && selectedShapeId && selectedImage) {
      handleShapeRotateMove(e);
      return;
    }
    
    // Arrastre normal
    if (!isDraggingShape || !selectedShapeId || !selectedImage || !imageRef.current || !containerRef.current) return;
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const scaleX = img.naturalWidth / imgRect.width;
    const scaleY = img.naturalHeight / imgRect.height;
    
    const newX = ((e.clientX - shapeDragStart.x - (imgRect.left - containerRect.left)) * scaleX);
    const newY = ((e.clientY - shapeDragStart.y - (imgRect.top - containerRect.top)) * scaleY);
    
    updateShape(selectedShapeId, { x: newX, y: newY });
  };

  const handleShapeMouseUp = () => {
    if ((isDraggingShape || isRotatingShape || isScalingShape) && selectedImage && selectedShapeId) {
      const currentState = imageStates[selectedImage.id];
      addToHistory(selectedImage.id, currentState);
    }
    setIsDraggingShape(false);
    setIsRotatingShape(false);
    setIsScalingShape(false);
  };

  const handleShapeRotateMove = (e: MouseEvent) => {
    if (!isRotatingShape || !selectedShapeId || !selectedImage || !imageRef.current || !containerRef.current) return;
    
    const currentState = imageStates[selectedImage.id];
    const shape = currentState?.shapes.find(s => s.id === selectedShapeId);
    if (!shape) return;
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const scaleX = imgRect.width / img.naturalWidth;
    const scaleY = imgRect.height / img.naturalHeight;
    
    // Calcular el centro de la forma en coordenadas de pantalla
    const centerX = (shape.x + shape.width / 2) * scaleX + (imgRect.left - containerRect.left);
    const centerY = (shape.y + shape.height / 2) * scaleY + (imgRect.top - containerRect.top);
    
    // Calcular ángulo actual desde el centro hasta el mouse
    const currentAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX);
    const currentDegrees = (currentAngle * 180) / Math.PI;
    
    // Calcular ángulo inicial desde el centro hasta el punto donde se empezó a rotar
    const startAngle = Math.atan2(shapeTransformStart.centerY - centerY, shapeTransformStart.centerX - centerX);
    const startDegrees = (startAngle * 180) / Math.PI;
    
    // Calcular la diferencia de ángulo
    let deltaDegrees = currentDegrees - startDegrees;
    
    // Normalizar la diferencia a -180 a 180 para evitar saltos
    if (deltaDegrees > 180) deltaDegrees -= 360;
    if (deltaDegrees < -180) deltaDegrees += 360;
    
    // Aplicar el cambio al ángulo inicial de la forma
    const newRotation = shapeTransformStart.rotation + deltaDegrees;
    
    // Normalizar a 0-360
    const normalizedRotation = ((newRotation % 360) + 360) % 360;
    
    updateShape(selectedShapeId, { rotation: normalizedRotation });
  };

  const handleShapeScaleMove = (e: MouseEvent) => {
    if (!isScalingShape || !selectedShapeId || !selectedImage || !imageRef.current || !containerRef.current) return;
    
    const currentState = imageStates[selectedImage.id];
    const shape = currentState?.shapes.find(s => s.id === selectedShapeId);
    if (!shape) return;
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const scaleX = img.naturalWidth / imgRect.width;
    const scaleY = img.naturalHeight / imgRect.height;
    
    // Calcular el desplazamiento del mouse desde el inicio
    const deltaX = (e.clientX - shapeTransformStart.centerX) * scaleX;
    const deltaY = (e.clientY - shapeTransformStart.centerY) * scaleY;
    
    // Nuevas dimensiones (manteniendo el centro fijo)
    const newWidth = Math.max(10, shapeTransformStart.width + deltaX * 2);
    const newHeight = Math.max(10, shapeTransformStart.height + deltaY * 2);
    
    updateShape(selectedShapeId, { width: newWidth, height: newHeight });
  };

  useEffect(() => {
    if (isDraggingShape || isRotatingShape || isScalingShape) {
      document.addEventListener('mousemove', handleShapeMouseMove);
      document.addEventListener('mouseup', handleShapeMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleShapeMouseMove);
        document.removeEventListener('mouseup', handleShapeMouseUp);
      };
    }
  }, [isDraggingShape, isRotatingShape, isScalingShape, selectedShapeId, selectedImageId]);

  // Handlers para blur (similar a formas)
  const handleBlurMouseDownForDrag = (e: React.MouseEvent, blurId: string) => {
    if (!selectedImage || !imageRef.current || !containerRef.current) return;
    
    setActiveBlurId(blurId);
    setIsDraggingBlur(true);
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const currentState = imageStates[selectedImage.id];
    const blur = currentState?.blurAreas.find(b => b.id === blurId);
    if (!blur) return;
    
    const scaleX = imgRect.width / img.naturalWidth;
    const scaleY = imgRect.height / img.naturalHeight;
    
    const blurScreenX = (blur.x * scaleX) + (imgRect.left - containerRect.left);
    const blurScreenY = (blur.y * scaleY) + (imgRect.top - containerRect.top);
    
    setBlurDragStart({
      x: e.clientX - blurScreenX,
      y: e.clientY - blurScreenY
    });
  };

  const handleBlurMouseMove = (e: MouseEvent) => {
    if (isResizingBlur && activeBlurId && selectedImage && blurResizeHandle) {
      handleBlurResizeMove(e);
      return;
    }
    
    if (!isDraggingBlur || !activeBlurId || !selectedImage || !imageRef.current || !containerRef.current) return;
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const scaleX = img.naturalWidth / imgRect.width;
    const scaleY = img.naturalHeight / imgRect.height;
    
    const newX = ((e.clientX - blurDragStart.x - (imgRect.left - containerRect.left)) * scaleX);
    const newY = ((e.clientY - blurDragStart.y - (imgRect.top - containerRect.top)) * scaleY);
    
    updateBlurArea(activeBlurId, { x: newX, y: newY });
  };

  const handleBlurMouseUp = () => {
    if ((isDraggingBlur || isResizingBlur) && selectedImage && activeBlurId) {
      const currentState = imageStates[selectedImage.id];
      addToHistory(selectedImage.id, currentState);
    }
    setIsDraggingBlur(false);
    setIsResizingBlur(false);
    setBlurResizeHandle(null);
  };

  const handleBlurResizeMove = (e: MouseEvent) => {
    if (!isResizingBlur || !activeBlurId || !selectedImage || !imageRef.current || !containerRef.current || !blurResizeHandle) return;
    
    const currentState = imageStates[selectedImage.id];
    const blur = currentState?.blurAreas.find(b => b.id === activeBlurId);
    if (!blur) return;
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const scaleX = img.naturalWidth / imgRect.width;
    const scaleY = img.naturalHeight / imgRect.height;
    
    const deltaX = (e.clientX - blurResizeStart.mouseX) * scaleX;
    const deltaY = (e.clientY - blurResizeStart.mouseY) * scaleY;
    
    let newX = blurResizeStart.x;
    let newY = blurResizeStart.y;
    let newWidth = blurResizeStart.width;
    let newHeight = blurResizeStart.height;
    
    // Ajustar según el handle seleccionado
    switch (blurResizeHandle) {
      case 'nw': // Esquina superior izquierda
        newX = blurResizeStart.x + deltaX;
        newY = blurResizeStart.y + deltaY;
        newWidth = blurResizeStart.width - deltaX;
        newHeight = blurResizeStart.height - deltaY;
        break;
      case 'n': // Punto medio superior
        newY = blurResizeStart.y + deltaY;
        newHeight = blurResizeStart.height - deltaY;
        break;
      case 'ne': // Esquina superior derecha
        newY = blurResizeStart.y + deltaY;
        newWidth = blurResizeStart.width + deltaX;
        newHeight = blurResizeStart.height - deltaY;
        break;
      case 'e': // Punto medio derecho
        newWidth = blurResizeStart.width + deltaX;
        break;
      case 'se': // Esquina inferior derecha
        newWidth = blurResizeStart.width + deltaX;
        newHeight = blurResizeStart.height + deltaY;
        break;
      case 's': // Punto medio inferior
        newHeight = blurResizeStart.height + deltaY;
        break;
      case 'sw': // Esquina inferior izquierda
        newX = blurResizeStart.x + deltaX;
        newWidth = blurResizeStart.width - deltaX;
        newHeight = blurResizeStart.height + deltaY;
        break;
      case 'w': // Punto medio izquierdo
        newX = blurResizeStart.x + deltaX;
        newWidth = blurResizeStart.width - deltaX;
        break;
    }
    
    // Asegurar tamaño mínimo
    if (newWidth < 10) {
      const diff = 10 - newWidth;
      newWidth = 10;
      if (blurResizeHandle?.includes('w')) {
        newX -= diff;
      }
    }
    if (newHeight < 10) {
      const diff = 10 - newHeight;
      newHeight = 10;
      if (blurResizeHandle?.includes('n')) {
        newY -= diff;
      }
    }
    
    updateBlurArea(activeBlurId, { x: newX, y: newY, width: newWidth, height: newHeight });
  };

  const handleBlurResizeStart = (e: React.MouseEvent, handle: string) => {
    e.stopPropagation();
    e.preventDefault();
    
    if (!selectedImage || !imageRef.current || !containerRef.current || !activeBlurId) return;
    
    setIsResizingBlur(true);
    setBlurResizeHandle(handle);
    
    const currentState = imageStates[selectedImage.id];
    const blur = currentState?.blurAreas.find(b => b.id === activeBlurId);
    if (!blur) return;
    
    setBlurResizeStart({
      x: blur.x,
      y: blur.y,
      width: blur.width,
      height: blur.height,
      mouseX: e.clientX,
      mouseY: e.clientY
    });
  };

  useEffect(() => {
    if (isDraggingBlur || isResizingBlur) {
      document.addEventListener('mousemove', handleBlurMouseMove);
      document.addEventListener('mouseup', handleBlurMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleBlurMouseMove);
        document.removeEventListener('mouseup', handleBlurMouseUp);
      };
    }
  }, [isDraggingBlur, isResizingBlur, activeBlurId, selectedImageId, blurResizeHandle]);

  // Handlers para emojis (similar a formas)
  const handleEmojiMouseDownForDrag = (e: React.MouseEvent, emojiId: string) => {
    if (!selectedImage || !imageRef.current || !containerRef.current) return;
    
    setActiveEmojiId(emojiId);
    setIsDraggingEmoji(true);
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const currentState = imageStates[selectedImage.id];
    const emoji = currentState?.emojis.find(e => e.id === emojiId);
    if (!emoji) return;
    
    const scaleX = imgRect.width / img.naturalWidth;
    const scaleY = imgRect.height / img.naturalHeight;
    
    const emojiScreenX = (emoji.x * scaleX) + (imgRect.left - containerRect.left);
    const emojiScreenY = (emoji.y * scaleY) + (imgRect.top - containerRect.top);
    
    setEmojiDragStart({
      x: e.clientX - emojiScreenX,
      y: e.clientY - emojiScreenY
    });
  };

  const handleEmojiMouseMove = (e: MouseEvent) => {
    if (isScalingEmoji && activeEmojiId && selectedImage) {
      handleEmojiScaleMove(e);
      return;
    }
    
    if (isRotatingEmoji && activeEmojiId && selectedImage) {
      handleEmojiRotateMove(e);
      return;
    }
    
    if (!isDraggingEmoji || !activeEmojiId || !selectedImage || !imageRef.current || !containerRef.current) return;
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const scaleX = img.naturalWidth / imgRect.width;
    const scaleY = img.naturalHeight / imgRect.height;
    
    const newX = ((e.clientX - emojiDragStart.x - (imgRect.left - containerRect.left)) * scaleX);
    const newY = ((e.clientY - emojiDragStart.y - (imgRect.top - containerRect.top)) * scaleY);
    
    updateEmoji(activeEmojiId, { x: newX, y: newY });
  };

  const handleEmojiMouseUp = () => {
    if ((isDraggingEmoji || isRotatingEmoji || isScalingEmoji) && selectedImage && activeEmojiId) {
      const currentState = imageStates[selectedImage.id];
      addToHistory(selectedImage.id, currentState);
    }
    setIsDraggingEmoji(false);
    setIsRotatingEmoji(false);
    setIsScalingEmoji(false);
    // Reset transform start para evitar bugs en la próxima interacción
    setEmojiTransformStart({ 
      width: 0, 
      height: 0, 
      rotation: 0, 
      centerX: 0, 
      centerY: 0,
      startX: 0,
      startY: 0,
      startDistance: 0,
      initialScale: 1
    });
  };

  const handleEmojiRotateMove = (e: MouseEvent) => {
    if (!isRotatingEmoji || !activeEmojiId || !selectedImage || !imageRef.current || !containerRef.current) return;
    
    const currentState = imageStates[selectedImage.id];
    const emoji = currentState?.emojis.find(e => e.id === activeEmojiId);
    if (!emoji) return;
    
    // Usar el centro guardado al iniciar la rotación (coordenadas de pantalla)
    const centerX = emojiTransformStart.centerX;
    const centerY = emojiTransformStart.centerY;
    
    // Calcular ángulo actual del mouse respecto al centro
    const currentAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX);
    const currentDegrees = (currentAngle * 180) / Math.PI;
    
    // Calcular ángulo inicial (usando el punto inicial guardado)
    const startAngle = Math.atan2(emojiTransformStart.startY - centerY, emojiTransformStart.startX - centerX);
    const startDegrees = (startAngle * 180) / Math.PI;
    
    // Calcular diferencia de ángulo
    let deltaDegrees = currentDegrees - startDegrees;
    
    // Normalizar el delta para evitar saltos de 360°
    if (deltaDegrees > 180) deltaDegrees -= 360;
    if (deltaDegrees < -180) deltaDegrees += 360;
    
    // Aplicar el delta a la rotación inicial
    const newRotation = emojiTransformStart.rotation + deltaDegrees;
    const normalizedRotation = ((newRotation % 360) + 360) % 360;
    
    updateEmoji(activeEmojiId, { rotation: normalizedRotation });
  };

  const handleEmojiScaleMove = (e: MouseEvent) => {
    if (!isScalingEmoji || !activeEmojiId || !selectedImage || !imageRef.current || !containerRef.current) return;
    
    // Usar el centro guardado al iniciar el scale (coordenadas de pantalla)
    const centerX = emojiTransformStart.centerX;
    const centerY = emojiTransformStart.centerY;
    
    // Calcular distancia actual del mouse al centro
    const currentDistance = Math.sqrt(
      Math.pow(e.clientX - centerX, 2) + Math.pow(e.clientY - centerY, 2)
    );
    
    // Usar la distancia inicial guardada
    const startDistance = emojiTransformStart.startDistance || 1;
    
    // Calcular factor de escala basado en la relación de distancias
    const scaleFactor = currentDistance / startDistance;
    
    // Aplicar el factor a la escala inicial (no a la actual, para evitar acumulación)
    const initialScale = emojiTransformStart.initialScale || 1;
    const newScale = Math.max(0.1, Math.min(5, initialScale * scaleFactor));
    
    updateEmoji(activeEmojiId, { scale: newScale });
  };

  useEffect(() => {
    if (isDraggingEmoji || isRotatingEmoji || isScalingEmoji) {
      document.addEventListener('mousemove', handleEmojiMouseMove);
      document.addEventListener('mouseup', handleEmojiMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleEmojiMouseMove);
        document.removeEventListener('mouseup', handleEmojiMouseUp);
      };
    }
  }, [isDraggingEmoji, isRotatingEmoji, isScalingEmoji, activeEmojiId, selectedImageId]);

  // Listener global para deseleccionar todo cuando se hace click fuera
  useEffect(() => {
    // Agregar listener si hay algo seleccionado O si hay un tool activo
    const hasSelection = activeTextId || activeShapeId || activeBlurId || activeEmojiId;
    const hasActiveTool = activeTool !== null;
    
    if (!hasSelection && !hasActiveTool) {
      return;
    }

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target) return;
      
      // Usar elementFromPoint para obtener el elemento real en el punto del click
      // Esto es más confiable que usar target directamente (el target puede ser el SVG dentro del botón)
      const elementAtPoint = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement;
      const checkElement = elementAtPoint || target;
      
      // ✅ CRÍTICO: Verificar PRIMERO si el click es en el botón del emoji o en el picker
      // Esto debe hacerse ANTES de cualquier otra verificación porque el handleClickOutside
      // se ejecuta en fase de captura (antes que onMouseDown), y necesitamos prevenir
      // que cierre el picker antes de que se abra
      const isEmojiButtonClick = checkElement.closest('[data-emoji-button="true"]') !== null || 
                                 checkElement.hasAttribute('data-emoji-button') ||
                                 (textEmojiButtonRef.current && (
                                   textEmojiButtonRef.current.contains(checkElement) || 
                                   checkElement === textEmojiButtonRef.current ||
                                   textEmojiButtonRef.current.contains(target) ||
                                   target === textEmojiButtonRef.current
                                 ));
      const isEmojiPickerClick = checkElement.closest('[data-emoji-picker]') !== null || 
                                 target.closest('[data-emoji-picker]') !== null;
      
      if (isEmojiButtonClick || isEmojiPickerClick) {
        console.log('✅ handleClickOutside - PRIMERO: Ignorando click en botón/picker del emoji');
        return; // NO hacer nada si el click es en el botón o picker
      }
      
      // PRIMERO: Verificar si el click es en la barra superior de herramientas (top toolbar)
      // La barra superior contiene los 7 botones (crop, filter, paint, text, shape, blur, emoji, hd)
      // Si es un click en la barra superior, NO hacer nada (no deseleccionar)
      const isTopToolbar = checkElement.closest('[data-top-toolbar="true"]') !== null;
      
      if (isTopToolbar) {
        return; // No deseleccionar si se hace click en la barra superior de herramientas
      }
      
      // SEGUNDO: Verificar si el click es en un panel de control (blur, text, shape, emoji, paint, filter, crop)
      // Los paneles de control están debajo de la galería y tienen el atributo data-control-panel
      // Si es un click en un panel de control, NO hacer nada (no deseleccionar)
      const isControlPanel = 
        // Detectar por atributo data-control-panel (más confiable)
        checkElement.closest('[data-control-panel="true"]') !== null ||
        // Detectar por clases específicas de paneles de control (fallback)
        checkElement.closest('.shape-controls') !== null ||
        checkElement.closest('.text-controls') !== null ||
        checkElement.closest('.blur-controls') !== null ||
        checkElement.closest('.emoji-controls') !== null ||
        // Detectar por buscar un div padre que tenga las características de un panel de control
        // Los paneles tienen bg-[#1a1a1a], border-t border-[#1a1a1a], y shrink-0
        (() => {
          let current = checkElement.parentElement;
          let depth = 0;
          while (current && current !== document.body && depth < 10) {
            // Verificar atributo data-control-panel primero
            if (current.getAttribute && current.getAttribute('data-control-panel') === 'true') {
              return true;
            }
            
            // ✅ Convertir className a string seguro (puede ser SVGAnimatedString o string)
            let classList = '';
            if (typeof current.className === 'string') {
              classList = current.className;
            } else if (current.className) {
              // Para SVGAnimatedString u otros tipos
              classList = String(current.className);
            }
            // Verificar si tiene las características de un panel de control
            // Los paneles de control tienen: bg-[#1a1a1a], border-t, border-[#1a1a1a], y shrink-0
            const hasBg = classList.includes('bg-[#1a1a1a]');
            const hasBorderTop = classList.includes('border-t');
            const hasBorderColor = classList.includes('border-[#1a1a1a]');
            const hasShrink = classList.includes('shrink-0');
            
            if (hasBg && hasBorderTop && hasBorderColor && hasShrink) {
              return true;
            }
            current = current.parentElement;
            depth++;
          }
          return false;
        })();
      
      // Si es un click en un panel de control, NO hacer nada
      if (isControlPanel) {
        return; // No deseleccionar si se hace click en un panel de control
      }
      
      // Si el click es en un elemento seleccionable (texto, forma, blur, emoji), no hacer nada
      const isClickableElement = checkElement.closest('[data-text-id]') || 
                                checkElement.closest('[data-shape-id]') || 
                                checkElement.closest('[data-blur-id]') || 
                                checkElement.closest('[data-emoji-id]');
      
      if (isClickableElement) {
        return; // No deseleccionar si se hace click en un elemento seleccionable
      }
      
      // Verificar que no sea un handle de transformación
      const isTransformHandle = checkElement.closest('.cursor-grab') || 
                               checkElement.closest('.cursor-grabbing') ||
                               checkElement.closest('.cursor-nwse-resize') || 
                               checkElement.closest('.cursor-nesw-resize') ||
                               checkElement.closest('.cursor-ew-resize') ||
                               checkElement.closest('.cursor-ns-resize') ||
                               checkElement.classList.contains('cursor-grab') ||
                               checkElement.classList.contains('cursor-grabbing') ||
                               checkElement.classList.contains('cursor-nwse-resize') ||
                               checkElement.classList.contains('cursor-nesw-resize') ||
                               checkElement.classList.contains('cursor-ew-resize') ||
                               checkElement.classList.contains('cursor-ns-resize');
      
      if (isTransformHandle) {
        return; // No deseleccionar durante transformaciones
      }
      
      // Verificar si el click está dentro del canvas
      const canvasRoot = containerRef.current;
      const isInsideCanvas = canvasRoot && canvasRoot.contains(checkElement);
      
      // ✅ MODELO WHATSAPP: Click fuera → salir de editing a selected
      // ❌ NO eliminar texto aquí - la eliminación solo ocurre en onBlur
      if (textMode === 'editing' && activeTextId) {
        // Verificar que el click NO fue en el texto activo
        const activeTextElement = document.querySelector(`[data-text-id="${activeTextId}"]`) as HTMLElement;
        if (activeTextElement && !activeTextElement.contains(checkElement)) {
          // Click fuera del texto → salir de editing a selected
          console.log('✅ handleClickOutside - Salir de editing a selected');
          setTextMode('selected');
          // Cerrar emoji picker si está abierto
          if (showTextEmojiPicker) {
            setShowTextEmojiPicker(false);
          }
          return;
        }
      }
      
      // ✅ Si el picker está abierto Y el click es FUERA del picker/botón, cerrarlo
      if (showTextEmojiPicker) {
        console.log('✅ handleClickOutside - Picker abierto, click fuera detectado, cerrando picker');
        setShowTextEmojiPicker(false);
        return;
      }
      
      // ✅ MODELO WHATSAPP: Click fuera total → idle (deseleccionar)
      if (textMode === 'selected' && activeTextId) {
        // Verificar que el click NO fue en el texto activo
        const activeTextElement = document.querySelector(`[data-text-id="${activeTextId}"]`) as HTMLElement;
        if (activeTextElement && !activeTextElement.contains(checkElement)) {
          // Click fuera del texto → deseleccionar
          console.log('✅ handleClickOutside - Deseleccionar texto');
          setActiveTextId(null);
          setTextMode('idle');
          return;
        }
      }
      
      // Si el click está fuera del canvas, verificar si es en controles interactivos
      // Si NO es en controles interactivos, activar Editor pro
      if (!isInsideCanvas) {
        // Verificar si es un click en controles interactivos (toolbar, inputs, etc.)
        // NOTA: Ya verificamos isControlPanel arriba, así que no lo incluimos aquí
        const isInteractiveControl = checkElement.closest('button') || 
                                   checkElement.closest('input') || 
                                   checkElement.closest('[contenteditable]') || 
                                   checkElement.closest('.shape-dropdown') || 
                                   checkElement.closest('[data-emoji-picker]');
        
        // Si NO es un control interactivo, activar Editor pro
        // Esto incluye clicks en áreas vacías, fondo del editor, etc.
        if (!isInteractiveControl) {
          handleDeselectAll(true);
          return;
        }
      }
      
      // Si llegamos aquí y el click está fuera del canvas completamente, activar Editor pro
      // Esto incluye clicks fuera de la imagen, fuera del área de trabajo, etc.
      if (!canvasRoot || !isInsideCanvas) {
        // Activar Editor pro cuando se hace click fuera del canvas
        handleDeselectAll(true);
        return;
      }
      
      // Si está dentro del canvas pero fuera de elementos seleccionables,
      // también activar Editor pro (esto ya lo maneja el handler del canvas, pero lo hacemos aquí también por seguridad)
    };

    // Usar capture phase para capturar antes que otros handlers
    // Esto asegura que se ejecute antes de los stopPropagation
    document.addEventListener('mousedown', handleClickOutside, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside, true);
    };
  }, [activeTextId, activeShapeId, activeBlurId, activeEmojiId, activeTool, handleDeselectAll, showTextEmojiPicker, textEmojiButtonRef, textMode]);

  const handleTextMouseDown = (e: React.MouseEvent, textId: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!selectedImage || !imageRef.current || !containerRef.current) return;
    
    // ✅ MODELO WHATSAPP: Solo permitir drag en modo selected, no en editing
    if (textMode === 'editing' && activeTextId === textId) {
      return; // No permitir drag mientras se está editando
    }
    
    setActiveTextId(textId);
    setTextMode('selected'); // ✅ Asegurar que está en modo selected para drag
    setEditorMode('text');
    setPanel('TEXT');
    setActiveShapeId(null); // Asegurar que no hay forma activa
    setIsDraggingText(true);
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    // Obtener posición actual del texto en coordenadas de pantalla
    const currentText = imageStates[selectedImage.id]?.texts.find(t => t.id === textId);
    if (!currentText) return;
    
    const scaleX = imgRect.width / img.naturalWidth;
    const scaleY = imgRect.height / img.naturalHeight;
    
    const textScreenX = (currentText.x * scaleX) + (imgRect.left - containerRect.left);
    const textScreenY = (currentText.y * scaleY) + (imgRect.top - containerRect.top);
    
    setTextDragStart({
      x: e.clientX - textScreenX,
      y: e.clientY - textScreenY
    });
  };

  const handleTextMouseMove = (e: MouseEvent) => {
    // Si está escalando, usar la lógica de escalado
    if (isScalingText && activeTextId && selectedImage) {
      handleTextScaleMove(e);
      return;
    }
    
    // Si está rotando, usar la lógica de rotación
    if (isRotatingText && activeTextId && selectedImage) {
      handleTextRotateMove(e);
      return;
    }
    
    // Arrastre normal
    if (!isDraggingText || !activeTextId || !selectedImage || !imageRef.current || !containerRef.current) return;
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const scaleX = img.naturalWidth / imgRect.width;
    const scaleY = img.naturalHeight / imgRect.height;
    
    const newX = ((e.clientX - textDragStart.x - (imgRect.left - containerRect.left)) * scaleX);
    const newY = ((e.clientY - textDragStart.y - (imgRect.top - containerRect.top)) * scaleY);
    
    updateText(activeTextId, { x: newX, y: newY });
  };
  
  // Función para escalado de texto (mantiene el centro fijo, solo cambia width/height)
  const handleTextScaleMove = (e: MouseEvent) => {
    if (!isScalingText || !activeTextId || !selectedImage || !imageRef.current || !containerRef.current) return;
    
    const currentText = imageStates[selectedImage.id]?.texts.find(t => t.id === activeTextId);
    if (!currentText) return;
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    const scaleX = img.naturalWidth / imgRect.width;
    const scaleY = img.naturalHeight / imgRect.height;
    
    // Calcular el desplazamiento del mouse desde el inicio
    const deltaX = (e.clientX - transformStart.x) * scaleX;
    const deltaY = (e.clientY - transformStart.y) * scaleY;
    
    // Nuevas dimensiones (manteniendo el centro fijo)
    const newWidth = Math.max(20, transformStart.width + deltaX); // Mínimo 20px
    const newHeight = Math.max(20, transformStart.height + deltaY); // Mínimo 20px
    
    // Calcular nuevo fontSize basado en el nuevo ancho/alto
    // Aproximación: fontSize ≈ height / 1.2
    const newFontSize = (newHeight / 1.2) * (imageRef.current.naturalHeight / imgRect.height);
    
    // IMPORTANTE: NO mover x/y, solo cambiar el fontSize (que efectivamente escala el texto)
    // El centro se mantiene porque x/y no cambian
    updateText(activeTextId, { 
      fontSize: Math.max(10, newFontSize) // Mínimo 10px
    });
  };

  const handleTextMouseUp = () => {
    if (isDraggingText && selectedImage && activeTextId) {
      const currentState = imageStates[selectedImage.id];
      addToHistory(selectedImage.id, currentState);
    }
    setIsDraggingText(false);
  };

  // Funciones para rotación y escalado
  const handleTextRotateMove = (e: MouseEvent) => {
    if (!isRotatingText || !activeTextId || !selectedImage || !imageRef.current || !containerRef.current) return;
    
    const currentText = imageStates[selectedImage.id]?.texts.find(t => t.id === activeTextId);
    if (!currentText) return;
    
    const img = imageRef.current;
    const container = containerRef.current;
    const imgRect = img.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    // Calcular el centro del texto en coordenadas de pantalla
    const scaleX = imgRect.width / img.naturalWidth;
    const scaleY = imgRect.height / img.naturalHeight;
    
    // Calcular dimensiones del texto
    const fontSize = (currentText.fontSize * scaleX) * (currentText.scale || 1);
    const textWidth = currentText.text.length * fontSize * 0.6; // Aproximación
    const textHeight = fontSize * 1.2;
    
    // Calcular centro según alineación
    let centerX = currentText.x * scaleX;
    if (currentText.align === 'center') {
      centerX = currentText.x * scaleX;
    } else if (currentText.align === 'right') {
      centerX = (currentText.x * scaleX) - textWidth / 2;
    } else {
      centerX = (currentText.x * scaleX) + textWidth / 2;
    }
    const centerY = (currentText.y * scaleY) + textHeight / 2;
    
    // Convertir a coordenadas de pantalla
    const screenCenterX = centerX + (imgRect.left - containerRect.left);
    const screenCenterY = centerY + (imgRect.top - containerRect.top);
    
    // Calcular ángulo desde el centro del texto hasta el mouse
    const angle = Math.atan2(e.clientY - screenCenterY, e.clientX - screenCenterX);
    const degrees = (angle * 180) / Math.PI;
    
    // Normalizar a 0-360
    const normalizedDegrees = degrees < 0 ? degrees + 360 : degrees;
    
    updateText(activeTextId, { rotation: normalizedDegrees });
  };

  const handleTextTransformUp = () => {
    if ((isRotatingText || isScalingText) && selectedImage && activeTextId) {
      const currentState = imageStates[selectedImage.id];
      addToHistory(selectedImage.id, currentState);
    }
    setIsRotatingText(false);
    setIsScalingText(false);
  };

  useEffect(() => {
    if (isDraggingText) {
      document.addEventListener('mousemove', handleTextMouseMove);
      document.addEventListener('mouseup', handleTextMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleTextMouseMove);
        document.removeEventListener('mouseup', handleTextMouseUp);
      };
    }
  }, [isDraggingText, activeTextId, selectedImageId]);

  useEffect(() => {
    if (isRotatingText) {
      document.addEventListener('mousemove', handleTextRotateMove);
      document.addEventListener('mouseup', handleTextTransformUp);
      return () => {
        document.removeEventListener('mousemove', handleTextRotateMove);
        document.removeEventListener('mouseup', handleTextTransformUp);
      };
    }
  }, [isRotatingText, activeTextId, selectedImageId]);

  useEffect(() => {
    if (isScalingText) {
      document.addEventListener('mousemove', handleTextScaleMove);
      document.addEventListener('mouseup', handleTextTransformUp);
      return () => {
        document.removeEventListener('mousemove', handleTextScaleMove);
        document.removeEventListener('mouseup', handleTextTransformUp);
      };
    }
  }, [isScalingText, activeTextId, selectedImageId]);

  // Función de restablecer
  const handleReset = () => {
    if (!selectedImage) return;
    const resetState: ImageState = {
      rotation: 0,
      cropArea: null,
      filter: 'none',
      originalPreview: imageStates[selectedImage.id]?.originalPreview || selectedImage.preview,
      texts: [],
      shapes: [],
      blurAreas: [],
      emojis: []
    };
    setImageStates(prev => ({
      ...prev,
      [selectedImage.id]: resetState
    }));
    // Reiniciar historial con el estado inicial
    setHistory(prev => ({
      ...prev,
      [selectedImage.id]: [resetState]
    }));
    setHistoryIndex(prev => ({
      ...prev,
      [selectedImage.id]: 0
    }));
  };

  // Exportar imagen recortada y rotada usando canvas (exactamente lo que ve el usuario)
  const exportCroppedImage = async (imgItem: ImageItem, state: ImageState): Promise<File> => {
    return new Promise((resolve, reject) => {
      const originalImg = new Image();
      originalImg.src = state.originalPreview;
      
      originalImg.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          reject(new Error('No se pudo obtener contexto de canvas'));
          return;
        }

        // Configurar calidad de renderizado
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // PASO 1: Aplicar recorte (si existe) desde imagen original
        let workingCanvas: HTMLCanvasElement;
        let workingCtx: CanvasRenderingContext2D | null;
        
        if (state.cropArea) {
          // Validar y ajustar coordenadas de recorte
          const cropX = Math.max(0, Math.min(state.cropArea.x, originalImg.width));
          const cropY = Math.max(0, Math.min(state.cropArea.y, originalImg.height));
          const cropWidth = Math.max(1, Math.min(state.cropArea.width, originalImg.width - cropX));
          const cropHeight = Math.max(1, Math.min(state.cropArea.height, originalImg.height - cropY));
          
          workingCanvas = document.createElement('canvas');
          workingCtx = workingCanvas.getContext('2d');
          
          if (!workingCtx) {
            reject(new Error('No se pudo crear canvas de recorte'));
            return;
          }
          
          workingCanvas.width = cropWidth;
          workingCanvas.height = cropHeight;
          workingCtx.imageSmoothingEnabled = true;
          workingCtx.imageSmoothingQuality = 'high';
          
          // Recortar desde imagen original usando coordenadas exactas
          workingCtx.drawImage(
            originalImg,
            cropX,        // x origen en imagen original
            cropY,        // y origen en imagen original
            cropWidth,    // ancho a recortar
            cropHeight,   // alto a recortar
            0,            // x destino en canvas
            0,            // y destino en canvas
            cropWidth,    // ancho destino
            cropHeight    // alto destino
          );
        } else {
          // No hay recorte, usar imagen completa
          workingCanvas = document.createElement('canvas');
          workingCtx = workingCanvas.getContext('2d');
          
          if (!workingCtx) {
            reject(new Error('No se pudo crear canvas'));
            return;
          }
          
          workingCanvas.width = originalImg.width;
          workingCanvas.height = originalImg.height;
          workingCtx.imageSmoothingEnabled = true;
          workingCtx.imageSmoothingQuality = 'high';
          workingCtx.drawImage(originalImg, 0, 0);
        }

        // PASO 2: Aplicar rotación (si existe)
        let rotatedCanvas = workingCanvas;
        if (state.rotation !== 0) {
          const rad = (state.rotation * Math.PI) / 180;
          const cos = Math.abs(Math.cos(rad));
          const sin = Math.abs(Math.sin(rad));
          const newWidth = workingCanvas.width * cos + workingCanvas.height * sin;
          const newHeight = workingCanvas.width * sin + workingCanvas.height * cos;
          
          const tempCanvas = document.createElement('canvas');
          const tempCtx = tempCanvas.getContext('2d');
          if (tempCtx) {
            tempCanvas.width = newWidth;
            tempCanvas.height = newHeight;
            
            tempCtx.imageSmoothingEnabled = true;
            tempCtx.imageSmoothingQuality = 'high';
            tempCtx.translate(newWidth / 2, newHeight / 2);
            tempCtx.rotate(rad);
            tempCtx.drawImage(
              workingCanvas,
              -workingCanvas.width / 2,
              -workingCanvas.height / 2
            );
            rotatedCanvas = tempCanvas;
          }
        }

        // PASO 3: Aplicar filtro (si existe)
        let filteredCanvas = rotatedCanvas;
        if (state.filter && state.filter !== 'none') {
          const tempCanvas = document.createElement('canvas');
          const tempCtx = tempCanvas.getContext('2d');
          if (tempCtx) {
            tempCanvas.width = rotatedCanvas.width;
            tempCanvas.height = rotatedCanvas.height;
            
            tempCtx.imageSmoothingEnabled = true;
            tempCtx.imageSmoothingQuality = 'high';
            
            // Aplicar filtro
            applyFilter(tempCtx, state.filter);
            
            // Dibujar imagen con filtro aplicado
            tempCtx.drawImage(rotatedCanvas, 0, 0);
            filteredCanvas = tempCanvas;
          }
        }

        // PASO 4: Aplicar pintura (si existe)
        let finalCanvas = filteredCanvas;
        if (state.paintData) {
          const paintCanvas = document.createElement('canvas');
          const paintCtx = paintCanvas.getContext('2d');
          if (paintCtx) {
            paintCanvas.width = filteredCanvas.width;
            paintCanvas.height = filteredCanvas.height;
            
            paintCtx.imageSmoothingEnabled = true;
            paintCtx.imageSmoothingQuality = 'high';
            
            // Dibujar imagen base
            paintCtx.drawImage(filteredCanvas, 0, 0);
            
            // Dibujar pintura encima (escalada a las dimensiones finales)
            const paintImg = new Image();
            paintImg.src = state.paintData;
            paintImg.onload = () => {
              paintCtx.drawImage(paintImg, 0, 0, paintCanvas.width, paintCanvas.height);
              finalCanvas = paintCanvas;
              
              // Aplicar textos después de la pintura
              applyTexts(finalCanvas, state.texts || []).then(textCanvas => {
                // Aplicar formas después de textos
                return applyShapes(textCanvas, state.shapes || []);
              }).then(shapeCanvas => {
                // Aplicar blur
                return applyBlurAreas(shapeCanvas, state.blurAreas || []);
              }).then(blurCanvas => {
                // Aplicar emojis
                return applyEmojis(blurCanvas, state.emojis || []);
              }).then(finalCanvas => {
                canvas.width = finalCanvas.width;
                canvas.height = finalCanvas.height;
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(finalCanvas, 0, 0);
                canvas.toBlob((blob) => {
                  if (!blob) {
                    reject(new Error('Error al generar blob'));
                    return;
                  }
                  
                  const fileName = imgItem.file.name || 'imagen.png';
                  const fileExtension = fileName.split('.').pop() || 'png';
                  const mimeType = blob.type || `image/${fileExtension}`;
                  
                  const file = new File([blob], fileName, { type: mimeType });
                  resolve(file);
                }, imgItem.file.type || 'image/png', 1.0);
              });
            };
            paintImg.onerror = () => {
              // Si falla cargar la pintura, aplicar textos directamente
              applyTexts(filteredCanvas, state.texts || []).then(textCanvas => {
                // Aplicar formas después de textos
                return applyShapes(textCanvas, state.shapes || []);
              }).then(shapeCanvas => {
                // Aplicar blur
                return applyBlurAreas(shapeCanvas, state.blurAreas || []);
              }).then(blurCanvas => {
                // Aplicar emojis
                return applyEmojis(blurCanvas, state.emojis || []);
              }).then(finalCanvas => {
                canvas.width = finalCanvas.width;
                canvas.height = finalCanvas.height;
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(finalCanvas, 0, 0);
                canvas.toBlob((blob) => {
                  if (!blob) {
                    reject(new Error('Error al generar blob'));
                    return;
                  }
                  
                  const fileName = imgItem.file.name || 'imagen.png';
                  const fileExtension = fileName.split('.').pop() || 'png';
                  const mimeType = blob.type || `image/${fileExtension}`;
                  
                  const file = new File([blob], fileName, { type: mimeType });
                  resolve(file);
                }, imgItem.file.type || 'image/png', 1.0);
              });
            };
            return;
          }
        }

        // PASO 5: Aplicar textos (si no hay pintura o después de pintura)
        applyTexts(finalCanvas, state.texts || []).then(textCanvas => {
          // PASO 6: Aplicar formas
          return applyShapes(textCanvas, state.shapes || []);
        }).then(shapeCanvas => {
          // PASO 7: Aplicar blur
          return applyBlurAreas(shapeCanvas, state.blurAreas || []);
        }).then(blurCanvas => {
          // PASO 8: Aplicar emojis
          return applyEmojis(blurCanvas, state.emojis || []);
        }).then(finalCanvas => {
          canvas.width = finalCanvas.width;
          canvas.height = finalCanvas.height;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(finalCanvas, 0, 0);
          canvas.toBlob((blob) => {
            if (!blob) {
              reject(new Error('Error al generar blob'));
              return;
            }
            
            // Crear File desde Blob
            const fileName = imgItem.file.name || 'imagen.png';
            const fileExtension = fileName.split('.').pop() || 'png';
            const mimeType = blob.type || `image/${fileExtension}`;
            
            const file = new File([blob], fileName, { type: mimeType });
            resolve(file);
          }, imgItem.file.type || 'image/png', 1.0); // Calidad máxima
        });
      };
      
      originalImg.onerror = () => reject(new Error('Error al cargar imagen original'));
    });
  };

  const handleSave = async () => {
    // Guardar todas las imágenes con sus textos y transformaciones aplicadas
    if (images.length === 0) {
      console.warn('No hay imágenes para enviar');
      return;
    }
    
    try {
      setIsLoading(true);
      
      // Exportar cada imagen con TODAS sus transformaciones aplicadas (textos, formas, blur, emojis, etc.)
      const itemsToSavePromises = images.map(async (img) => {
        const state = imageStates[img.id];
        
        // Verificar si hay cualquier tipo de transformación o elemento agregado
        const hasTransformations = state && (
          state.cropArea || 
          state.rotation !== 0 || 
          (state.filter && state.filter !== 'none') || 
          state.paintData || 
          (state.texts && state.texts.length > 0) || 
          (state.shapes && state.shapes.length > 0) || 
          (state.blurAreas && state.blurAreas.length > 0) || 
          (state.emojis && state.emojis.length > 0)
        );
        
        if (hasTransformations) {
          // Hay transformaciones o elementos agregados (textos, formas, blur, emojis, etc.)
          // Exportar desde canvas aplicando TODOS los cambios
          console.log(`Exportando imagen ${img.id} con transformaciones:`, {
            texts: state?.texts?.length || 0,
            shapes: state?.shapes?.length || 0,
            blurAreas: state?.blurAreas?.length || 0,
            emojis: state?.emojis?.length || 0,
            crop: !!state?.cropArea,
            rotation: state?.rotation || 0,
            filter: state?.filter || 'none',
            paint: !!state?.paintData
          });
          
          const exportedFile = await exportCroppedImage(img, state);
          return {
            ...img,
            file: exportedFile,
            // Actualizar preview también con la versión exportada
            preview: URL.createObjectURL(exportedFile)
          };
        } else {
          // No hay transformaciones, usar archivo original
          console.log(`Imagen ${img.id} sin transformaciones, usando archivo original`);
          return img;
        }
    });
      
      const itemsToSave = await Promise.all(itemsToSavePromises);
    
    console.log('✅ Guardando imágenes con todos los cambios:', itemsToSave.length, itemsToSave);
    // Llamar a onSave con todas las imágenes exportadas (con todos los cambios aplicados)
    onSave(itemsToSave);
    } catch (error) {
      console.error('❌ Error al exportar imágenes:', error);
      // En caso de error, intentar enviar imágenes originales
      onSave(images.map(img => ({ ...img, file: img.file })));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (canvasRef.current) {
      canvasRef.current.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = imageFile.name;
          a.click();
          URL.revokeObjectURL(url);
        }
      }, imageFile.type, 0.9);
    }
  };

  const tools = [
    { id: 'editor-pro', icon: Crop, label: 'Editor pro', title: 'Editor pro' },
    { id: 'crop', icon: Crop, label: 'Recortar y rotar', title: 'Recortar y rotar' },
    { id: 'filter', icon: Wand2, label: 'Filtrar', title: 'Filtrar' },
    { id: 'paint', icon: Edit3, label: 'Pintar', title: 'Pintar' },
    { id: 'text', icon: Type, label: 'Texto', title: 'Texto' },
    { id: 'shape', icon: Square, label: 'Formas', title: 'Formas' },
    { id: 'blur', icon: Sparkles, label: 'Desenfocar', title: 'Desenfocar' },
    { id: 'emoji', icon: Smile, label: 'Emoji', title: 'Emoji' },
    { id: 'hd', icon: Settings, label: 'HD', title: 'Este archivo multimedia no tiene resolución HD.' },
  ];

  return (
    <div className="fixed inset-0 z-[99999] bg-black flex flex-col">
      {/* Top Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#1a1a1a] border-b border-[#1a1a1a] shrink-0" data-top-toolbar="true">
        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-[#0d0f0f] transition-colors"
            title="Cerrar"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5 text-white" />
          </button>
          {/* Botón Deshacer - Solo aparece cuando hay cambios para deshacer (historyIndex > 0) */}
          {selectedImage && history[selectedImage.id] && (historyIndex[selectedImage.id] ?? 0) > 0 && (
          <button
              onClick={handleUndo}
            className="p-2 rounded-lg hover:bg-[#0d0f0f] transition-colors"
              title="Deshacer"
              aria-label="Deshacer"
          >
            <RotateCcw className="w-5 h-5 text-white" />
          </button>
          )}
          
          {/* Botón Rehacer - Solo aparece después de haber deshecho algo */}
          {selectedImage && history[selectedImage.id] && (historyIndex[selectedImage.id] ?? 0) < (history[selectedImage.id]?.length || 1) - 1 && (
            <button
              onClick={handleRedo}
              className="p-2 rounded-lg hover:bg-[#0d0f0f] transition-colors"
              title="Rehacer"
              aria-label="Rehacer"
            >
              <RotateCw className="w-5 h-5 text-white" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {tools.map((tool) => {
            const Icon = tool.icon;
            
            // Editor pro: botón completamente invisible pero funcional
            if (tool.id === 'editor-pro') {
              return (
                <button
                  key={tool.id}
                  onClick={() => {
                    setActiveTool(activeTool === tool.id ? null : tool.id);
                    setEditorMode('idle');
                    setShowShapeDropdown(false);
                  }}
                  className="opacity-0 pointer-events-none w-0 h-0 overflow-hidden p-0 m-0 border-0"
                  style={{ position: 'absolute', left: '-9999px' }}
                  title={tool.title}
                  aria-label={tool.label}
                >
                  <Icon className="w-5 h-5" />
                </button>
              );
            }
            
            // Para el botón de formas, mostrar dropdown cuando está activo
            if (tool.id === 'shape') {
              return (
                <div key={tool.id} className="relative">
                  <button
                    onClick={() => {
                      if (tool.id === 'shape') {
                        // MODELO ÚNICO: Click en botón FORMAS → editorMode = "shape", activeTextId = null
                        if (activeTool === 'shape') {
                          setShowShapeDropdown(!showShapeDropdown);
                        } else {
                          setActiveTool('shape');
                          setEditorMode('shape');
                          setActiveTextId(null); // Asegurar que no hay texto activo
                          setActiveShapeId(null); // Deseleccionar cualquier forma existente
                          setShowShapeDropdown(true);
                        }
                      } else if (tool.id === 'text') {
                        // ✅ COMPORTAMIENTO WHATSAPP: Crear texto inmediatamente al hacer click
                        if (activeTool === tool.id) {
                          // Si ya está activo, desactivar
                          setActiveTool(null);
                          setEditorMode('idle');
                        } else {
                          // ✅ Crear texto inmediatamente en el centro del canvas
                          if (selectedImage && imageRef.current && containerRef.current) {
                            const img = imageRef.current;
                            const container = containerRef.current;
                            const imgRect = img.getBoundingClientRect();
                            const containerRect = container.getBoundingClientRect();
                            
                            // Calcular posición central de la imagen (mismo cálculo que addText)
                            const centerX = (imgRect.left + imgRect.width / 2 - containerRect.left) / imgRect.width * img.naturalWidth;
                            const centerY = (imgRect.top + imgRect.height / 2 - containerRect.top) / imgRect.height * img.naturalHeight;
                            
                            const newText: TextElement = {
                              id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                              text: '',
                              x: centerX,
                              y: centerY,
                              fontSize: 32,
                              color: textColor,
                              fontFamily: textFontFamily,
                              align: textAlign,
                              backgroundColor: textBackgroundColor || '#ffffff',
                              rotation: 0,
                              scale: 1,
                            };
                            
                            const currentState = imageStates[selectedImage.id];
                            const newTexts = [...(currentState?.texts || []), newText];
                            const newState = {
                              ...currentState,
                              texts: newTexts
                            };
                            
                            setImageStates(prev => ({
                              ...prev,
                              [selectedImage.id]: newState
                            }));
                            
                            // Activar esta caja para edición
                            setActiveTextEditor({
                              id: newText.id,
                              x: newText.x,
                              y: newText.y,
                              text: '',
                              fontSize: 32,
                              color: textColor,
                              fontFamily: textFontFamily,
                              align: textAlign,
                              backgroundColor: textBackgroundColor || '#ffffff',
                              rotation: 0,
                              scale: 1
                            });
                            
                            setActiveTextId(newText.id);
                            setTextMode('editing'); // ✅ Texto nuevo siempre en modo editing (estilo WhatsApp)
                            setActiveTool('text');
                            setEditorMode('text');
                            setActiveShapeId(null);
                            addToHistory(selectedImage.id, newState);
                            
                            // ✅ Focus inmediato después de que React renderice (estilo WhatsApp)
                            requestAnimationFrame(() => {
                              setTimeout(() => {
                                const textElement = document.querySelector(`[data-text-id="${newText.id}"]`) as HTMLElement;
                                // ✅ Proteger focus() - verificar que el elemento existe y está en el DOM
                                if (textElement && document.contains(textElement)) {
                                  textElement.focus();
                                  // Posicionar cursor al inicio del contenido vacío
                                  const range = document.createRange();
                                  const sel = window.getSelection();
                                  range.selectNodeContents(textElement);
                                  range.collapse(true);
                                  sel?.removeAllRanges();
                                  sel?.addRange(range);
                                  // Guardar el range para emoji insertion
                                  savedRangesRef.current.set(newText.id, range.cloneRange());
                                }
                              }, 0);
                            });
                          } else {
                            // Si no hay imagen seleccionada, solo activar el tool
                            setActiveTool('text');
                            setEditorMode('text');
                            setActiveShapeId(null);
                          }
                        }
                        setShowShapeDropdown(false);
                      } else {
                        setActiveTool(activeTool === tool.id ? null : tool.id);
                        setEditorMode('idle');
                        setShowShapeDropdown(false);
                      }
                    }}
                    className={`p-2 rounded-lg transition-colors relative ${
                      activeTool === tool.id 
                        ? 'bg-[#00ff00]/20 text-[#00ff00]' 
                        : 'hover:bg-[#0d0f0f] text-white'
                    }`}
                    title={tool.title}
                    aria-label={tool.label}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                  
                  {/* Dropdown de tipos de forma - aparece cuando shape está activo y showShapeDropdown es true */}
                  {activeTool === 'shape' && showShapeDropdown && (
                    <>
                      {/* Overlay para cerrar al hacer clic fuera - NO debe bloquear clicks en la imagen */}
                      <div 
                        className="fixed inset-0 z-40"
                        style={{ pointerEvents: 'none' }}
                        onClick={(e) => {
                          // Solo cerrar el dropdown si se hace click fuera del dropdown
                          const target = e.target as HTMLElement;
                          if (!target.closest('.shape-dropdown')) {
                            setShowShapeDropdown(false);
                            // NO cerrar el modo formas, solo el dropdown
                          }
                        }}
                      />
                      <div 
                        ref={shapeDropdownRef}
                        className="shape-dropdown absolute top-full left-0 mt-2 bg-[#0d0f0f] border border-[#1a1a1a] rounded-xl shadow-2xl z-50 p-3 min-w-[220px] backdrop-blur-sm transition-all duration-300 ease-out"
                        style={{ opacity: 0, transform: 'translateY(-10px) scale(0.95)' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex flex-col gap-1.5">
                          <div className="px-2 py-1.5 mb-1 border-b border-[#1a1a1a]">
                            <span className="text-xs font-semibold text-white/50 uppercase tracking-wider">Tipos de Forma</span>
                          </div>
                          {[
                            { type: 'rectangle' as ShapeType, icon: Square, label: 'Rectángulo', desc: 'Forma rectangular' },
                            { type: 'circle' as ShapeType, icon: Circle, label: 'Círculo', desc: 'Forma circular' },
                            { type: 'line' as ShapeType, icon: Minus, label: 'Línea', desc: 'Línea recta' },
                            { type: 'arrow' as ShapeType, icon: ArrowRight, label: 'Flecha', desc: 'Flecha direccional' }
                          ].map(({ type, icon: ShapeIcon, label, desc }, index) => (
                            <button
                              key={type}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedShapeType(type);
                                // Cerrar el dropdown después de seleccionar un tipo
                                setShowShapeDropdown(false);
                              }}
                              className={`group flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 relative overflow-hidden animate-in fade-in slide-in-from-left ${
                                selectedShapeType === type
                                  ? 'bg-gradient-to-r from-[#00ff00]/20 to-[#00ff00]/10 text-[#00ff00] border border-[#00ff00]/30 shadow-lg shadow-[#00ff00]/10'
                                  : 'hover:bg-[#1a1a1a] text-white/70 hover:text-white border border-transparent hover:border-[#1a1a1a]'
                              }`}
                              style={{ 
                                animationDelay: `${index * 50}ms`
                              }}
                            >
                              {selectedShapeType === type && (
                                <div className="absolute inset-0 bg-[#00ff00]/5 animate-pulse" />
                              )}
                              <div className={`relative z-10 p-2 rounded-lg ${
                                selectedShapeType === type 
                                  ? 'bg-[#00ff00]/10' 
                                  : 'bg-[#1a1a1a] group-hover:bg-[#0d0f0f]'
                              } transition-colors`}>
                                <ShapeIcon className={`w-5 h-5 transition-transform ${
                                  selectedShapeType === type ? 'scale-110' : 'group-hover:scale-105'
                                }`} />
                              </div>
                              <div className="flex-1 text-left">
                                <div className="text-sm font-medium">{label}</div>
                                <div className={`text-xs ${
                                  selectedShapeType === type ? 'text-[#00ff00]/70' : 'text-white/40'
                                }`}>{desc}</div>
                              </div>
                              {selectedShapeType === type && (
                                <div className="w-2 h-2 rounded-full bg-[#00ff00] animate-pulse" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            }
            
            // Para botón de blur
            if (tool.id === 'blur') {
              return (
                <div key={tool.id} className="relative">
                  <button
                    onClick={() => {
                      if (activeTool === 'blur') {
                        // Si ya está activo, agregar nueva área de blur
                        addBlurArea();
                      } else {
                        setActiveTool('blur');
                        setActiveTextId(null);
                        setActiveShapeId(null);
                        setActiveEmojiId(null);
                        // Crear área de blur automáticamente
                        addBlurArea();
                      }
                    }}
                    className={`p-2 rounded-lg transition-colors ${
                      activeTool === tool.id 
                        ? 'bg-[#00ff00]/20 text-[#00ff00]' 
                        : 'hover:bg-[#0d0f0f] text-white'
                    }`}
                    title={tool.title}
                    aria-label={tool.label}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                </div>
              );
            }
            
            // Para botón de emoji
            if (tool.id === 'emoji') {
              return (
                <div key={tool.id} className="relative">
                  <button
                    onClick={() => {
                      if (activeTool === 'emoji') {
                        setShowEmojiPicker(!showEmojiPicker);
                      } else {
                        setActiveTool('emoji');
                        setActiveTextId(null);
                        setActiveShapeId(null);
                        setActiveBlurId(null);
                        setShowEmojiPicker(true);
                      }
                    }}
                    className={`p-2 rounded-lg transition-colors ${
                      activeTool === tool.id 
                        ? 'bg-[#00ff00]/20 text-[#00ff00]' 
                        : 'hover:bg-[#0d0f0f] text-white'
                    }`}
                    title={tool.title}
                    aria-label={tool.label}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                  
                  {/* Emoji Picker Panel - Aparece arriba del botón */}
                  {activeTool === 'emoji' && showEmojiPicker && (
                    <EmojiPicker
                      show={showEmojiPicker}
                      onClose={() => setShowEmojiPicker(false)}
                      onEmojiSelect={(emoji) => {
                        addEmoji(emoji);
                      }}
                      searchQuery={emojiSearchQuery}
                      onSearchChange={setEmojiSearchQuery}
                      activeCategory={activeEmojiCategory}
                      onCategoryChange={setActiveEmojiCategory}
                      position="top"
                      className="right-0"
                    />
                  )}
                </div>
              );
            }
            
            // Para otros botones, comportamiento normal
            return (
              <button
                key={tool.id}
                onClick={() => {
                  // Si se está desactivando la herramienta de texto, eliminar textos vacíos
                  if (activeTool === 'text' && tool.id === 'text') {
                    if (selectedImage) {
                      const currentState = imageStates[selectedImage.id];
                      const textsWithContent = (currentState?.texts || []).filter(t => {
                        const textContent = (t.text || '').trim();
                        return textContent && textContent !== '\u00A0';
                      });
                      
                      if (textsWithContent.length !== (currentState?.texts?.length || 0)) {
                        const newState = {
                          ...currentState,
                          texts: textsWithContent
                        };
                        
                        setImageStates(prev => ({
                          ...prev,
                          [selectedImage.id]: newState
                        }));
                        
                        setActiveTextId(null);
                        setShowTextEmojiPicker(false);
                        addToHistory(selectedImage.id, newState);
                      }
                    }
                  }
                  
                  setActiveTool(activeTool === tool.id ? null : tool.id);
                  if (tool.id !== activeTool) {
                    setShowEmojiPicker(false);
                    setActiveBlurId(null);
                    setActiveEmojiId(null);
                  }
                }}
                className={`p-2 rounded-lg transition-colors ${
                  activeTool === tool.id 
                    ? 'bg-[#00ff00]/20 text-[#00ff00]' 
                    : 'hover:bg-[#0d0f0f] text-white'
                }`}
                title={tool.title}
                aria-label={tool.label}
              >
                <Icon className="w-5 h-5" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownload}
            className="p-2 rounded-lg hover:bg-[#0d0f0f] transition-colors"
            title="Descargar"
            aria-label="Descargar"
          >
            <Download className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>

      {/* Image Display Area */}
      <div className="flex-1 flex flex-col items-center justify-center overflow-hidden relative bg-[#1a1a1a]" style={{ position: 'relative' }}>
        {isLoading ? (
          <div className="text-white/50 text-center p-8">
            <p>Cargando imagen...</p>
          </div>
        ) : (
          <div 
            ref={containerRef}
            id="canvas-root"
            className="relative max-w-full max-h-[calc(100vh-350px)] flex items-center justify-center"
            onMouseDown={(e) => {
              // Handler para deseleccionar cuando se hace click en el fondo del canvas
              const target = e.target as HTMLElement;
              
              // Solo procesar si el click es directamente en el contenedor o imagen (sin elementos hijos)
              if (target === e.currentTarget || target === imageRef.current) {
                // Usar elementFromPoint para verificar qué elemento está realmente en ese punto
                const elementAtPoint = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement;
                if (elementAtPoint) {
                  // Verificar si el elemento en ese punto es un elemento seleccionable
                  const isClickableElement = elementAtPoint.closest('[data-text-id]') || 
                                            elementAtPoint.closest('[data-shape-id]') || 
                                            elementAtPoint.closest('[data-blur-id]') || 
                                            elementAtPoint.closest('[data-emoji-id]') ||
                                            elementAtPoint.closest('button') ||
                                            elementAtPoint.closest('input') ||
                                            elementAtPoint.closest('[contenteditable]');
                  
                  // Solo deseleccionar si NO es un elemento seleccionable
                  // Al hacer clic fuera del elemento, desactivar también el tool/panel
                  if (!isClickableElement) {
                    handleDeselectAll(true);
                  }
                } else {
                  // Si no hay elemento en ese punto, deseleccionar y desactivar tool
                  handleDeselectAll(true);
                }
              }
            }}
          >
            {displayUrl && selectedImage ? (
              <>
                <img
                  ref={imageRef}
                  src={displayUrl}
                  alt="Preview"
                  className="max-w-full max-h-full object-contain"
                  style={{
                    // No aplicar rotación visual durante el recorte
                    transform: (activeTool === 'crop' || !currentState?.rotation) 
                      ? undefined 
                      : `rotate(${currentState.rotation}deg)`
                  }}
                  onLoad={() => {
                    // Cuando la imagen carga, dibujarla en el canvas para ediciones futuras
                    if (canvasRef.current && imageRef.current) {
                      const canvas = canvasRef.current;
                      const img = imageRef.current;
                      canvas.width = img.naturalWidth;
                      canvas.height = img.naturalHeight;
                      const ctx = canvas.getContext('2d');
                      if (ctx) {
                        ctx.drawImage(img, 0, 0);
                      }
                    }
                    // Inicializar área de recorte si está activo
                    if (activeTool === 'crop' && !currentState?.cropArea) {
                      setTimeout(() => initializeCropArea(), 100);
                    }
                  }}
                />
                <canvas
                  ref={canvasRef}
                  className="hidden"
                />
                
                {/* Overlay de recorte con 8 puntos */}
                {activeTool === 'crop' && currentState?.cropArea && imageRef.current && containerRef.current && (
                  <CropOverlay
                    key={`crop-${selectedImageId}-${currentState.cropArea.x}-${currentState.cropArea.y}-${currentState.cropArea.width}-${currentState.cropArea.height}`}
                    cropArea={currentState.cropArea}
                    imageRef={imageRef.current}
                    containerRef={containerRef.current}
                    onHandleMouseDown={handleCropMouseDown}
                    stickerMode={stickerMode}
                  />
                )}

                {/* Canvas de pintura */}
                {activeTool === 'paint' && imageRef.current && (
                  <canvas
                    ref={paintCanvasRef}
                    className="absolute cursor-crosshair touch-none"
                    style={{
                      pointerEvents: 'auto'
                    }}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                  />
                )}

                {/* Click handler para agregar texto cuando la herramienta está activa */}
                {activeTool === 'text' && imageRef.current && containerRef.current && (
                  <div
                    className="absolute inset-0 cursor-text z-0"
                    style={{ pointerEvents: 'auto' }}
                    onClick={(e) => {
                      // CICLO INFINITO: Click fuera en creating/editing → guardar snapshot y cambiar a object
                      const target = e.target as HTMLElement;
                      const clickedTextElement = target.closest('[data-text-id]');
                      
                      if (clickedTextElement) {
                        // Click dentro de un texto - verificar si está en creating/editing
                        const textId = clickedTextElement.getAttribute('data-text-id');
                        if (textId) {
                          const currentState = imageStates[selectedImage?.id || ''];
                          const textEl = currentState?.texts.find(t => t.id === textId);
                          if (textEl && activeTextId === textEl.id) {
                            // REGLA: Si el texto está vacío, eliminarlo automáticamente
                            if (isTextEmpty(clickedTextElement as HTMLElement)) {
                              deleteText(textId);
                              setActiveTextId(null);
                              setActiveTextEditor(null);
                              setShowTextEmojiPicker(false);
                            } else {
                              // Guardar snapshot y cambiar a object
                              saveTextSnapshot(textId);
                              setShowTextEmojiPicker(false);
                            }
                            return;
                          }
                        }
                        return;
                      }
                      
                      // Click fuera de cualquier texto en creating/editing → guardar snapshot y cambiar a object
                      if (activeTextEditor) {
                        const currentState = imageStates[selectedImage?.id || ''];
                        const textEl = currentState?.texts.find(t => t.id === activeTextEditor.id);
                        if (textEl && (textEl.mode === 'creating' || textEl.mode === 'editing')) {
                          // REGLA: Si el texto está vacío, eliminarlo automáticamente
                          const editorElement = document.querySelector(`[data-text-id="${activeTextEditor.id}"]`) as HTMLElement;
                          if (editorElement && isTextEmpty(editorElement)) {
                            deleteText(activeTextEditor.id);
                            setActiveTextId(null);
                            setActiveTextEditor(null);
                            setShowTextEmojiPicker(false);
                          } else {
                            saveTextSnapshot(activeTextEditor.id);
                            setShowTextEmojiPicker(false);
                          }
                          return;
                        }
                      }
                      
                      // MODELO PERSISTENTE: Si hay un editor activo, finalizarlo antes de crear uno nuevo
                      if (activeTextEditor && activeTextEditor.id) {
                        const activeElement = document.querySelector(`[data-text-id="${activeTextEditor.id}"]`) as HTMLElement;
                        if (activeElement) {
                          // Forzar blur para guardar/eliminar según contenido
                          activeElement.blur();
                          // Esperar un tick para que se procese el blur antes de crear nueva caja
                          setTimeout(() => {
                            createNewTextAtClick(e);
                          }, 10);
                          return;
                        }
                      }
                      
                      createNewTextAtClick(e);
                    }}
                  />
                )}

                {/* Click handler para dibujar formas cuando la herramienta está activa */}
                {/* Solo activar si no hay una forma seleccionada o si se hace click fuera de las formas */}
                {activeTool === 'shape' && imageRef.current && containerRef.current && (
                  <div
                    className="absolute inset-0 cursor-crosshair"
                    style={{ 
                      pointerEvents: selectedShapeId ? 'none' : 'auto',
                      zIndex: 1
                    }}
                    onMouseDown={(e) => {
                      // Ignorar clicks dentro de formas existentes
                      const target = e.target as HTMLElement;
                      if (target.closest('[data-shape-id]')) {
                        return;
                      }
                      // MODELO ÚNICO: Click fuera cuando hay forma seleccionada → deselecciona
                      if (activeShapeId) {
                        setActiveShapeId(null);
                        setShowShapeDropdown(false);
                        // ❌ ELIMINADO: setActiveTool(null) - no debe cambiar por eventos internos
                        return;
                      }
                      handleShapeMouseDown(e);
                    }}
                  />
                )}


                {/* MODELO PERSISTENTE: Capa de texto - SIEMPRE visible, independiente de la herramienta activa */}
                {imageRef.current && containerRef.current && currentState?.texts && currentState.texts.map((textElement) => {
                  const imgRect = imageRef.current!.getBoundingClientRect();
                  const containerRect = containerRef.current!.getBoundingClientRect();
                  const scaleX = imgRect.width / imageRef.current!.naturalWidth;
                  const scaleY = imgRect.height / imageRef.current!.naturalHeight;
                  
                  const x = (textElement.x * scaleX) + (imgRect.left - containerRect.left);
                  const y = (textElement.y * scaleY) + (imgRect.top - containerRect.top);
                  
                  const fontFamilyMap: Record<FontFamily, string> = {
                    'Sans Serif': 'Arial, sans-serif',
                    'Serif': 'Georgia, serif',
                    'Norican': "'Norican', cursive",
                    'Bryndan Write': "'Bryndan Write', cursive",
                    'Oswald': "'Oswald', sans-serif"
                  };
                  
                  const rotation = textElement.rotation || 0;
                  const scale = textElement.scale || 1;
                  
                  // ✅ MODELO WHATSAPP: Estados claros del texto
                  const isSelected = activeTextId === textElement.id && textMode === 'selected';
                  const isEditing = activeTextId === textElement.id && textMode === 'editing';
                  const isTransforming = isSelected && !isEditing; // Solo en modo selected, no editing
                  
                  // ✅ CASO ESPECIAL: Texto vacío siempre en modo editing
                  const isEmpty = !textElement.text || textElement.text.trim().length === 0;
                  const shouldBeEditing = isEmpty && activeTextId === textElement.id;
                  
                  // Calcular dimensiones del texto para los controles
                  const textMetrics = {
                    width: textElement.text.length * (textElement.fontSize * scaleX * scale) * 0.6, // Aproximación
                    height: textElement.fontSize * scaleY * scale * 1.2
                  };
                  
                  return (
                    <div
                      key={textElement.id}
                      className="absolute"
                      style={{
                        // ✅ WRAPPER DE TRANSFORMACIÓN: Este es el que se mueve/rota/escala
                        left: `${x}px`,
                        top: `${y}px`,
                        transform: `
                          ${textElement.align === 'center' ? 'translateX(-50%)' : textElement.align === 'right' ? 'translateX(-100%)' : 'none'}
                          rotate(${rotation}deg)
                          scale(${scale})
                        `,
                        transformOrigin: 'center center',
                        pointerEvents: 'auto',
                        // ✅ Cursor según el modo (en el wrapper, no en el contentEditable)
                        cursor: isTransforming ? 'move' : 'default',
                        userSelect: isTransforming ? 'none' : 'auto' // ✅ Prevenir selección de texto durante transformación
                      }}
                      // ✅ Handler de drag en el wrapper (no en el contentEditable)
                      onMouseDown={(e) => {
                        // Solo permitir drag en modo selected (isTransforming), no en editing
                        if (isTransforming && !isEditing) {
                          // Evitar que el click se propague al contentEditable
                          e.stopPropagation();
                          handleTextMouseDown(e, textElement.id);
                        }
                      }}
                    >
                      {/* ✅ Selector de emojis - renderizado FUERA del contentEditable usando Portal */}
                      {/* ✅ CRÍTICO: El picker NUNCA debe estar dentro del contentEditable */}
                      {/* REGLA: Emoji picker SOLO en creating/editing Y cuando el texto está activo */}
                      {(() => {
                        const shouldRender = (isEditing || shouldBeEditing) && activeTextId === textElement.id && showTextEmojiPicker && typeof document !== 'undefined' && document.body;
                        console.log('🎯 EMOJI PICKER RENDER CHECK:', {
                          isEditing,
                          activeTextId: activeTextId === textElement.id,
                          showTextEmojiPicker,
                          hasDocument: typeof document !== 'undefined',
                          hasBody: !!document.body,
                          shouldRender
                        });
                        
                        if (!shouldRender) return null;
                        
                        return createPortal(
                          <EmojiPicker
                            show={showTextEmojiPicker}
                            onClose={() => {
                              console.log('🔥 EMOJI PICKER onClose');
                              setShowTextEmojiPicker(false);
                            }}
                            onEmojiSelect={(emoji) => {
                              console.log('🔥 EMOJI PICKER onEmojiSelect:', emoji);
                              // ✅ VALIDACIÓN: Asegurar que solo recibimos el emoji del data-emoji
                              // Guardar selección ANTES de insertar (por si acaso)
                              saveTextSelection(textElement.id);
                              // ✅ Insertar SOLO el emoji usando Range API (como WhatsApp)
                              insertEmojiInContentEditable(textElement.id, emoji);
                              // ✅ Cerrar el picker después de insertar (UX como WhatsApp)
                              setShowTextEmojiPicker(false);
                            }}
                            searchQuery={emojiSearchQuery}
                            onSearchChange={setEmojiSearchQuery}
                            activeCategory={activeEmojiCategory}
                            onCategoryChange={setActiveEmojiCategory}
                            position="left"
                          />,
                          document.body // ✅ Renderizar en body, FUERA del contentEditable
                        );
                      })()}
                      
                      {/* Controles de transformación - aparecen cuando isTransforming es true */}
                      {isTransforming && (
                        <>
                          {/* Punto de rotación - arriba en el centro */}
                          <div
                            className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-[#00ff00] rounded-full cursor-grab active:cursor-grabbing border-2 border-black z-10"
                            style={{
                              transform: 'translate(-50%, -50%)'
                            }}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              setIsRotatingText(true);
                              // El punto de rotación está arriba, pero el eje de rotación es el centro del texto
                              // No necesitamos guardar el ángulo inicial, solo activar la rotación
                            }}
                          />
                          
                          {/* Handle de ESCALAR - ESQUINA DERECHA (no centrado) */}
                          <div
                            className="absolute -right-2 -bottom-2 w-4 h-4 bg-[#00ff00] rounded-full cursor-nwse-resize border-2 border-black z-10"
                            style={{
                              // Posición exacta en la esquina inferior derecha
                            }}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              
                              if (!selectedImage || !imageRef.current || !containerRef.current) return;
                              
                              setIsScalingText(true);
                              
                              // Guardar dimensiones iniciales del texto
                              const currentText = imageStates[selectedImage.id]?.texts.find(t => t.id === textElement.id);
                              if (currentText) {
                                // Necesitamos calcular width y height desde el texto renderizado
                                // Por ahora usamos una aproximación basada en fontSize y longitud del texto
                                const imgRect = imageRef.current.getBoundingClientRect();
                                const scaleX = imageRef.current.naturalWidth / imgRect.width;
                                
                                // Aproximación del ancho y alto del texto
                                const fontSize = currentText.fontSize;
                                const textLength = currentText.text.length || 1;
                                const approximateWidth = textLength * fontSize * 0.6; // Aproximación
                                const approximateHeight = fontSize * 1.2; // Aproximación (line-height)
                                
                                setTransformStart({ 
                                  x: e.clientX, 
                                  y: e.clientY, 
                                  angle: 0, 
                                  width: approximateWidth,
                                  height: approximateHeight,
                                  startX: currentText.x,
                                  startY: currentText.y
                                });
                              }
                            }}
                          >
                            {/* Icono de escalado - esquina */}
                            <Maximize2 className="w-2 h-2 text-black absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                          </div>
                        </>
                      )}
                      
                      {/* ✅ CONTENEDOR DEL CONTENIDO: Sin transform, solo layout */}
                      <div className="relative inline-block">
                        {/* Botón de emoji FUERA del cuadro, arriba del cuadro */}
                        {/* REGLA: Emoji picker SOLO en creating/editing */}
                        {/* CLAVE: Verificar que el texto esté activo Y en modo creating/editing */}
                        {(isEditing || shouldBeEditing) && activeTextId === textElement.id && (
                          <button
                            ref={textEmojiButtonRef}
                            onMouseDown={(e) => {
                              console.log('🔥 EMOJI BUTTON onMouseDown - PREVENTING BLUR');
                              // ✅ CLAVE: preventDefault() previene que el editor pierda foco (blur)
                              // Esto es CRÍTICO porque el botón está cerca del contentEditable
                              e.preventDefault(); // ✅ BLOQUEA el blur del contentEditable
                              e.stopPropagation(); // ✅ Previene que el click llegue al document
                              
                              // ✅ CLAVE: Guardar el caret ANTES de abrir el panel emoji (estilo WhatsApp)
                              const editorElement = document.querySelector(`[data-text-id="${textElement.id}"]`) as HTMLElement;
                              if (editorElement) {
                                const sel = window.getSelection();
                                if (sel && sel.rangeCount > 0) {
                                  const range = sel.getRangeAt(0);
                                  // Verificar que el range pertenece al editor
                                  if (editorElement.contains(range.startContainer)) {
                                    savedRangesRef.current.set(textElement.id, range.cloneRange());
                                  }
                                }
                              }
                              
                              // ✅ Abrir/cerrar el picker de emojis (en onMouseDown para evitar blur)
                              console.log('🔥 EMOJI BUTTON - Estado ANTES:', showTextEmojiPicker);
                              setShowTextEmojiPicker(prev => {
                                const newValue = !prev;
                                console.log('🔥 EMOJI BUTTON - Cambiando estado a:', newValue);
                                return newValue;
                              });
                            }}
                            onClick={(e) => {
                              console.log('🔥 EMOJI BUTTON onClick');
                              // ✅ Prevenir comportamiento por defecto y propagación
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1 p-1 hover:bg-white/10 rounded transition-colors z-[9999] pointer-events-auto"
                            data-emoji-button="true"
                            title="Insertar emoji"
                          >
                            <Smile className="w-5 h-5 text-white stroke-white fill-none" strokeWidth={2} />
                          </button>
                        )}
                        
                        <div
                          data-text-id={textElement.id}
                          className={`outline-none ${isSelected && !isEditing ? 'ring-2 ring-[#141b14]' : ''}`}
                          style={{
                            // ✅ NO usar all: 'unset' - resetea position y transform
                            // Solo resetear lo necesario, manteniendo position y transform
                            boxSizing: 'border-box',
                            display: 'inline-block',
                            position: 'relative', // ✅ CLAVE: position relativa para que el wrapper pueda transformarlo
                            fontFamily: fontFamilyMap[textElement.fontFamily],
                            fontSize: `${textElement.fontSize * scaleX}px`,
                            color: textElement.color,
                            textAlign: textElement.align,
                            backgroundColor: textElement.backgroundColor || '#ffffff',
                            padding: textElement.backgroundColor ? '4px 8px' : '4px 8px',
                            borderRadius: '4px',
                            minWidth: '50px',
                            minHeight: '20px',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                            border: textElement.backgroundColor && !isEditing ? 'none' : '1px dashed rgba(255,255,255,0.3)',
                            outline: 'none',
                            caretColor: textElement.color, /* Color del cursor igual al texto */
                            // REGLA ABSOLUTA: pointer-events SIEMPRE auto (nunca none)
                            pointerEvents: 'auto',
                            // Cursor según el modo
                            cursor: !isEditing && isSelected ? 'move' : 'text',
                            // ✅ NO resetear margin, padding, etc. que puedan afectar el layout
                            margin: 0,
                            lineHeight: 'normal'
                          }}
                          // ✅ MODELO WHATSAPP: 1 click → selected, doble click → editing
                          onMouseDown={(e) => {
                            // ✅ Si está en modo transforming (selected), NO hacer nada aquí
                            // El drag se maneja en el wrapper
                            if (isTransforming) {
                              return; // Dejar que el wrapper maneje el drag
                            }
                            
                            e.stopPropagation();
                            
                            // ✅ CASO ESPECIAL: Texto vacío siempre en modo editing
                            if (isEmpty) {
                              setActiveTextId(textElement.id);
                              setTextMode('editing');
                              setActiveTool('text'); // ✅ Activar panel de texto
                              setEditorMode('text');
                              setPanel('TEXT');
                              requestAnimationFrame(() => {
                                // ✅ Proteger focus() - verificar que el elemento existe
                                if (!e.currentTarget || !document.contains(e.currentTarget)) {
                                  return;
                                }
                                e.currentTarget.focus();
                                const range = document.createRange();
                                const sel = window.getSelection();
                                range.selectNodeContents(e.currentTarget);
                                range.collapse(true);
                                sel?.removeAllRanges();
                                sel?.addRange(range);
                                savedRangesRef.current.set(textElement.id, range.cloneRange());
                              });
                              return;
                            }
                            
                            // ✅ Si ya está en editing, no hacer nada
                            if (isEditing) {
                              return;
                            }
                            
                            // ✅ 1 click → selected (modo objeto: mover, rotar, estirar)
                            // ✅ SIEMPRE activar el panel de texto cuando se clickea un texto con contenido
                            setActiveTextId(textElement.id);
                            setTextMode('selected');
                            setActiveTool('text'); // ✅ Activar panel de texto
                            setEditorMode('text');
                            setPanel('TEXT');
                            setActiveShapeId(null); // Asegurar que no hay forma activa
                          }}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            
                            // ✅ Doble click → editing (modo edición: escribir, caret, emojis)
                            setActiveTextId(textElement.id);
                            setTextMode('editing');
                            setActiveTool('text'); // ✅ Activar panel de texto
                            setEditorMode('text');
                            setPanel('TEXT');
                            setActiveShapeId(null); // Asegurar que no hay forma activa
                            
                            requestAnimationFrame(() => {
                              // ✅ Proteger focus() - verificar que el elemento existe
                              if (!e.currentTarget || !document.contains(e.currentTarget)) {
                                return;
                              }
                              e.currentTarget.focus();
                              const range = document.createRange();
                              const sel = window.getSelection();
                              range.selectNodeContents(e.currentTarget);
                              range.collapse(false); // Al final del texto
                              sel?.removeAllRanges();
                              sel?.addRange(range);
                              savedRangesRef.current.set(textElement.id, range.cloneRange());
                            });
                          }}
                        // ✅ MODELO WHATSAPP: contentEditable SOLO activo en editing
                        contentEditable={(isEditing || shouldBeEditing) ? 'true' : 'false'}
                        spellCheck={false}
                        suppressContentEditableWarning
                        onKeyDown={(e) => {
                          // Si presiona ESC, eliminar si está vacío o salir del modo edición
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            e.stopPropagation();
                            
                            const editorElement = e.currentTarget as HTMLElement;
                            if (isTextEmpty(editorElement)) {
                              // Eliminar el texto del estado
                              deleteText(textElement.id);
                              setActiveTextId(null);
                              setActiveTextEditor(null);
                              setShowTextEmojiPicker(false);
                            } else {
                              // Si tiene contenido, guardar snapshot y cambiar a modo object
                              saveTextSnapshot(textElement.id);
                              setShowTextEmojiPicker(false);
                            }
                          }
                        }}
                        onKeyUp={() => {
                          // Guardar selección cuando el usuario escribe (solo en creating/editing)
                          if (isEditing) {
                            saveTextSelection(textElement.id);
                          }
                        }}
                        onMouseUp={() => {
                          // Guardar selección cuando el usuario hace clic (solo en creating/editing)
                          if (isEditing) {
                            saveTextSelection(textElement.id);
                          }
                        }}
                        onFocus={() => {
                          // Guardar selección cuando el editor recibe foco (solo en creating/editing)
                          if (isEditing) {
                            saveTextSelection(textElement.id);
                          }
                        }}
                        onInput={(e) => {
                          // Guardar selección cuando el usuario escribe (solo en creating/editing)
                          if (isEditing) {
                            saveTextSelection(textElement.id);
                          }
                          // MODELO PERSISTENTE: El texto vive en el DOM, NO se guarda en React mientras se escribe
                          // Solo se guarda cuando se hace blur
                          // NO actualizar el estado aquí para evitar re-renders que sobrescriben el DOM
                        }}
                        onBlur={(e) => {
                          // ✅ MODELO WHATSAPP: El blur NO cambia el modo, solo guarda el contenido
                          // El cambio de modo se hace explícitamente con click fuera
                          // NO procesar blur si el emoji picker está abierto
                          if (showTextEmojiPicker) {
                            const relatedTarget = e.relatedTarget as HTMLElement;
                            if (relatedTarget?.closest('[data-emoji-picker]')) {
                              return;
                            }
                          }
                          
                          // ✅ REGLA: Si el texto está vacío, eliminarlo automáticamente
                          const editorElement = e.currentTarget as HTMLElement;
                          if (isTextEmpty(editorElement)) {
                            // Eliminar el texto del estado
                            deleteText(textElement.id);
                            setActiveTextId(null);
                            setActiveTextEditor(null);
                            setTextMode('idle');
                            setShowTextEmojiPicker(false);
                            return;
                          }
                          
                          // Guardar el contenido del texto si tiene contenido
                          const textContent = editorElement.textContent || '';
                          
                          const currentState = imageStates[selectedImage?.id || ''];
                          const newTexts = (currentState?.texts || []).map(t =>
                            t.id === textElement.id
                              ? { ...t, text: textContent }
                              : t
                          );
                          
                          if (selectedImage) {
                            const newState = {
                              ...currentState,
                              texts: newTexts
                            };
                            setImageStates(prev => ({
                              ...prev,
                              [selectedImage.id]: newState
                            }));
                          }
                        }}
                      >
                        {/* MODELO PERSISTENTE: El contenido se renderiza del estado */}
                        {/* IMPORTANTE: Siempre mostrar el contenido del estado para que nunca se pierda */}
                        {/* Cuando está editando, el DOM es la fuente de verdad durante la edición */}
                        {/* Pero al renderizar, mostrar el contenido del estado como fallback */}
                        {(() => {
                          // Si NO está editando, mostrar del estado
                          if (!isEditing) {
                            return textElement.text;
                          }
                          // Si está editando, el DOM debería tener el contenido
                          // Pero si está vacío al activar, mostrar del estado para que no desaparezca
                          // Usar un useEffect o directamente restaurar en activateTextEditing
                          // Por ahora, mostrar del estado para evitar que desaparezca
                          return textElement.text || '';
                        })()}
                      </div>
                      </div>
                    </div>
                  );
                })}

                {/* Renderizar formas en el canvas */}
                {imageRef.current && containerRef.current && currentState?.shapes && currentState.shapes.map((shapeElement) => {
                  const imgRect = imageRef.current!.getBoundingClientRect();
                  const containerRect = containerRef.current!.getBoundingClientRect();
                  const scaleX = imgRect.width / imageRef.current!.naturalWidth;
                  const scaleY = imgRect.height / imageRef.current!.naturalHeight;
                  
                  const x = (shapeElement.x * scaleX) + (imgRect.left - containerRect.left);
                  const y = (shapeElement.y * scaleY) + (imgRect.top - containerRect.top);
                  const width = shapeElement.width * scaleX;
                  const height = shapeElement.height * scaleY;
                  const isSelected = selectedShapeId === shapeElement.id;
                  
                  const rotation = shapeElement.rotation || 0;
                  
                  return (
                    <div
                      key={shapeElement.id}
                      className="absolute"
                      style={{
                        left: `${x}px`,
                        top: `${y}px`,
                        width: `${width}px`,
                        height: `${height}px`,
                        transform: `rotate(${rotation}deg)`,
                        transformOrigin: 'center center',
                        pointerEvents: 'auto',
                        zIndex: 10
                      }}
                      data-shape-id={shapeElement.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        // Seleccionar la forma y activar el modo FORMAS sin abrir el dropdown
                        // MODELO ÚNICO: Click sobre forma → selecciona, editorMode = "shape", NO crea
                        setActiveShapeId(shapeElement.id);
                        setActiveTextId(null); // Asegurar que no hay texto activo
                        setEditorMode('shape');
                        setActiveTool('shape');
                        setShowShapeDropdown(false); // Asegurar que el dropdown esté cerrado
                      }}
                      onMouseDown={(e) => {
                        // Si no está en modo de transformación, permitir arrastrar
                        if (!isRotatingShape && !isScalingShape) {
                          e.stopPropagation();
                          handleShapeMouseDownForDrag(e, shapeElement.id);
                        }
                      }}
                    >
                      {/* Renderizar la forma según su tipo */}
                      {shapeElement.type === 'rectangle' && (
                        <div
                          className={`absolute inset-0 ${isSelected ? 'ring-2 ring-[#141b14] pointer-events-none' : ''}`}
                          style={{
                            backgroundColor: shapeElement.fillColor || 'transparent',
                            border: shapeElement.strokeColor ? `${Math.max(1, shapeElement.strokeWidth * scaleX)}px solid ${shapeElement.strokeColor}` : 'none',
                            minWidth: '1px',
                            minHeight: '1px'
                          }}
                        />
                      )}
                      {shapeElement.type === 'circle' && (
                        <div
                          className={`absolute inset-0 rounded-full ${isSelected ? 'ring-2 ring-[#141b14] pointer-events-none' : ''}`}
                          style={{
                            backgroundColor: shapeElement.fillColor || 'transparent',
                            border: shapeElement.strokeColor ? `${Math.max(1, shapeElement.strokeWidth * scaleX)}px solid ${shapeElement.strokeColor}` : 'none',
                            minWidth: '1px',
                            minHeight: '1px'
                          }}
                        />
                      )}
                      {shapeElement.type === 'line' && (
                        <svg
                          className="absolute inset-0"
                          style={{ overflow: 'visible' }}
                        >
                          <line
                            x1="0"
                            y1="0"
                            x2={width}
                            y2={height}
                            stroke={shapeElement.strokeColor || '#ffffff'}
                            strokeWidth={Math.max(1, shapeElement.strokeWidth * scaleX)}
                            className={isSelected ? 'ring-2 ring-[#141b14] pointer-events-none' : ''}
                            style={{ pointerEvents: 'none' }}
                          />
                        </svg>
                      )}
                      {shapeElement.type === 'arrow' && (
                        <svg
                          className="absolute inset-0"
                          style={{ overflow: 'visible' }}
                        >
                          <defs>
                            <marker
                              id={`arrowhead-${shapeElement.id}`}
                              markerWidth="10"
                              markerHeight="10"
                              refX="9"
                              refY="3"
                              orient="auto"
                            >
                              <polygon
                                points="0 0, 10 3, 0 6"
                                fill={shapeElement.strokeColor || 'transparent'}
                              />
                            </marker>
                          </defs>
                          <line
                            x1="0"
                            y1="0"
                            x2={width}
                            y2={height}
                            stroke={shapeElement.strokeColor || 'transparent'}
                            strokeWidth={shapeElement.strokeWidth * scaleX}
                            markerEnd={`url(#arrowhead-${shapeElement.id})`}
                            className={isSelected ? 'ring-2 ring-[#141b14] pointer-events-none' : ''}
                          />
                        </svg>
                      )}
                      
                      {/* Controles de transformación - aparecen cuando la forma está seleccionada */}
                      {isSelected && (
                        <>
                          {/* Punto de rotación - arriba en el centro */}
                          <div
                            className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-[#00ff00] rounded-full cursor-grab active:cursor-grabbing border-2 border-black z-20"
                            style={{
                              transform: 'translate(-50%, -50%)'
                            }}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              setIsRotatingShape(true);
                              if (!selectedImage || !imageRef.current || !containerRef.current) return;
                              
                              const img = imageRef.current;
                              const container = containerRef.current;
                              const imgRect = img.getBoundingClientRect();
                              const containerRect = container.getBoundingClientRect();
                              
                              // Guardar el punto inicial del mouse (donde se empezó a rotar)
                              // Este será el punto de referencia para calcular el cambio de ángulo
                              setShapeTransformStart({
                                width: shapeElement.width,
                                height: shapeElement.height,
                                rotation: shapeElement.rotation || 0,
                                centerX: e.clientX, // Posición inicial del mouse
                                centerY: e.clientY  // Posición inicial del mouse
                              });
                            }}
                          />
                          
                          {/* Handle de ESCALAR - ESQUINA DERECHA */}
                          <div
                            className="absolute -right-2 -bottom-2 w-4 h-4 bg-[#00ff00] rounded-full cursor-nwse-resize border-2 border-black z-20"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              setIsScalingShape(true);
                              if (!selectedImage || !imageRef.current || !containerRef.current) return;
                              
                              const img = imageRef.current;
                              const container = containerRef.current;
                              const imgRect = img.getBoundingClientRect();
                              const containerRect = container.getBoundingClientRect();
                              
                              const centerX = (shapeElement.x + shapeElement.width / 2) * (imgRect.width / img.naturalWidth) + (imgRect.left - containerRect.left);
                              const centerY = (shapeElement.y + shapeElement.height / 2) * (imgRect.height / img.naturalHeight) + (imgRect.top - containerRect.top);
                              
                              setShapeTransformStart({
                                width: shapeElement.width,
                                height: shapeElement.height,
                                rotation: shapeElement.rotation || 0,
                                centerX: e.clientX,
                                centerY: e.clientY
                              });
                            }}
                          />
                        </>
                      )}
                    </div>
                  );
                })}

                {/* Renderizar áreas de blur */}
                {imageRef.current && containerRef.current && currentState?.blurAreas && currentState.blurAreas.map((blurArea) => {
                  const imgRect = imageRef.current!.getBoundingClientRect();
                  const containerRect = containerRef.current!.getBoundingClientRect();
                  const scaleX = imgRect.width / imageRef.current!.naturalWidth;
                  const scaleY = imgRect.height / imageRef.current!.naturalHeight;
                  
                  const x = (blurArea.x * scaleX) + (imgRect.left - containerRect.left);
                  const y = (blurArea.y * scaleY) + (imgRect.top - containerRect.top);
                  const width = blurArea.width * scaleX;
                  const height = blurArea.height * scaleY;
                  const isSelected = activeBlurId === blurArea.id;
                  
                  return (
                    <div
                      key={blurArea.id}
                      data-blur-id={blurArea.id}
                      className="absolute"
                        style={{
                        left: `${x}px`,
                        top: `${y}px`,
                        width: `${width}px`,
                        height: `${height}px`,
                        pointerEvents: 'auto',
                        zIndex: 15
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveBlurId(blurArea.id);
                        setActiveTool('blur');
                        setActiveTextId(null);
                        setActiveShapeId(null);
                        setActiveEmojiId(null);
                      }}
                      onMouseDown={(e) => {
                        if (!isResizingBlur) {
                          e.stopPropagation();
                          handleBlurMouseDownForDrag(e, blurArea.id);
                        }
                      }}
                    >
                      {/* Overlay con blur o pixelado */}
                      {displayUrl && (
                        <div
                          className="absolute inset-0 overflow-hidden"
                          style={{
                            border: `2px dashed ${isSelected ? '#00ff00' : 'rgba(255, 255, 255, 0.3)'}`,
                            backgroundColor: 'rgba(0, 0, 0, 0.1)'
                          }}
                        >
                          {blurArea.blurType === 'strong' ? (
                            // Pixelado: usar canvas para renderizar el efecto
                            <BlurPixelatedPreview
                              imageUrl={displayUrl}
                              x={blurArea.x}
                              y={blurArea.y}
                              width={blurArea.width}
                              height={blurArea.height}
                              pixelateIntensity={blurArea.pixelateIntensity || 20}
                              imgRect={imgRect}
                              containerRect={containerRect}
                              scaleX={scaleX}
                              scaleY={scaleY}
                            />
                          ) : (
                            // Blur suave: usar CSS filter
                            <div
                              className="absolute inset-0"
                              style={{
                                backgroundImage: `url(${displayUrl})`,
                                backgroundSize: `${imgRect.width}px ${imgRect.height}px`,
                                backgroundPosition: `${-(blurArea.x * scaleX + (imgRect.left - containerRect.left))}px ${-(blurArea.y * scaleY + (imgRect.top - containerRect.top))}px`,
                                filter: 'blur(8px)'
                              }}
                            />
                          )}
                        </div>
                      )}
                      
                      {isSelected && (
                        <>
                          {/* 8 puntos de control para ajustar tamaño */}
                          {/* Esquina superior izquierda */}
                          <div
                            className="absolute -left-2 -top-2 w-4 h-4 bg-[#00ff00] rounded-full cursor-nwse-resize border-2 border-black z-20"
                            onMouseDown={(e) => handleBlurResizeStart(e, 'nw')}
                          />
                          {/* Punto medio superior */}
                          <div
                            className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-[#00ff00] rounded-full cursor-ns-resize border-2 border-black z-20"
                            onMouseDown={(e) => handleBlurResizeStart(e, 'n')}
                          />
                          {/* Esquina superior derecha */}
                          <div
                            className="absolute -right-2 -top-2 w-4 h-4 bg-[#00ff00] rounded-full cursor-nesw-resize border-2 border-black z-20"
                            onMouseDown={(e) => handleBlurResizeStart(e, 'ne')}
                          />
                          {/* Punto medio derecho */}
                          <div
                            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-4 h-4 bg-[#00ff00] rounded-full cursor-ew-resize border-2 border-black z-20"
                            onMouseDown={(e) => handleBlurResizeStart(e, 'e')}
                          />
                          {/* Esquina inferior derecha */}
                          <div
                            className="absolute -right-2 -bottom-2 w-4 h-4 bg-[#00ff00] rounded-full cursor-nwse-resize border-2 border-black z-20"
                            onMouseDown={(e) => handleBlurResizeStart(e, 'se')}
                          />
                          {/* Punto medio inferior */}
                          <div
                            className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-4 h-4 bg-[#00ff00] rounded-full cursor-ns-resize border-2 border-black z-20"
                            onMouseDown={(e) => handleBlurResizeStart(e, 's')}
                          />
                          {/* Esquina inferior izquierda */}
                          <div
                            className="absolute -left-2 -bottom-2 w-4 h-4 bg-[#00ff00] rounded-full cursor-nesw-resize border-2 border-black z-20"
                            onMouseDown={(e) => handleBlurResizeStart(e, 'sw')}
                          />
                          {/* Punto medio izquierdo */}
                          <div
                            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 bg-[#00ff00] rounded-full cursor-ew-resize border-2 border-black z-20"
                            onMouseDown={(e) => handleBlurResizeStart(e, 'w')}
                          />
                        </>
                      )}
                    </div>
                  );
                })}

                {/* Renderizar emojis */}
                {imageRef.current && containerRef.current && currentState?.emojis && currentState.emojis.map((emojiElement) => {
                  const imgRect = imageRef.current!.getBoundingClientRect();
                  const containerRect = containerRef.current!.getBoundingClientRect();
                  const scaleX = imgRect.width / imageRef.current!.naturalWidth;
                  const scaleY = imgRect.height / imageRef.current!.naturalHeight;
                  
                  const fontSize = emojiElement.fontSize * (emojiElement.scale || 1);
                  const x = (emojiElement.x * scaleX) + (imgRect.left - containerRect.left);
                  const y = (emojiElement.y * scaleY) + (imgRect.top - containerRect.top);
                  const isSelected = activeEmojiId === emojiElement.id;
                  const rotation = emojiElement.rotation || 0;
                  
                  return (
                    <div
                      key={emojiElement.id}
                      data-emoji-id={emojiElement.id}
                      className="absolute"
                      style={{
                        left: `${x}px`,
                        top: `${y}px`,
                        fontSize: `${fontSize * scaleX}px`,
                        transform: `rotate(${rotation}deg)`,
                        transformOrigin: 'center center',
                        pointerEvents: 'auto',
                        zIndex: 15,
                        lineHeight: 1
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveEmojiId(emojiElement.id);
                        setActiveTool('emoji');
                        setActiveTextId(null);
                        setActiveShapeId(null);
                        setActiveBlurId(null);
                      }}
                      onMouseDown={(e) => {
                        if (!isRotatingEmoji && !isScalingEmoji) {
                          e.stopPropagation();
                          handleEmojiMouseDownForDrag(e, emojiElement.id);
                        }
                      }}
                    >
                      <div className={`${isSelected ? 'ring-2 ring-[#141b14] rounded' : ''}`}>
                        {emojiElement.emoji}
                      </div>
                      
                      {isSelected && (
                        <>
                          <div
                            className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-[#00ff00] rounded-full cursor-grab active:cursor-grabbing border-2 border-black z-20"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              setIsRotatingEmoji(true);
                              if (!selectedImage || !imageRef.current || !containerRef.current) return;
                              
                              const img = imageRef.current;
                              const container = containerRef.current;
                              const imgRect = img.getBoundingClientRect();
                              const containerRect = container.getBoundingClientRect();
                              
                              const scaleX = imgRect.width / img.naturalWidth;
                              const scaleY = imgRect.height / img.naturalHeight;
                              
                              const fontSize = emojiElement.fontSize * (emojiElement.scale || 1);
                              // Centro del emoji en coordenadas de pantalla
                              const centerX = (emojiElement.x + fontSize / 2) * scaleX + (imgRect.left - containerRect.left);
                              const centerY = (emojiElement.y + fontSize / 2) * scaleY + (imgRect.top - containerRect.top);
                              
                              // Guardar posición inicial del mouse y centro del emoji
                              setEmojiTransformStart({
                                width: fontSize,
                                height: fontSize,
                                rotation: emojiElement.rotation || 0,
                                centerX: centerX,
                                centerY: centerY,
                                startX: e.clientX,
                                startY: e.clientY,
                                startDistance: 0,
                                initialScale: emojiElement.scale || 1
                              });
                            }}
                          />
                          <div
                            className="absolute -right-2 -bottom-2 w-4 h-4 bg-[#00ff00] rounded-full cursor-nwse-resize border-2 border-black z-20"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              setIsScalingEmoji(true);
                              if (!selectedImage || !imageRef.current || !containerRef.current) return;
                              
                              const img = imageRef.current;
                              const container = containerRef.current;
                              const imgRect = img.getBoundingClientRect();
                              const containerRect = container.getBoundingClientRect();
                              
                              const scaleX = imgRect.width / img.naturalWidth;
                              const scaleY = imgRect.height / img.naturalHeight;
                              
                              const fontSize = emojiElement.fontSize * (emojiElement.scale || 1);
                              // Centro del emoji en coordenadas de pantalla
                              const centerX = (emojiElement.x + fontSize / 2) * scaleX + (imgRect.left - containerRect.left);
                              const centerY = (emojiElement.y + fontSize / 2) * scaleY + (imgRect.top - containerRect.top);
                              
                              // Calcular distancia inicial del mouse al centro
                              const startDistance = Math.sqrt(
                                Math.pow(e.clientX - centerX, 2) + Math.pow(e.clientY - centerY, 2)
                              );
                              
                              setEmojiTransformStart({
                                width: fontSize,
                                height: fontSize,
                                rotation: emojiElement.rotation || 0,
                                centerX: centerX,
                                centerY: centerY,
                                startX: e.clientX,
                                startY: e.clientY,
                                startDistance: startDistance,
                                initialScale: emojiElement.scale || 1
                              });
                            }}
                          />
                        </>
                      )}
                    </div>
                  );
                })}

                {/* Forma temporal mientras se dibuja */}
                {tempShape && imageRef.current && containerRef.current && (
                  (() => {
                    const imgRect = imageRef.current!.getBoundingClientRect();
                    const containerRect = containerRef.current!.getBoundingClientRect();
                    const scaleX = imgRect.width / imageRef.current!.naturalWidth;
                    const scaleY = imgRect.height / imageRef.current!.naturalHeight;
                    
                    const x = (tempShape.x * scaleX) + (imgRect.left - containerRect.left);
                    const y = (tempShape.y * scaleY) + (imgRect.top - containerRect.top);
                    const width = tempShape.width * scaleX;
                    const height = tempShape.height * scaleY;
                    
                    return (
                      <div
                        className="absolute pointer-events-none"
                        style={{
                          left: `${width < 0 ? x + width : x}px`,
                          top: `${height < 0 ? y + height : y}px`,
                          width: `${Math.abs(width)}px`,
                          height: `${Math.abs(height)}px`
                        }}
                      >
                        {selectedShapeType === 'rectangle' && (
                          <div
                            className="absolute inset-0"
                            style={{
                              backgroundColor: shapeFillColor || 'transparent',
                              border: shapeStrokeColor ? `${shapeStrokeWidth * scaleX}px solid ${shapeStrokeColor}` : 'none'
                            }}
                          />
                        )}
                        {selectedShapeType === 'circle' && (
                          <div
                            className="absolute inset-0 rounded-full"
                            style={{
                              backgroundColor: shapeFillColor || 'transparent',
                              border: shapeStrokeColor ? `${shapeStrokeWidth * scaleX}px solid ${shapeStrokeColor}` : 'none'
                            }}
                          />
                        )}
                        {selectedShapeType === 'line' && (
                          <svg
                            className="absolute inset-0"
                            style={{ overflow: 'visible' }}
                          >
                            <line
                              x1="0"
                              y1="0"
                              x2={width}
                              y2={height}
                              stroke={shapeStrokeColor || 'transparent'}
                              strokeWidth={shapeStrokeWidth * scaleX}
                            />
                          </svg>
                        )}
                        {selectedShapeType === 'arrow' && (
                          <svg
                            className="absolute inset-0"
                            style={{ overflow: 'visible' }}
                          >
                            <defs>
                              <marker
                                id="arrowhead-temp"
                                markerWidth="10"
                                markerHeight="10"
                                refX="9"
                                refY="3"
                                orient="auto"
                              >
                                <polygon
                                  points="0 0, 10 3, 0 6"
                                  fill={shapeStrokeColor || 'transparent'}
                                />
                              </marker>
                            </defs>
                            <line
                              x1="0"
                              y1="0"
                              x2={width}
                              y2={height}
                              stroke={shapeStrokeColor || 'transparent'}
                              strokeWidth={shapeStrokeWidth * scaleX}
                              markerEnd="url(#arrowhead-temp)"
                            />
                          </svg>
                        )}
                      </div>
                    );
                  })()
                )}
              </>
            ) : (
              <div className="text-white/50 text-center p-8">
                <p>No hay imagen seleccionada</p>
              </div>
            )}
          </div>
        )}

        {/* Gallery of Images - Horizontal Scroll */}
        <div className="w-full px-4 py-3 border-t border-[#1a1a1a] bg-[#1a1a1a] shrink-0">
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pl-8">
            {images.map((img) => {
              const thumbnailUrl = img.editedPreview || img.preview;
              return (
                <div
                  key={img.id}
                  className={`relative shrink-0 cursor-pointer transition-all group ${
                    selectedImageId === img.id 
                      ? 'ring-4 ring-[#141b14] rounded-lg ring-offset-2 ring-offset-[#090909]' 
                      : 'opacity-70 hover:opacity-100'
                  }`}
                  onClick={() => setSelectedImageId(img.id)}
                >
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#0d0f0f] border border-[#1a1a1a] relative">
                    {thumbnailUrl ? (
                      <img 
                        src={thumbnailUrl} 
                        alt="Thumbnail" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/30 text-xs">
                        Loading...
                      </div>
                    )}
                    {images.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveImage(img.id);
                        }}
                        className="absolute top-1 right-1 w-5 h-5 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-black/70 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-20 h-20 rounded-lg border-2 border-dashed border-[#1a1a1a] flex items-center justify-center hover:border-[#00ff00] transition-colors shrink-0 bg-[#0d0f0f]"
            >
              <Plus className="w-6 h-6 text-white/50" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleAddImage}
              className="hidden"
            />
          </div>
          
          {/* Trash icon to delete selected emoji - Only visible when an emoji is selected */}
          {activeEmojiId && (
            <div className="flex items-center justify-center pt-2">
              <button
                onClick={() => {
                  if (activeEmojiId) {
                    deleteEmoji(activeEmojiId);
                  }
                }}
                className="p-2 rounded-lg hover:bg-red-500/10 hover:border-red-500/30 border border-transparent transition-all duration-200"
                title="Eliminar emoji"
              >
                <svg 
                  viewBox="0 0 24 25" 
                  height="20" 
                  width="20" 
                  preserveAspectRatio="xMidYMid meet" 
                  className="text-white/70 hover:text-red-400 transition-colors"
                >
                  <title>delete</title>
                  <path 
                    d="M7 21.5C6.45 21.5 5.97917 21.3042 5.5875 20.9125C5.19583 20.5208 5 20.05 5 19.5V6.5C4.71667 6.5 4.47917 6.40417 4.2875 6.2125C4.09583 6.02083 4 5.78333 4 5.5C4 5.21667 4.09583 4.97917 4.2875 4.7875C4.47917 4.59583 4.71667 4.5 5 4.5H9C9 4.21667 9.09583 3.97917 9.2875 3.7875C9.47917 3.59583 9.71667 3.5 10 3.5H14C14.2833 3.5 14.5208 3.59583 14.7125 3.7875C14.9042 3.97917 15 4.21667 15 4.5H19C19.2833 4.5 19.5208 4.59583 19.7125 4.7875C19.9042 4.97917 20 5.21667 20 5.5C20 5.78333 19.9042 6.02083 19.7125 6.2125C19.5208 6.40417 19.2833 6.5 19 6.5V19.5C19 20.05 18.8042 20.5208 18.4125 20.9125C18.0208 21.3042 17.55 21.5 17 21.5H7ZM17 6.5H7V19.5H17V6.5ZM10 17.5C10.2833 17.5 10.5208 17.4042 10.7125 17.2125C10.9042 17.0208 11 16.7833 11 16.5V9.5C11 9.21667 10.9042 8.97917 10.7125 8.7875C10.5208 8.59583 10.2833 8.5 10 8.5C9.71667 8.5 9.47917 8.59583 9.2875 8.7875C9.09583 8.97917 9 9.21667 9 9.5V16.5C9 16.7833 9.09583 17.0208 9.2875 17.2125C9.47917 17.4042 9.71667 17.5 10 17.5ZM14 17.5C14.2833 17.5 14.5208 17.4042 14.7125 17.2125C14.9042 17.0208 15 16.7833 15 16.5V9.5C15 9.21667 14.9042 8.97917 14.7125 8.7875C14.5208 8.59583 14.2833 8.5 14 8.5C13.7167 8.5 13.4792 8.59583 13.2875 8.7875C13.0958 8.97917 13 9.21667 13 9.5V16.5C13 16.7833 13.0958 17.0208 13.2875 17.2125C13.4792 17.4042 13.7167 17.5 14 17.5Z" 
                    fill="currentColor"
                  />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls Bar - Solo visible cuando crop está activo */}
      {activeTool === 'crop' && (
        <div className="bg-[#1a1a1a] border-t border-[#1a1a1a] px-4 py-3 shrink-0" data-control-panel="true">
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={handleRotateLeft}
              className="p-2 rounded-lg hover:bg-[#0d0f0f] transition-colors text-white"
              title="Rotar izquierda"
            >
              <RotateLeft className="w-5 h-5" />
            </button>
            <button
              onClick={handleRotateRight}
              className="p-2 rounded-lg hover:bg-[#0d0f0f] transition-colors text-white"
              title="Rotar derecha"
            >
              <RotateCw className="w-5 h-5" />
            </button>
            <button
              onClick={handleReset}
              className="px-4 py-2 rounded-lg hover:bg-[#0d0f0f] transition-colors text-white text-sm font-medium"
              title="Restablecer"
            >
              Restablecer
            </button>
          </div>
        </div>
      )}

      {/* Paint Controls Bar - Solo visible cuando paint está activo */}
      {activeTool === 'paint' && selectedImage && (
        <div className="bg-[#1a1a1a] border-t border-[#1a1a1a] px-4 py-3 shrink-0 relative" data-control-panel="true">
          <div className="flex items-center gap-4 justify-between">
            {/* Colores rápidos - Izquierda */}
            <div className="flex items-center gap-2 relative">
              {['#ffffff', '#000000', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'].map((color) => (
                <button
                  key={color}
                  onClick={() => setBrushColor(color)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${
                    brushColor === color 
                      ? 'border-[#00ff00] scale-110' 
                      : 'border-[#1a1a1a] hover:border-[#00ff00]/50'
                  }`}
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
              
              {/* Triángulo para paleta completa */}
              <button
                onClick={() => setShowColorPicker(!showColorPicker)}
                className="w-8 h-8 flex items-center justify-center text-white/70 hover:text-[#00ff00] transition-colors"
                title="Paleta completa"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M5 10l5 5 5-5H5z"/>
                </svg>
              </button>
              
              {/* Paleta completa - aparece cuando se clickea el triángulo */}
              {showColorPicker && (
                <>
                  {/* Overlay para cerrar al hacer clic fuera */}
                  <div 
                    className="fixed inset-0 z-40"
                    onClick={() => setShowColorPicker(false)}
                  />
                  <div className="absolute bottom-full left-0 mb-2 bg-[#0d0f0f] border border-[#1a1a1a] rounded-lg p-4 shadow-xl z-50 min-w-[320px]">
                    <div className="flex flex-col gap-3">
                      {/* Selector de color nativo - grande */}
                      <div className="relative">
                        <input
                          type="color"
                          value={brushColor}
                          onChange={(e) => setBrushColor(e.target.value)}
                          className="w-full h-32 cursor-pointer rounded"
                          style={{
                            WebkitAppearance: 'none',
                            MozAppearance: 'none',
                            appearance: 'none',
                            border: 'none',
                            background: 'transparent'
                          }}
                        />
                      </div>
                      
                      {/* Muestra el color seleccionado y código hex */}
                      <div className="flex items-center gap-3 bg-[#1a1a1a] px-3 py-2 rounded-lg">
                        <div 
                          className="w-8 h-8 rounded border border-[#1a1a1a] shrink-0"
                          style={{ backgroundColor: brushColor }}
                        />
                        <input
                          type="text"
                          value={brushColor.toUpperCase()}
                          onChange={(e) => {
                            if (/^#[0-9A-Fa-f]{0,6}$/.test(e.target.value)) {
                              setBrushColor(e.target.value);
                            }
                          }}
                          className="bg-transparent text-white text-sm font-mono outline-none flex-1 min-w-0"
                          placeholder="#000000"
                        />
                      </div>
                      
                      {/* Colores predefinidos */}
                      <div className="grid grid-cols-8 gap-2">
                        {[
                          '#ffffff', '#f0f0f0', '#808080', '#000000',
                          '#ff0000', '#ff8000', '#ffff00', '#80ff00',
                          '#00ff00', '#00ff80', '#00ffff', '#0080ff',
                          '#0000ff', '#8000ff', '#ff00ff', '#ff0080'
                        ].map((color) => (
                          <button
                            key={color}
                            onClick={() => {
                              setBrushColor(color);
                              setShowColorPicker(false);
                            }}
                            className={`w-6 h-6 rounded border transition-all ${
                              brushColor === color 
                                ? 'border-[#00ff00] scale-110' 
                                : 'border-[#1a1a1a] hover:border-[#00ff00]/50'
                            }`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Control de tamaño de pincel - Derecha */}
            <div className="flex items-center gap-3">
              <span className="text-white/70 text-sm">Tamaño:</span>
              <input
                type="range"
                min="1"
                max="50"
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-24 h-2 bg-[#1a1a1a] rounded-lg appearance-none cursor-pointer accent-[#00ff00]"
              />
              <span className="text-white text-sm w-8 text-right">{brushSize}</span>
            </div>
          </div>
        </div>
      )}

      {/* Text Controls Bar - Solo visible cuando text está activo */}
      {activeTool === 'text' && selectedImage && (
        <div className="bg-[#1a1a1a] border-t border-[#1a1a1a] px-4 py-3 shrink-0" data-control-panel="true">
          <div className="flex items-center gap-4 justify-between">
            {/* Colores rápidos - Izquierda */}
            <div className="flex items-center gap-2">
              {['#ffffff', '#000000', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'].map((color) => (
                <button
                  key={color}
                  onClick={() => {
                    setTextColor(color);
                    if (activeTextId) {
                      updateText(activeTextId, { color });
                    }
                  }}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${
                    textColor === color 
                      ? 'border-[#00ff00] scale-110' 
                      : 'border-[#1a1a1a] hover:border-[#00ff00]/50'
                  }`}
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
              
              {/* Triángulo para paleta completa */}
              <button
                onClick={() => setShowColorPicker(!showColorPicker)}
                className="w-8 h-8 flex items-center justify-center text-white/70 hover:text-[#00ff00] transition-colors"
                title="Paleta completa"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M5 10l5 5 5-5H5z"/>
                </svg>
              </button>
              
              {/* Paleta completa - aparece cuando se clickea el triángulo */}
              {showColorPicker && (
                <>
                  <div 
                    className="fixed inset-0 z-40"
                    onClick={() => setShowColorPicker(false)}
                  />
                  <div className="absolute bottom-full left-0 mb-2 bg-[#0d0f0f] border border-[#1a1a1a] rounded-lg p-4 shadow-xl z-50 min-w-[320px]">
                    <div className="flex flex-col gap-3">
                      <input
                        type="color"
                        value={textColor}
                        onChange={(e) => {
                          setTextColor(e.target.value);
                          if (activeTextId) {
                            updateText(activeTextId, { color: e.target.value });
                          }
                        }}
                        className="w-full h-32 cursor-pointer rounded"
                      />
                      <div className="flex items-center gap-3 bg-[#1a1a1a] px-3 py-2 rounded-lg">
                        <div 
                          className="w-8 h-8 rounded border border-[#1a1a1a] shrink-0"
                          style={{ backgroundColor: textColor }}
                        />
                        <input
                          type="text"
                          value={textColor.toUpperCase()}
                          onChange={(e) => {
                            if (/^#[0-9A-Fa-f]{0,6}$/.test(e.target.value)) {
                              setTextColor(e.target.value);
                              if (activeTextId) {
                                updateText(activeTextId, { color: e.target.value });
                              }
                            }
                          }}
                          className="bg-transparent text-white text-sm font-mono outline-none flex-1 min-w-0"
                          placeholder="#000000"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Selector de fuente y controles - Centro */}
            <div className="flex items-center gap-2">
              {/* Selector de fuente */}
              <div className="relative">
                <button
                  onClick={() => setShowFontPicker(!showFontPicker)}
                  className="flex items-center gap-2 px-3 py-1.5 bg-[#0d0f0f] border border-[#1a1a1a] rounded-lg hover:border-[#00ff00]/50 transition-colors text-white text-sm"
                >
                  <span>A {textFontFamily}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                
                {showFontPicker && (
                  <>
                    <div 
                      className="fixed inset-0 z-40"
                      onClick={() => setShowFontPicker(false)}
                    />
                    <div className="absolute bottom-full left-0 mb-2 bg-[#0d0f0f] border border-[#1a1a1a] rounded-lg shadow-xl z-50 min-w-[200px]">
                      {(['Sans Serif', 'Serif', 'Norican', 'Bryndan Write', 'Oswald'] as FontFamily[]).map((font) => (
                        <button
                          key={font}
                          onClick={() => {
                            setTextFontFamily(font);
                            if (activeTextId) {
                              updateText(activeTextId, { fontFamily: font });
                            }
                            setShowFontPicker(false);
                          }}
                          className={`w-full px-4 py-2 text-left text-sm hover:bg-[#1a1a1a] transition-colors flex items-center justify-between ${
                            textFontFamily === font ? 'text-[#00ff00]' : 'text-white'
                          }`}
                        >
                          <span>{font}</span>
                          {textFontFamily === font && <span className="text-[#00ff00]">✓</span>}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Botones de alineación */}
              <div className="flex items-center gap-1 bg-[#0d0f0f] border border-[#1a1a1a] rounded-lg p-1">
                <button
                  onClick={() => {
                    setTextAlign('left');
                    if (activeTextId) {
                      updateText(activeTextId, { align: 'left' });
                    }
                  }}
                  className={`p-1.5 rounded transition-colors ${
                    textAlign === 'left' ? 'bg-[#00ff00]/20 text-[#00ff00]' : 'text-white/70 hover:text-white'
                  }`}
                  title="Izquierda"
                >
                  <AlignLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setTextAlign('center');
                    if (activeTextId) {
                      updateText(activeTextId, { align: 'center' });
                    }
                  }}
                  className={`p-1.5 rounded transition-colors ${
                    textAlign === 'center' ? 'bg-[#00ff00]/20 text-[#00ff00]' : 'text-white/70 hover:text-white'
                  }`}
                  title="Centro"
                >
                  <AlignCenter className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setTextAlign('right');
                    if (activeTextId) {
                      updateText(activeTextId, { align: 'right' });
                    }
                  }}
                  className={`p-1.5 rounded transition-colors ${
                    textAlign === 'right' ? 'bg-[#00ff00]/20 text-[#00ff00]' : 'text-white/70 hover:text-white'
                  }`}
                  title="Derecha"
                >
                  <AlignRight className="w-4 h-4" />
                </button>
              </div>

              {/* Botón Fondo */}
              <button
                onClick={() => {
                  if (activeTextId) {
                    const currentText = currentState?.texts.find(t => t.id === activeTextId);
                    const newBg = currentText?.backgroundColor ? undefined : '#000000';
                    setTextBackgroundColor(newBg);
                    updateText(activeTextId, { backgroundColor: newBg });
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  currentState?.texts.find(t => t.id === activeTextId)?.backgroundColor
                    ? 'bg-[#00ff00]/20 text-[#00ff00] border border-[#00ff00]'
                    : 'bg-[#0d0f0f] border border-[#1a1a1a] text-white/70 hover:border-[#00ff00]/50'
                }`}
                title="Fondo"
              >
                Fondo
              </button>

              {/* Botón Eliminar */}
              {activeTextId && (
                <button
                  onClick={() => deleteText(activeTextId)}
                  className="p-2 rounded-lg bg-[#0d0f0f] border border-[#1a1a1a] hover:border-red-500/50 text-white/70 hover:text-red-500 transition-colors"
                  title="Eliminar"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Shape Controls Bar - Solo visible cuando shape está activo */}
      {activeTool === 'shape' && selectedImage && (
        <div 
          ref={shapeControlsRef}
          className="bg-[#1a1a1a] border-t border-[#1a1a1a] px-6 py-4 shrink-0 relative shape-controls transition-all duration-400 ease-out"
          data-control-panel="true"
          style={{ opacity: 0, transform: 'translateY(20px)' }}
        >
          <div className="flex flex-col gap-4">
            {/* Header con título */}
            <div className="flex items-center justify-between pb-2 border-b border-[#1a1a1a]">
              <div className="flex items-center gap-2">
                <div className="w-1 h-5 bg-[#00ff00] rounded-full" />
                <h3 className="text-sm font-semibold text-white/90">Propiedades de Forma</h3>
              </div>
              {selectedShapeId && (
                <button
                  onClick={() => deleteShape(selectedShapeId)}
                  className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 hover:border-red-500/50 text-red-400 hover:text-red-300 transition-all duration-200 hover:scale-105"
                  title="Eliminar forma"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Controles organizados en filas */}
            <div className="flex flex-wrap items-center gap-6">
              {/* Controles de color de relleno */}
              <div className="flex flex-col gap-2 relative">
                <label className="text-xs font-medium text-white/60 uppercase tracking-wider">Relleno</label>
                <div className="flex items-center gap-2">
                  {/* Color invisible (🚫) */}
                  <button
                    onClick={() => {
                      setShapeFillColor(undefined);
                      if (selectedShapeId) {
                        updateShape(selectedShapeId, { fillColor: undefined });
                      }
                    }}
                    className={`w-10 h-10 rounded-lg border-2 transition-all duration-200 flex items-center justify-center group relative ${
                      shapeFillColor === undefined
                        ? 'border-[#00ff00] bg-[#00ff00]/10 scale-105 shadow-lg shadow-[#00ff00]/20'
                        : 'border-[#1a1a1a] hover:border-[#00ff00]/50 bg-[#0d0f0f] hover:bg-[#0f1111]'
                    }`}
                    title="Sin relleno"
                  >
                    <span className="text-xl group-hover:scale-110 transition-transform">🚫</span>
                    {shapeFillColor === undefined && (
                      <div className="absolute inset-0 bg-[#00ff00]/20 rounded-lg animate-pulse" />
                    )}
                  </button>
                  
                  {/* Colores rápidos */}
                  <div className="flex items-center gap-1.5 bg-[#0d0f0f] p-1.5 rounded-lg border border-[#1a1a1a]">
                    {['#ffffff', '#000000', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'].map((color, idx) => (
                      <button
                        key={color}
                        onClick={() => {
                          setShapeFillColor(color);
                          if (selectedShapeId) {
                            updateShape(selectedShapeId, { fillColor: color });
                          }
                        }}
                        className={`w-9 h-9 rounded-lg border-2 transition-all duration-200 relative group ${
                          shapeFillColor === color 
                            ? 'border-[#00ff00] scale-110 shadow-lg shadow-[#00ff00]/30 z-10' 
                            : 'border-[#1a1a1a] hover:border-[#00ff00]/50 hover:scale-105'
                        }`}
                        style={{ backgroundColor: color }}
                        title={color}
                      >
                        {shapeFillColor === color && (
                          <div className="absolute inset-0 bg-white/20 rounded-lg animate-pulse" />
                        )}
                      </button>
                    ))}
                  </div>
                  
                  {/* Botón para paleta completa de relleno */}
                  <button
                    onClick={() => setShowShapeFillColorPicker(!showShapeFillColorPicker)}
                    className="w-10 h-10 flex items-center justify-center text-white/70 hover:text-[#00ff00] transition-all duration-200 rounded-lg border border-[#1a1a1a] hover:border-[#00ff00]/50 bg-[#0d0f0f] hover:bg-[#0f1111] hover:scale-105"
                    title="Paleta completa de relleno"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M5 10l5 5 5-5H5z"/>
                    </svg>
                  </button>
                </div>
              </div>
              
              {/* Paleta completa de relleno */}
              {showShapeFillColorPicker && (
                <>
                  <div 
                    className="fixed inset-0 z-40"
                    onClick={() => setShowShapeFillColorPicker(false)}
                  />
                  <div 
                    ref={shapeColorPickerRef}
                    className="absolute bottom-full left-0 mb-3 bg-[#0d0f0f] border border-[#1a1a1a] rounded-xl p-5 shadow-2xl z-50 min-w-[340px] backdrop-blur-sm transition-all duration-300 ease-out"
                    style={{ opacity: 0, transform: 'translateY(10px) scale(0.95)' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex flex-col gap-3">
                      <div className="relative">
                        <input
                          type="color"
                          value={shapeFillColor || '#ffffff'}
                          onChange={(e) => {
                            setShapeFillColor(e.target.value);
                            if (selectedShapeId) {
                              updateShape(selectedShapeId, { fillColor: e.target.value });
                            }
                          }}
                          className="w-full h-32 cursor-pointer rounded"
                          style={{
                            WebkitAppearance: 'none',
                            MozAppearance: 'none',
                            appearance: 'none',
                            border: 'none',
                            background: 'transparent'
                          }}
                        />
                      </div>
                      
                      <div className="flex items-center gap-3 bg-[#1a1a1a] px-4 py-3 rounded-lg border border-[#1a1a1a]">
                        <div 
                          className="w-10 h-10 rounded-lg border-2 border-[#1a1a1a] shrink-0 shadow-inner"
                          style={{ backgroundColor: shapeFillColor || 'transparent' }}
                        />
                        <div className="flex-1">
                          <div className="text-xs text-white/50 mb-1">Código HEX</div>
                          <input
                            type="text"
                            value={(shapeFillColor || '').toUpperCase()}
                            onChange={(e) => {
                              if (/^#[0-9A-Fa-f]{0,6}$/.test(e.target.value)) {
                                setShapeFillColor(e.target.value || undefined);
                                if (selectedShapeId) {
                                  updateShape(selectedShapeId, { fillColor: e.target.value || undefined });
                                }
                              }
                            }}
                            className="bg-transparent text-white text-sm font-mono outline-none w-full"
                            placeholder="#FFFFFF"
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-8 gap-2 p-2 bg-[#1a1a1a] rounded-lg border border-[#1a1a1a]">
                        {[
                          '#ffffff', '#f0f0f0', '#808080', '#000000',
                          '#ff0000', '#ff8000', '#ffff00', '#80ff00',
                          '#00ff00', '#00ff80', '#00ffff', '#0080ff',
                          '#0000ff', '#8000ff', '#ff00ff', '#ff0080'
                        ].map((color) => (
                          <button
                            key={color}
                            onClick={() => {
                              setShapeFillColor(color);
                              if (selectedShapeId) {
                                updateShape(selectedShapeId, { fillColor: color });
                              }
                              setShowShapeFillColorPicker(false);
                            }}
                            className={`w-7 h-7 rounded-lg border-2 transition-all duration-200 relative ${
                              shapeFillColor === color 
                                ? 'border-[#00ff00] scale-110 shadow-lg shadow-[#00ff00]/30' 
                                : 'border-[#1a1a1a] hover:border-[#00ff00]/50 hover:scale-105'
                            }`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
              
              {/* Controles de borde */}
              <div className="flex flex-col gap-2 relative">
                <label className="text-xs font-medium text-white/60 uppercase tracking-wider">Borde</label>
                <div className="flex items-center gap-2">
                  {/* Color invisible (🚫) */}
                  <button
                    onClick={() => {
                      setShapeStrokeColor(undefined);
                      if (selectedShapeId) {
                        updateShape(selectedShapeId, { strokeColor: undefined });
                      }
                    }}
                    className={`w-10 h-10 rounded-lg border-2 transition-all duration-200 flex items-center justify-center group relative ${
                      shapeStrokeColor === undefined
                        ? 'border-[#00ff00] bg-[#00ff00]/10 scale-105 shadow-lg shadow-[#00ff00]/20'
                        : 'border-[#1a1a1a] hover:border-[#00ff00]/50 bg-[#0d0f0f] hover:bg-[#0f1111]'
                    }`}
                    title="Sin borde"
                  >
                    <span className="text-xl group-hover:scale-110 transition-transform">🚫</span>
                    {shapeStrokeColor === undefined && (
                      <div className="absolute inset-0 bg-[#00ff00]/20 rounded-lg animate-pulse" />
                    )}
                  </button>
                  
                  {/* Colores rápidos de borde */}
                  <div className="flex items-center gap-1.5 bg-[#0d0f0f] p-1.5 rounded-lg border border-[#1a1a1a]">
                    {['#ffffff', '#000000', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'].map((color) => (
                      <button
                        key={color}
                        onClick={() => {
                          setShapeStrokeColor(color);
                          if (selectedShapeId) {
                            updateShape(selectedShapeId, { strokeColor: color });
                          }
                        }}
                        className={`w-9 h-9 rounded-lg border-2 transition-all duration-200 relative group ${
                          shapeStrokeColor === color 
                            ? 'border-[#00ff00] scale-110 shadow-lg shadow-[#00ff00]/30 z-10' 
                            : 'border-[#1a1a1a] hover:border-[#00ff00]/50 hover:scale-105'
                        }`}
                        style={{ backgroundColor: color }}
                        title={color}
                      >
                        {shapeStrokeColor === color && (
                          <div className="absolute inset-0 bg-white/20 rounded-lg animate-pulse" />
                        )}
                      </button>
                    ))}
                  </div>
                  
                  {/* Botón para paleta completa de borde */}
                  <button
                    onClick={() => setShowShapeStrokeColorPicker(!showShapeStrokeColorPicker)}
                    className="w-10 h-10 flex items-center justify-center text-white/70 hover:text-[#00ff00] transition-all duration-200 rounded-lg border border-[#1a1a1a] hover:border-[#00ff00]/50 bg-[#0d0f0f] hover:bg-[#0f1111] hover:scale-105"
                    title="Paleta completa de borde"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M5 10l5 5 5-5H5z"/>
                    </svg>
                  </button>
                </div>
              </div>
              
              {/* Paleta completa de borde */}
              {showShapeStrokeColorPicker && (
                <>
                  <div 
                    className="fixed inset-0 z-40"
                    onClick={() => setShowShapeStrokeColorPicker(false)}
                  />
                  <div 
                    ref={shapeStrokePickerRef}
                    className="absolute bottom-full left-0 mb-3 bg-[#0d0f0f] border border-[#1a1a1a] rounded-xl p-5 shadow-2xl z-50 min-w-[340px] backdrop-blur-sm transition-all duration-300 ease-out"
                    style={{ opacity: 0, transform: 'translateY(10px) scale(0.95)' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex flex-col gap-3">
                      <div className="relative">
                        <input
                          type="color"
                          value={shapeStrokeColor || '#ffffff'}
                          onChange={(e) => {
                            setShapeStrokeColor(e.target.value);
                            if (selectedShapeId) {
                              updateShape(selectedShapeId, { strokeColor: e.target.value });
                            }
                          }}
                          className="w-full h-32 cursor-pointer rounded"
                          style={{
                            WebkitAppearance: 'none',
                            MozAppearance: 'none',
                            appearance: 'none',
                            border: 'none',
                            background: 'transparent'
                          }}
                        />
                      </div>
                      
                      <div className="flex items-center gap-3 bg-[#1a1a1a] px-4 py-3 rounded-lg border border-[#1a1a1a]">
                        <div 
                          className="w-10 h-10 rounded-lg border-2 border-[#1a1a1a] shrink-0 shadow-inner"
                          style={{ backgroundColor: shapeStrokeColor || 'transparent' }}
                        />
                        <div className="flex-1">
                          <div className="text-xs text-white/50 mb-1">Código HEX</div>
                          <input
                            type="text"
                            value={(shapeStrokeColor || '').toUpperCase()}
                            onChange={(e) => {
                              if (/^#[0-9A-Fa-f]{0,6}$/.test(e.target.value)) {
                                setShapeStrokeColor(e.target.value || undefined);
                                if (selectedShapeId) {
                                  updateShape(selectedShapeId, { strokeColor: e.target.value || undefined });
                                }
                              }
                            }}
                            className="bg-transparent text-white text-sm font-mono outline-none w-full"
                            placeholder="#FFFFFF"
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-8 gap-2 p-2 bg-[#1a1a1a] rounded-lg border border-[#1a1a1a]">
                        {[
                          '#ffffff', '#f0f0f0', '#808080', '#000000',
                          '#ff0000', '#ff8000', '#ffff00', '#80ff00',
                          '#00ff00', '#00ff80', '#00ffff', '#0080ff',
                          '#0000ff', '#8000ff', '#ff00ff', '#ff0080'
                        ].map((color) => (
                          <button
                            key={color}
                            onClick={() => {
                              setShapeStrokeColor(color);
                              if (selectedShapeId) {
                                updateShape(selectedShapeId, { strokeColor: color });
                              }
                              setShowShapeStrokeColorPicker(false);
                            }}
                            className={`w-7 h-7 rounded-lg border-2 transition-all duration-200 relative ${
                              shapeStrokeColor === color 
                                ? 'border-[#00ff00] scale-110 shadow-lg shadow-[#00ff00]/30' 
                                : 'border-[#1a1a1a] hover:border-[#00ff00]/50 hover:scale-105'
                            }`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
              
              {/* Control de grosor de borde */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-medium text-white/60 uppercase tracking-wider">Grosor</label>
                <div className="flex items-center gap-3 bg-[#0d0f0f] px-4 py-2 rounded-lg border border-[#1a1a1a]">
                  <input
                    type="range"
                    min="1"
                    max="20"
                    value={shapeStrokeWidth}
                    onChange={(e) => {
                      const newWidth = Number(e.target.value);
                      setShapeStrokeWidth(newWidth);
                      if (selectedShapeId) {
                        updateShape(selectedShapeId, { strokeWidth: newWidth });
                      }
                    }}
                    className="flex-1 h-2 bg-[#1a1a1a] rounded-lg appearance-none cursor-pointer accent-[#00ff00] slider-custom"
                    style={{
                      background: `linear-gradient(to right, #00ff00 0%, #00ff00 ${(shapeStrokeWidth / 20) * 100}%, #1a1a1a ${(shapeStrokeWidth / 20) * 100}%, #1a1a1a 100%)`
                    }}
                  />
                  <div className="flex items-center gap-1 min-w-[50px] justify-end">
                    <span className="text-white text-sm font-semibold w-6 text-right">{shapeStrokeWidth}</span>
                    <span className="text-white/40 text-xs">px</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filtros Bar - Solo visible cuando filter está activo */}
      {activeTool === 'filter' && selectedImage && (
        <div className="bg-[#1a1a1a] border-t border-[#1a1a1a] px-4 py-3 shrink-0" data-control-panel="true">
          <div className="flex items-center gap-4 overflow-x-auto no-scrollbar">
            {[
              { id: 'none' as FilterType, label: 'Ninguno' },
              { id: 'pop' as FilterType, label: 'Pop' },
              { id: 'bw' as FilterType, label: 'B/N' },
              { id: 'cold' as FilterType, label: 'Frío' },
              { id: 'chrome' as FilterType, label: 'Cromo' },
              { id: 'cinema' as FilterType, label: 'Cine' }
            ].map((filterOption) => {
              const isSelected = currentState?.filter === filterOption.id;
              const previewUrl = selectedImage.editedPreview || selectedImage.preview;
              
              return (
                <button
                  key={filterOption.id}
                  onClick={() => handleFilterChange(filterOption.id)}
                  className={`relative shrink-0 flex flex-col items-center gap-2 p-2 rounded-lg transition-all ${
                    isSelected 
                      ? 'bg-[#00ff00]/20 border-2 border-[#00ff00]' 
                      : 'hover:bg-[#0d0f0f] border-2 border-transparent'
                  }`}
                  title={filterOption.label}
                >
                  <div className="w-20 h-20 rounded overflow-hidden bg-[#0d0f0f] border border-[#1a1a1a] relative">
                    {previewUrl && (
                      <img 
                        src={previewUrl} 
                        alt={filterOption.label}
                        className="w-full h-full object-cover"
                        style={{
                          filter: filterOption.id === 'none' ? 'none' : 
                                  filterOption.id === 'pop' ? 'saturate(1.3) contrast(1.2) brightness(1.1)' :
                                  filterOption.id === 'bw' ? 'grayscale(100%)' :
                                  filterOption.id === 'cold' ? 'sepia(20%) hue-rotate(180deg) saturate(1.2)' :
                                  filterOption.id === 'chrome' ? 'contrast(1.5) saturate(1.8) brightness(1.1)' :
                                  filterOption.id === 'cinema' ? 'sepia(40%) contrast(1.2) brightness(0.9) saturate(1.1)' :
                                  'none'
                        }}
                      />
                    )}
                    {isSelected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-[#00ff00]/10">
                        <div className="w-6 h-6 rounded-full bg-[#00ff00] flex items-center justify-center">
                          <svg className="w-4 h-4 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      </div>
                    )}
                  </div>
                  <span className={`text-xs font-medium ${
                    isSelected ? 'text-[#00ff00]' : 'text-white/70'
                  }`}>
                    {filterOption.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Blur Controls Bar - Solo visible cuando blur está activo */}
      {activeTool === 'blur' && selectedImage && (
        <div className="bg-[#1a1a1a] border-t border-[#1a1a1a] px-6 py-4 shrink-0" data-control-panel="true">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#1a1a1a]">
              <div className="flex items-center gap-2">
                <div className="w-1 h-5 bg-[#00ff00] rounded-full" />
                <h3 className="text-sm font-semibold text-white/90">Desenfocar</h3>
              </div>
              {activeBlurId && (
                <button
                  onClick={() => deleteBlurArea(activeBlurId)}
                  className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 hover:border-red-500/50 text-red-400 hover:text-red-300 transition-all duration-200 hover:scale-105"
                  title="Eliminar desenfoque"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
            
            <div className="flex items-center gap-4">
              <label className="text-xs font-medium text-white/60 uppercase tracking-wider">Tipo de Desenfoque</label>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setSelectedBlurType('light');
                    if (activeBlurId) {
                      updateBlurArea(activeBlurId, { blurType: 'light' });
                    }
                  }}
                  className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                    selectedBlurType === 'light'
                      ? 'bg-[#00ff00]/20 text-[#00ff00] border border-[#00ff00]/30'
                      : 'bg-[#0d0f0f] border border-[#1a1a1a] text-white/70 hover:border-[#00ff00]/50'
                  }`}
                >
                  Suave
                </button>
                <button
                  onClick={() => {
                    setSelectedBlurType('strong');
                    if (activeBlurId) {
                      updateBlurArea(activeBlurId, { blurType: 'strong', pixelateIntensity: pixelateIntensity });
                    }
                  }}
                  className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                    selectedBlurType === 'strong'
                      ? 'bg-[#00ff00]/20 text-[#00ff00] border border-[#00ff00]/30'
                      : 'bg-[#0d0f0f] border border-[#1a1a1a] text-white/70 hover:border-[#00ff00]/50'
                  }`}
                >
                  Fuerte (Pixelado)
                </button>
              </div>
            </div>
            
            {/* Slider de intensidad - Solo visible cuando el tipo es 'strong' */}
            {selectedBlurType === 'strong' && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-white/60 uppercase tracking-wider">Intensidad</label>
                    <button
                      onClick={() => setShowIntensitySlider(!showIntensitySlider)}
                      className="p-1 rounded hover:bg-[#0d0f0f] transition-colors"
                      title={showIntensitySlider ? 'Ocultar intensidad' : 'Mostrar intensidad'}
                    >
                      <ChevronDown 
                        className={`w-4 h-4 text-white/60 transition-transform duration-200 ${
                          showIntensitySlider ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                  <span className="text-white text-sm font-semibold">{pixelateIntensity}</span>
                </div>
                {showIntensitySlider && (
                  <div className="flex flex-col gap-2 animate-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center gap-3 bg-[#0d0f0f] px-4 py-2 rounded-lg border border-[#1a1a1a]">
                      <input
                        type="range"
                        min="1"
                        max="50"
                        value={pixelateIntensity}
                        onChange={(e) => {
                          const newIntensity = Number(e.target.value);
                          setPixelateIntensity(newIntensity);
                          if (activeBlurId) {
                            updateBlurArea(activeBlurId, { pixelateIntensity: newIntensity });
                          }
                        }}
                        className="flex-1 h-2 bg-[#1a1a1a] rounded-lg appearance-none cursor-pointer accent-[#00ff00] slider-custom"
                        style={{
                          background: `linear-gradient(to right, #00ff00 0%, #00ff00 ${(pixelateIntensity / 50) * 100}%, #1a1a1a ${(pixelateIntensity / 50) * 100}%, #1a1a1a 100%)`
                        }}
                      />
                      <div className="flex items-center gap-1 min-w-[50px] justify-end">
                        <span className="text-white/40 text-xs">factor</span>
                      </div>
                    </div>
                    <p className="text-xs text-white/50">
                      Mayor valor = bloques más grandes (más pixelado)
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}


      {/* Bottom Input Bar */}
      <div className="bg-[#1a1a1a] border-t border-[#1a1a1a] px-4 py-3 shrink-0 relative">
        <div className="flex items-center gap-3">
          <div className="flex-1 flex items-center gap-2 bg-black border border-[#1a1a1a] rounded-full px-4 py-2">
            {selectedImage?.preview && (
              <div className="w-8 h-8 rounded overflow-hidden shrink-0">
                <img 
                  src={selectedImage.preview} 
                  alt="Thumbnail" 
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <input
              type="text"
              placeholder="Escribe un mensaje"
              value={selectedImage?.text || ''}
              onChange={(e) => selectedImage && handleUpdateText(selectedImage.id, e.target.value)}
              className="flex-1 bg-transparent text-white text-sm outline-none placeholder-white/50"
            />
            <div className="relative">
              <button 
                onClick={() => setShowInputEmojiPicker(!showInputEmojiPicker)}
                className="p-1 hover:bg-[#0d0f0f] rounded-full transition-colors"
              >
                <Smile className="w-5 h-5 text-white/70" />
              </button>
              
              {/* Selector de emojis para el input - aparece abajo del icono */}
              <EmojiPicker
                show={showInputEmojiPicker}
                onClose={() => setShowInputEmojiPicker(false)}
                onEmojiSelect={(emoji) => {
                  if (selectedImage) {
                    const currentText = selectedImage.text || '';
                    handleUpdateText(selectedImage.id, currentText + emoji);
                  }
                  // Panel stays open - only closes on outside click or ESC
                }}
                searchQuery={emojiSearchQuery}
                onSearchChange={setEmojiSearchQuery}
                activeCategory={activeEmojiCategory}
                onCategoryChange={setActiveEmojiCategory}
                position="bottom"
                className="right-0"
              />
            </div>
          </div>
          <button
            onClick={handleSave}
            className="bg-[#00ff00] text-black p-2 rounded-full hover:bg-[#00cc00] transition-colors shrink-0 relative"
            title="Enviar"
          >
            <svg viewBox="0 0 24 24" height="24" width="24" fill="none">
              <path d="M1.101 21.757L23.8 12.028 1.101 2.3l.011 7.912 13.623 1.816-13.623 1.817-.011 7.912z" fill="currentColor" />
            </svg>
            {images.length > 1 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#00ff00] text-black rounded-full flex items-center justify-center text-xs font-bold border-2 border-black">
                {images.length}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

