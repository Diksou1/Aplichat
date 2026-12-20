// Component to create polls and manage poll history
import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Send, Calendar, CheckCircle, History, Power, PowerOff, Clock, GripVertical, Smile } from 'lucide-react';
import { Poll, PollOption } from '../types';

interface PollCreatorProps {
  onClose: () => void;
  onSend: (poll: Poll) => void;
}

export const PollCreator: React.FC<PollCreatorProps> = ({ onClose, onSend }) => {
  const [activeTab, setActiveTab] = useState<'create' | 'history'>('create');
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<PollOption[]>([
    { id: '1', text: '' },
    { id: '2', text: '' }
  ]);
  const [sendWhen, setSendWhen] = useState<'now' | 'conversation_end' | 'scheduled'>('now');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  
  // Estado para el historial de encuestas
  const [pollsHistory, setPollsHistory] = useState<Poll[]>(() => {
    // Cargar del localStorage si existe
    const saved = localStorage.getItem('pollsHistory');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map((p: any) => ({
          ...p,
          scheduledFor: p.scheduledFor ? new Date(p.scheduledFor) : undefined,
          createdAt: p.createdAt ? new Date(p.createdAt) : new Date()
        }));
      } catch {
        return [];
      }
    }
    return [];
  });

  // Guardar en localStorage cuando cambie el historial
  useEffect(() => {
    localStorage.setItem('pollsHistory', JSON.stringify(pollsHistory));
  }, [pollsHistory]);

  const addOption = () => {
    if (options.length < 12) {
      setOptions([...options, { id: Date.now().toString(), text: '' }]);
    }
  };

  const removeOption = (id: string) => {
    if (options.length > 2) {
      setOptions(options.filter(opt => opt.id !== id));
    }
  };

  const updateOption = (id: string, text: string) => {
    setOptions(options.map(opt => opt.id === id ? { ...opt, text } : opt));
  };

  const handleSend = () => {
    if (!question.trim()) return;
    if (options.some(opt => !opt.text.trim())) return;

    const poll: Poll = {
      id: Date.now().toString(),
      question: question.trim(),
      options: options.filter(opt => opt.text.trim()),
      allowMultipleAnswers: false,
      sendWhen,
      scheduledFor: sendWhen === 'scheduled' && scheduledDate && scheduledTime 
        ? new Date(`${scheduledDate}T${scheduledTime}`)
        : undefined,
      isActive: sendWhen === 'now' ? true : false, // Si es "ahora", se activa automáticamente
      createdAt: new Date()
    };

    // Agregar al historial
    setPollsHistory(prev => [poll, ...prev]);
    
    // Si es "ahora", enviar inmediatamente
    if (sendWhen === 'now') {
      onSend(poll);
    }

    // Resetear formulario
    setQuestion('');
    setOptions([{ id: '1', text: '' }, { id: '2', text: '' }]);
    setSendWhen('now');
    setScheduledDate('');
    setScheduledTime('');
    
    // Cambiar a historial para ver la encuesta creada
    setActiveTab('history');
  };

  const togglePollActive = (pollId: string) => {
    setPollsHistory(prev => prev.map(poll => {
      if (poll.id === pollId) {
        const newActiveState = !poll.isActive;
        
        // Si se está activando, verificar condiciones
        if (newActiveState) {
          // Si es programada por fecha/hora, verificar que la fecha no haya pasado
          if (poll.sendWhen === 'scheduled' && poll.scheduledFor) {
            if (new Date() > poll.scheduledFor) {
              alert('La fecha programada ya ha pasado. Por favor, actualiza la fecha.');
              return poll; // No cambiar el estado
            }
          }
          // Si es "conversation_end", está bien activarla
        }
        
        return { ...poll, isActive: newActiveState };
      }
      return poll;
    }));
  };

  const deletePoll = (pollId: string) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar esta encuesta?')) {
      setPollsHistory(prev => prev.filter(poll => poll.id !== pollId));
    }
  };

  const canSend = question.trim() && options.every(opt => opt.text.trim());

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-[#233138] border border-[#1a1a1a] rounded-xl shadow-2xl w-full max-w-md mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#1a1a1a]">
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#0d0f0f] transition-colors"
          >
            <X className="w-5 h-5 text-white/70" />
          </button>
          <h2 className="text-lg font-semibold text-white">Crea una encuesta</h2>
          <div className="w-8" /> {/* Spacer para centrar el título */}
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#1a1a1a]">
          <button
            onClick={() => setActiveTab('create')}
            className={`flex-1 px-4 py-3 text-sm font-semibold transition-all ${
              activeTab === 'create'
                ? 'bg-[#0d0f0f] text-[#00a884] border-b-2 border-[#00a884]'
                : 'text-white/70 hover:bg-[#0d0f0f]'
            }`}
          >
            Crear una encuesta
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 px-4 py-3 text-sm font-semibold transition-all relative ${
              activeTab === 'history'
                ? 'bg-[#0d0f0f] text-[#00a884] border-b-2 border-[#00a884]'
                : 'text-white/70 hover:bg-[#0d0f0f]'
            }`}
          >
            Historial
            {pollsHistory.length > 0 && (
              <span className="absolute top-2 right-8 bg-[#00a884] text-white text-[10px] px-1.5 py-0.5 rounded-full">
                {pollsHistory.length}
              </span>
            )}
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {activeTab === 'create' ? (
            <div className="p-6 space-y-6">
              {/* Pregunta */}
              <div>
                <label className="block text-sm font-semibold text-white/90 mb-3">
                  Pregunta
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Haz una pregunta"
                    className="w-full bg-transparent border-b-2 border-[#00a884] pb-2 pr-10 text-white placeholder-white/50 outline-none focus:border-[#06cf9c] transition-colors text-[15px]"
                  />
                  <button className="absolute right-0 top-0 p-1 hover:bg-[#0d0f0f] rounded transition-colors">
                    <Smile className="w-5 h-5 text-white/70" />
                  </button>
                </div>
              </div>

              {/* Opciones */}
              <div>
                <label className="block text-sm font-semibold text-white/90 mb-3">
                  Opciones
                </label>
                <div className="space-y-3">
                  {options.map((option, index) => (
                    <div key={option.id} className="flex items-center gap-3">
                      <button className="p-1.5 hover:bg-[#0d0f0f] rounded transition-colors cursor-move">
                        <GripVertical className="w-4 h-4 text-white/40" />
                      </button>
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={option.text}
                          onChange={(e) => updateOption(option.id, e.target.value)}
                          placeholder="Añade texto"
                          className="w-full bg-transparent border-b border-[#1a1a1a] pb-2 pr-10 text-white placeholder-white/50 outline-none focus:border-[#00a884] transition-colors text-[15px]"
                        />
                        <button className="absolute right-0 top-0 p-1 hover:bg-[#0d0f0f] rounded transition-colors">
                          <Smile className="w-4 h-4 text-white/70" />
                        </button>
                      </div>
                      {options.length > 2 && (
                        <button
                          onClick={() => removeOption(option.id)}
                          className="p-1.5 rounded hover:bg-[#0d0f0f] transition-colors"
                        >
                          <X className="w-4 h-4 text-white/50" />
                        </button>
                      )}
                    </div>
                  ))}
                  {options.length < 12 && (
                    <button
                      onClick={addOption}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 text-[#00a884] hover:bg-[#0d0f0f] rounded-lg transition-colors text-sm font-medium"
                    >
                      <Plus className="w-4 h-4" />
                      Añadir opción
                    </button>
                  )}
                </div>
              </div>

              {/* Cuándo enviar */}
              <div>
                <label className="block text-sm font-semibold text-white/90 mb-3">
                  Se puede enviar cuando
                </label>
                <div className="space-y-2">
                  <button
                    onClick={() => setSendWhen('now')}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border transition-all ${
                      sendWhen === 'now'
                        ? 'bg-[#00a884]/20 border-[#00a884] text-white'
                        : 'bg-[#0d0f0f] border-[#1a1a1a] text-white/70 hover:bg-[#313d45]'
                    }`}
                  >
                    <Send className="w-5 h-5" />
                    <div className="text-left flex-1">
                      <div className="font-semibold">Ahora</div>
                      <div className="text-xs opacity-70">Enviar inmediatamente</div>
                    </div>
                    {sendWhen === 'now' && <CheckCircle className="w-5 h-5" />}
                  </button>

                  <button
                    onClick={() => setSendWhen('conversation_end')}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border transition-all ${
                      sendWhen === 'conversation_end'
                        ? 'bg-[#00a884]/20 border-[#00a884] text-white'
                        : 'bg-[#0d0f0f] border-[#1a1a1a] text-white/70 hover:bg-[#313d45]'
                    }`}
                  >
                    <CheckCircle className="w-5 h-5" />
                    <div className="text-left flex-1">
                      <div className="font-semibold">Al terminar la conversación</div>
                      <div className="text-xs opacity-70">Se enviará cuando la conversación se cierre</div>
                    </div>
                    {sendWhen === 'conversation_end' && <CheckCircle className="w-5 h-5" />}
                  </button>

                  <button
                    onClick={() => setSendWhen('scheduled')}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border transition-all ${
                      sendWhen === 'scheduled'
                        ? 'bg-[#00a884]/20 border-[#00a884] text-white'
                        : 'bg-[#0d0f0f] border-[#1a1a1a] text-white/70 hover:bg-[#313d45]'
                    }`}
                  >
                    <Calendar className="w-5 h-5" />
                    <div className="text-left flex-1">
                      <div className="font-semibold">Con tiempo y fecha</div>
                      <div className="text-xs opacity-70">Programar para fecha y hora específica</div>
                    </div>
                    {sendWhen === 'scheduled' && <CheckCircle className="w-5 h-5" />}
                  </button>
                </div>

                {/* Campos de fecha/hora si está programado */}
                {sendWhen === 'scheduled' && (
                  <div className="mt-3 space-y-2 p-3 bg-[#0d0f0f] rounded-lg border border-[#1a1a1a]">
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className="block text-xs text-white/70 mb-1">Fecha</label>
                        <input
                          type="date"
                          value={scheduledDate}
                          onChange={(e) => setScheduledDate(e.target.value)}
                          min={new Date().toISOString().split('T')[0]}
                          className="w-full bg-[#111b21] border border-[#1a1a1a] rounded-lg p-2 text-sm text-white outline-none focus:border-[#00a884] transition-colors"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-xs text-white/70 mb-1">Hora</label>
                        <input
                          type="time"
                          value={scheduledTime}
                          onChange={(e) => setScheduledTime(e.target.value)}
                          className="w-full bg-[#111b21] border border-[#1a1a1a] rounded-lg p-2 text-sm text-white outline-none focus:border-[#00a884] transition-colors"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Botón Aceptar */}
              <div className="pt-4 border-t border-[#1a1a1a]">
                <button
                  onClick={handleSend}
                  disabled={!canSend || (sendWhen === 'scheduled' && (!scheduledDate || !scheduledTime))}
                  className="w-full bg-[#00a884] text-white px-6 py-3 rounded-lg font-semibold hover:bg-[#06cf9c] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  Aceptar
                </button>
              </div>
            </div>
          ) : (
            /* Historial */
            <div className="p-4 space-y-3">
              {pollsHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <History className="w-12 h-12 text-white/30 mb-4" />
                  <p className="text-white/70 text-sm">No hay encuestas creadas</p>
                </div>
              ) : (
                pollsHistory.map((poll) => (
                  <div
                    key={poll.id}
                    className={`p-4 rounded-lg border ${
                      poll.isActive
                        ? 'bg-[#00a884]/10 border-[#00a884]'
                        : 'bg-[#0d0f0f] border-[#1a1a1a]'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-white mb-1">{poll.question}</h3>
                        <div className="flex items-center gap-2 text-xs text-white/50">
                          {poll.sendWhen === 'now' && (
                            <span className="flex items-center gap-1">
                              <Send className="w-3 h-3" />
                              Enviar ahora
                            </span>
                          )}
                          {poll.sendWhen === 'conversation_end' && (
                            <span className="flex items-center gap-1">
                              <CheckCircle className="w-3 h-3" />
                              Al terminar conversación
                            </span>
                          )}
                          {poll.sendWhen === 'scheduled' && poll.scheduledFor && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(poll.scheduledFor).toLocaleString('es-ES', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => togglePollActive(poll.id)}
                          className={`p-2 rounded-lg transition-all ${
                            poll.isActive
                              ? 'bg-[#00a884] text-white hover:bg-[#06cf9c]'
                              : 'bg-[#313d45] text-white/70 hover:bg-[#374045]'
                          }`}
                          title={poll.isActive ? 'Desactivar' : 'Activar'}
                        >
                          {poll.isActive ? (
                            <Power className="w-4 h-4" />
                          ) : (
                            <PowerOff className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => deletePoll(poll.id)}
                          className="p-2 rounded-lg bg-[#313d45] text-white/70 hover:bg-red-500/20 hover:text-red-400 transition-all"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {poll.options.map((option, idx) => (
                        <div key={option.id} className="text-sm text-white/70 flex items-center gap-2">
                          <span className="text-white/50 font-mono text-xs">{String.fromCharCode(65 + idx)}</span>
                          <span>{option.text}</span>
                        </div>
                      ))}
                    </div>
                    {poll.isActive && (
                      <div className="mt-2 pt-2 border-t border-[#1a1a1a]">
                        <span className="text-xs text-[#00a884] font-semibold">
                          {poll.sendWhen === 'scheduled' && poll.scheduledFor
                            ? 'Programada para fecha y hora específica'
                            : poll.sendWhen === 'conversation_end'
                            ? 'Se enviará al finalizar la conversación'
                            : 'Activa'}
                        </span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
