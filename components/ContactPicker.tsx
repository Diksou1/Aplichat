// Component for selecting and sending contacts
import React, { useState } from 'react';
import { X, User as UserIcon, Phone, Mail, Send } from 'lucide-react';

interface ContactPickerProps {
  onClose: () => void;
  onSend: (contact: { name: string; phone: string; email?: string }) => void;
}

export const ContactPicker: React.FC<ContactPickerProps> = ({ onClose, onSend }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  const handleSend = () => {
    if (name.trim() && phone.trim()) {
      onSend({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined
      });
      onClose();
    }
  };

  const canSend = name.trim() && phone.trim();

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-[#233138] border border-[#1a1a1a] rounded-xl shadow-2xl w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-white">Enviar contacto</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#0d0f0f] transition-colors"
          >
            <X className="w-5 h-5 text-white/70" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-white/90 mb-2">
              Nombre
            </label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nombre del contacto"
                className="w-full bg-[#111b21] border border-[#1a1a1a] rounded-lg pl-10 pr-4 py-3 text-white placeholder-white/50 outline-none focus:border-[#00a884] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-white/90 mb-2">
              Teléfono
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+51 987 654 321"
                className="w-full bg-[#111b21] border border-[#1a1a1a] rounded-lg pl-10 pr-4 py-3 text-white placeholder-white/50 outline-none focus:border-[#00a884] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-white/90 mb-2">
              Email (opcional)
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@ejemplo.com"
                className="w-full bg-[#111b21] border border-[#1a1a1a] rounded-lg pl-10 pr-4 py-3 text-white placeholder-white/50 outline-none focus:border-[#00a884] transition-colors"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#1a1a1a]">
            <button
              onClick={handleSend}
              disabled={!canSend}
              className="w-full bg-[#00a884] text-white px-6 py-3 rounded-lg font-semibold hover:bg-[#06cf9c] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Send className="w-5 h-5" />
              Enviar contacto
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

