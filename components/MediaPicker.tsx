// Component for selecting and sending photos/videos
import React, { useRef } from 'react';
import { X, Image as ImageIcon, Video } from 'lucide-react';

interface MediaPickerProps {
  onClose: () => void;
  onSelect: (files: File[]) => void;
  allowMultiple?: boolean;
  accept?: string;
}

export const MediaPicker: React.FC<MediaPickerProps> = ({
  onClose,
  onSelect,
  allowMultiple = true,
  accept = 'image/*,video/*'
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      onSelect(files);
      onClose();
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={allowMultiple}
        onChange={handleFileSelect}
        className="hidden"
      />
      <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/50 backdrop-blur-sm">
        <div className="bg-[#233138] border border-[#1a1a1a] rounded-xl shadow-2xl w-full max-w-md mx-4 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white">
              {accept.includes('video') ? 'Fotos y videos' : 'Seleccionar archivo'}
            </h2>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-[#0d0f0f] transition-colors"
            >
              <X className="w-5 h-5 text-white/70" />
            </button>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center gap-4 p-4 bg-[#0d0f0f] border border-[#1a1a1a] rounded-lg hover:bg-[#313d45] transition-colors"
            >
              <div className="w-12 h-12 bg-[#00a884]/20 rounded-lg flex items-center justify-center">
                <ImageIcon className="w-6 h-6 text-[#00a884]" />
              </div>
              <div className="text-left flex-1">
                <div className="font-semibold text-white">Galería</div>
                <div className="text-sm text-white/70">Seleccionar desde galería</div>
              </div>
            </button>

            {accept.includes('video') && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center gap-4 p-4 bg-[#0d0f0f] border border-[#1a1a1a] rounded-lg hover:bg-[#313d45] transition-colors"
              >
                <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                  <Video className="w-6 h-6 text-purple-400" />
                </div>
                <div className="text-left flex-1">
                  <div className="font-semibold text-white">Videos</div>
                  <div className="text-sm text-white/70">Seleccionar videos</div>
                </div>
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

