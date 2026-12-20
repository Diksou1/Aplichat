// Component for selecting and sending documents
import React, { useRef } from 'react';
import { X, FileText, Upload } from 'lucide-react';

interface DocumentPickerProps {
  onClose: () => void;
  onSelect: (file: File) => void;
}

export const DocumentPicker: React.FC<DocumentPickerProps> = ({ onClose, onSelect }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelect(file);
      onClose();
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
        onChange={handleFileSelect}
        className="hidden"
      />
      <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 backdrop-blur-sm">
        <div className="bg-[#233138] border border-[#1a1a1a] rounded-xl shadow-2xl w-full max-w-md mx-4 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white">Enviar documento</h2>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-[#0d0f0f] transition-colors"
            >
              <X className="w-5 h-5 text-white/70" />
            </button>
          </div>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex flex-col items-center gap-4 p-8 bg-[#0d0f0f] border-2 border-dashed border-[#1a1a1a] rounded-lg hover:border-[#00a884] transition-colors"
          >
            <div className="w-16 h-16 bg-[#00a884]/20 rounded-full flex items-center justify-center">
              <Upload className="w-8 h-8 text-[#00a884]" />
            </div>
            <div className="text-center">
              <div className="font-semibold text-white mb-1">Seleccionar archivo</div>
              <div className="text-sm text-white/70">PDF, Word, Excel, PowerPoint, etc.</div>
            </div>
          </button>
        </div>
      </div>
    </>
  );
};

