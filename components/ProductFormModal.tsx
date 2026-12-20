import React, { useState, useEffect } from 'react';
import { X, Loader2, Upload } from 'lucide-react';
import { API_BASE_URL } from '../constants/api';
import { attributeLabels } from '../utils/productAttributes';

interface Product {
  id: string;
  name: string;
  description: string;
  stock: number;
  price: number;
  category: string;
  warranty: string;
  images: any[];
  brand?: string;
  age?: string;
  gender?: string;
  colors?: any[];
}

interface ProductFormModalProps {
  open: boolean;
  product?: Product | null;
  token: string;
  activeSlotId?: string;
  theme?: 'light' | 'dark';
  onClose: () => void;
  onSaved: () => void;
}

interface FormData {
  name: string;
  description: string;
  price: string;
  stock: string;
  category: string;
  warranty: string;
  imageUrl: string;
  brand: string;
  gender: string;
  age: string;
  colors: string;
}

const emptyForm: FormData = {
  name: '',
  description: '',
  price: '',
  stock: '0',
  category: '',
  warranty: '',
  imageUrl: '',
  brand: '',
  gender: '',
  age: '',
  colors: '',
};

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  open,
  product,
  token,
  activeSlotId,
  theme = 'dark',
  onClose,
  onSaved,
}) => {
  const [form, setForm] = useState<FormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDark = theme === 'dark';
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    'x-slot-id': activeSlotId || 'slot-1',
  };

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (product) {
      const img = product.images?.[0]?.preview || product.images?.[0]?.url || '';
      setForm({
        name: product.name,
        description: product.description || '',
        price: String(product.price ?? ''),
        stock: String(product.stock ?? 0),
        category: product.category || '',
        warranty: product.warranty || '',
        imageUrl: img,
        brand: product.brand || '',
        gender: product.gender || '',
        age: product.age || '',
        colors: attributeLabels(product.colors).join(', '),
      });
    } else {
      setForm(emptyForm);
    }
  }, [product, open]);

  if (!open) return null;

  const buildImages = () => {
    if (!form.imageUrl.trim()) return [];
    return [{ url: form.imageUrl.trim(), preview: form.imageUrl.trim() }];
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'x-slot-id': activeSlotId || 'slot-1' },
        body: fd,
      });
      const data = await res.json();
      if (data.url) {
        setForm(f => ({ ...f, imageUrl: data.url }));
      } else {
        setError(data.error || 'Error al subir imagen');
      }
    } catch {
      setError('Error de red al subir imagen');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('El nombre es obligatorio');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const body = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: parseFloat(form.price) || 0,
        stock: parseInt(form.stock) || 0,
        category: form.category.trim(),
        warranty: form.warranty.trim(),
        images: buildImages(),
        brand: form.brand.trim(),
        gender: form.gender.trim(),
        age: form.age.trim(),
        colors: form.colors
          .split(',')
          .map(s => s.trim())
          .filter(Boolean)
          .map(nombre => ({ nombre })),
      };
      const url = product
        ? `${API_BASE_URL}/catalog/${product.id}`
        : `${API_BASE_URL}/catalog`;
      const res = await fetch(url, {
        method: product ? 'PUT' : 'POST',
        headers,
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        onSaved();
        onClose();
      } else {
        setError(data.error || 'Error al guardar');
      }
    } catch {
      setError('Error de red al guardar');
    } finally {
      setSaving(false);
    }
  };

  const inputCls = `w-full px-3 py-2.5 rounded-lg text-sm border outline-none transition-all focus:ring-2 focus:ring-red-500/30 focus:border-red-500 ${
    isDark
      ? 'bg-white/5 border-white/10 text-white placeholder:text-white/30'
      : 'bg-white border-gray-200 text-gray-900 shadow-sm'
  }`;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl ${
        isDark ? 'bg-[#1a1a1a] border border-white/10' : 'bg-white border border-gray-200'
      }`}>
        <div className={`flex items-center justify-between p-5 border-b ${isDark ? 'border-white/10 bg-red-600' : 'border-gray-100 bg-red-600'}`}>
          <h3 className="text-lg font-bold text-white">
            {product ? 'Editar producto' : 'Nuevo producto'}
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/20">
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <label className="block">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">Nombre *</span>
            <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="Ej: Maki California" />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">Descripción</span>
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className={`${inputCls} resize-none h-20`} placeholder="Descripción breve del producto" />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">Precio (S/) *</span>
              <input type="number" min="0" step="0.01" required value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className={inputCls} />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">Stock</span>
              <input type="number" min="0" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} className={inputCls} />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">Categoría</span>
            <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className={inputCls} placeholder="Ej: Sushi, Makis, Bebidas" />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">Marca</span>
              <input value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} className={inputCls} placeholder="Ej: Nike" />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">Género</span>
              <input value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} className={inputCls} placeholder="Hombre, Mujer…" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">Edad</span>
              <input value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} className={inputCls} placeholder="Adulto, Niño…" />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">Color</span>
              <input value={form.colors} onChange={e => setForm({ ...form, colors: e.target.value })} className={inputCls} placeholder="Negro, Blanco…" />
            </label>
          </div>
          <p className="text-[11px] text-gray-400 -mt-2">Colores separados por coma. Se muestran en el menú público.</p>

          <label className="block">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">Garantía</span>
            <input value={form.warranty} onChange={e => setForm({ ...form, warranty: e.target.value })} className={inputCls} placeholder="Opcional" />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block">Imagen</span>
            <input value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} className={inputCls} placeholder="URL de imagen" />
            <label className="mt-2 flex items-center justify-center gap-2 py-2.5 rounded-lg border border-gray-200 cursor-pointer text-sm font-medium text-gray-600 hover:border-red-400 hover:text-red-600 transition-all">
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              {uploading ? 'Subiendo...' : 'Subir imagen'}
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
            </label>
          </label>

          {form.imageUrl && (
            <img src={form.imageUrl} alt="Vista previa" className="w-full h-32 object-cover rounded-lg" />
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-full font-medium border border-gray-200 text-gray-700 hover:bg-gray-50">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-full font-semibold bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 transition-all flex items-center justify-center gap-2">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductFormModal;
