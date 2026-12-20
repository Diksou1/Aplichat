// Component for recording and sending audio
import React, { useRef, useState, useEffect } from 'react';
import { X, Mic, Square, Play, Pause } from 'lucide-react';

interface AudioRecorderProps {
  onClose: () => void;
  onSend: (file: File) => void;
}

export const AudioRecorder: React.FC<AudioRecorderProps> = ({ onClose, onSend }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      alert('No se pudo acceder al micrófono. Por favor, permite el acceso.');
      console.error('Error accessing microphone:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handleSend = () => {
    if (audioBlob) {
      const file = new File([audioBlob], `audio-${Date.now()}.mp3`, { type: 'audio/mp3' });
      onSend(file);
      onClose();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-[#233138] border border-[#1a1a1a] rounded-xl shadow-2xl w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-white">Grabar audio</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#0d0f0f] transition-colors"
          >
            <X className="w-5 h-5 text-white/70" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Recording status */}
          <div className="text-center">
            {isRecording ? (
              <div className="space-y-2">
                <div className="w-20 h-20 mx-auto rounded-full bg-red-500/20 flex items-center justify-center animate-pulse">
                  <Mic className="w-10 h-10 text-red-500" />
                </div>
                <div className="text-2xl font-mono text-white">{formatTime(recordingTime)}</div>
                <div className="text-sm text-white/70">Grabando...</div>
              </div>
            ) : audioUrl ? (
              <div className="space-y-4">
                <audio src={audioUrl} controls className="w-full" />
                <div className="text-sm text-white/70">Vista previa del audio</div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-sm text-white/70">Presiona el botón para comenzar</div>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-4">
            {!isRecording && !audioBlob && (
              <button
                onClick={startRecording}
                className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-colors"
              >
                <Mic className="w-8 h-8 text-white" />
              </button>
            )}

            {isRecording && (
              <button
                onClick={stopRecording}
                className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-colors"
              >
                <Square className="w-8 h-8 text-white" />
              </button>
            )}

            {audioBlob && (
              <>
                <button
                  onClick={() => {
                    setAudioBlob(null);
                    setAudioUrl(null);
                    setRecordingTime(0);
                  }}
                  className="px-6 py-3 bg-[#0d0f0f] text-white rounded-lg hover:bg-[#313d45] transition-colors"
                >
                  Regrabar
                </button>
                <button
                  onClick={handleSend}
                  className="px-6 py-3 bg-[#00a884] text-white rounded-lg hover:bg-[#06cf9c] transition-colors font-semibold"
                >
                  Enviar
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

