
import React, { useState } from 'react';
import {
  MoreHorizontal,
  Plus,
  ChevronRight,
  ChevronLeft,
  MessageCircle,
  Clock,
  GripVertical
} from 'lucide-react';
import { BotUser, KanbanStatus } from '../types';

interface KanbanCRMProps {
  users: BotUser[];
  onUpdateUser: (user: BotUser) => void;
}

const COLUMNS: { id: KanbanStatus; label: string; color: string }[] = [
  { id: 'new', label: 'NUEVOS CHATS', color: '#00ff00' },
  { id: 'interested', label: 'INTERESADOS', color: '#00ff00' },
  { id: 'negotiating', label: 'NEGOCIACIÓN', color: '#00ff00' },
  { id: 'closed', label: 'CERRADOS', color: '#00ff00' }
];

export const KanbanCRM: React.FC<KanbanCRMProps> = ({ users, onUpdateUser }) => {
  const [draggedUserId, setDraggedUserId] = useState<string | null>(null);
  const [activeColumn, setActiveColumn] = useState<KanbanStatus | null>(null);

  const handleDragStart = (e: React.DragEvent, userId: string) => {
    setDraggedUserId(userId);
    e.dataTransfer.setData('userId', userId);
    e.dataTransfer.effectAllowed = 'move';
    // Estilo visual del elemento que se arrastra
    const target = e.target as HTMLElement;
    target.style.opacity = '0.4';
  };

  const handleDragEnd = (e: React.DragEvent) => {
    setDraggedUserId(null);
    setActiveColumn(null);
    const target = e.target as HTMLElement;
    target.style.opacity = '1';
  };

  const handleDragOver = (e: React.DragEvent, columnId: KanbanStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (activeColumn !== columnId) {
      setActiveColumn(columnId);
    }
  };

  const handleDrop = (e: React.DragEvent, columnId: KanbanStatus) => {
    e.preventDefault();
    const userId = e.dataTransfer.getData('userId');
    const user = users.find(u => u.id === userId);

    if (user && user.kanbanStatus !== columnId) {
      onUpdateUser({
        ...user,
        kanbanStatus: columnId
      });
    }
    setActiveColumn(null);
  };

  const moveUserStep = (user: BotUser, direction: 'left' | 'right') => {
    const currentIndex = COLUMNS.findIndex(c => c.id === user.kanbanStatus);
    let nextIndex = direction === 'right' ? currentIndex + 1 : currentIndex - 1;

    if (nextIndex >= 0 && nextIndex < COLUMNS.length) {
      onUpdateUser({
        ...user,
        kanbanStatus: COLUMNS[nextIndex].id
      });
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#131313] animate-in fade-in duration-500 overflow-hidden">
      <div className="bg-[#1a1a1a] border-b border-[#1a1a1a] px-6 py-4 flex items-center justify-between shadow-md z-10">
        <div>
          <h1 className="text-xl font-bold text-white">CRM Kanban</h1>
          <p className="text-xs text-white/70">Arrastra las tarjetas para organizar tu embudo de ventas</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-[#00ff00] text-black px-4 py-2 rounded-xl text-xs font-bold hover:bg-[#00cc00] transition-colors flex items-center gap-2 shadow-lg">
            <Plus className="w-4 h-4" /> Nuevo Flujo
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-hidden p-6 flex gap-6 no-scrollbar bg-[#131313]">
        {COLUMNS.map(column => (
          <div
            key={column.id}
            onDragOver={(e) => handleDragOver(e, column.id)}
            onDrop={(e) => handleDrop(e, column.id)}
            onDragLeave={() => setActiveColumn(null)}
            className={`min-w-[300px] md:min-w-[350px] flex flex-col h-full rounded-2xl transition-all duration-200 border-2 ${activeColumn === column.id
                ? 'bg-[#0d0f0f]/40 border-[#00ff00] scale-[1.01]'
                : 'bg-black/50 border-[#222e35]'
              }`}
          >
            {/* Header Columna */}
            <div className="p-4 flex items-center justify-between border-b border-[#222e35] bg-[#1a1a1a]/50 rounded-t-2xl">
              <div className="flex items-center gap-3">
                <div className="w-2 h-6 rounded-full" style={{ backgroundColor: column.color }} />
                <span className="text-xs font-black text-white tracking-widest">{column.label}</span>
                <span className="bg-[#0d0f0f] text-white/70 text-[10px] px-2 py-0.5 rounded-full font-bold">
                  {users.filter(u => u.kanbanStatus === column.id).length}
                </span>
              </div>
              <MoreHorizontal className="w-4 h-4 text-white/70 cursor-pointer hover:text-[#00ff00]" />
            </div>

            {/* Lista de Tarjetas */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-black/30">
              {users.filter(u => u.kanbanStatus === column.id).map(user => (
                <div
                  key={user.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, user.id)}
                  onDragEnd={handleDragEnd}
                  className={`bg-[#1a1a1a] rounded-2xl border border-[#1a1a1a] p-4 shadow-lg transition-all cursor-grab active:cursor-grabbing group animate-in zoom-in-95 hover:border-[#00ff00]/60 ${draggedUserId === user.id ? 'ring-2 ring-[#00ff00]' : ''
                    }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="text-[#313d45] group-hover:text-[#00ff00] transition-colors">
                        <GripVertical className="w-4 h-4" />
                      </div>
                      <img src={user.avatar} className="w-10 h-10 rounded-full border border-[#1a1a1a]" />
                      <div>
                        <h4 className="text-sm font-bold text-white truncate max-w-[150px]">{user.name}</h4>
                        <p className="text-[10px] text-white/70">{user.phone}</p>
                      </div>
                    </div>
                    <div className="flex gap-1 md:opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => moveUserStep(user, 'left')}
                        disabled={column.id === 'new'}
                        className="p-1.5 rounded-lg bg-[#111b21] text-white/70 hover:text-[#00ff00] disabled:opacity-20"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => moveUserStep(user, 'right')}
                        disabled={column.id === 'closed'}
                        className="p-1.5 rounded-lg bg-[#111b21] text-white/70 hover:text-[#00ff00] disabled:opacity-20"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[12px] text-white/90 line-clamp-2 bg-[#111b21]/40 p-2 rounded-xl italic">
                      "{user.messages[user.messages.length - 1]?.text || 'Sin mensajes'}"
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {user.tags.map(tag => (
                        <span key={tag} className="text-[9px] font-black bg-[#00ff00]/10 text-[#00ff00] px-2 py-0.5 rounded border border-[#00ff00]/20 uppercase">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#1a1a1a]">
                      <div className="flex items-center gap-1.5 text-[10px] text-white/70">
                        <Clock className="w-3 h-3" />
                        <span>Activo</span>
                      </div>
                      <div className="flex -space-x-2">
                        <div className="w-5 h-5 rounded-full bg-[#00ff00] flex items-center justify-center border border-[#202c33] z-10">
                          <MessageCircle className="w-3 h-3 text-black" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <button className="w-full py-4 border-2 border-dashed border-[#1a1a1a] rounded-2xl text-white/70 text-xs font-bold hover:border-[#00ff00]/50 hover:text-[#00ff00] transition-all flex items-center justify-center gap-2">
                <Plus className="w-4 h-4" /> Añadir Tarjeta
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
