import React from 'react';
import { Database, Cpu, HardDrive, MessageSquare, Users, ArrowUpRight } from 'lucide-react';

type UsageStatsProps = {
  theme?: 'dark' | 'light';
  planType: string;
  iaPlan: string;
  storageUsed: number;
  storageLimit: number;
  messagesSent: number;
  messageLimit: number;
  userCount: number;
  userLimit: number;
  onUpgrade?: () => void;
};

export const UsageStats: React.FC<UsageStatsProps> = ({
  theme = 'dark',
  planType,
  iaPlan,
  storageUsed,
  storageLimit,
  messagesSent,
  messageLimit,
  userCount,
  userLimit,
  onUpgrade,
}) => {
  const isDark = theme === 'dark';
  const used = Number(storageUsed || 0);
  const limit = Number(storageLimit || 1024);
  const sent = Number(messagesSent || 0);
  const msgLimit = Number(messageLimit || 1000);
  const users = Number(userCount || 0);
  const uLimit = Number(userLimit || 0);
  const storagePct = Math.min(100, (used / Math.max(limit, 1)) * 100);
  const msgPct = Math.min(100, (sent / Math.max(msgLimit, 1)) * 100);
  const storageHot = storagePct >= 90;
  const msgHot = msgPct >= 90;

  const card = isDark ? 'bg-white/5 border-white/5' : 'bg-white border-gray-200 shadow-sm';
  const muted = isDark ? 'text-neutral-500' : 'text-gray-400';
  const title = isDark ? 'text-white' : 'text-gray-900';

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className={`${isDark ? 'bg-white/5 border-white/5' : 'bg-gray-50 border-gray-100'} rounded-3xl border overflow-hidden`}>
        <div className="p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="px-3 py-1 bg-[#e7c90a] text-black text-[10px] font-black rounded-lg uppercase tracking-wider">
              Estatus de Servicio
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              className={`${isDark ? 'bg-black/40 border-white/5' : 'bg-[#b5d9c0]/40 border-[#b5d9c0]/50 shadow-sm'} p-4 rounded-2xl border flex items-center gap-3 min-w-0 overflow-hidden`}
            >
              <div className="w-11 h-11 shrink-0 bg-[#e7c90a]/10 rounded-xl flex items-center justify-center border border-[#e7c90a]/20">
                <Database className="w-5 h-5 text-[#e7c90a]" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className={`text-[10px] font-black uppercase tracking-wider truncate ${muted}`}>Estructura Apli Chat</h4>
                <span className={`block text-lg sm:text-xl font-black tracking-tight leading-tight break-words ${title}`}>{planType}</span>
              </div>
            </div>
            <div
              className={`${isDark ? 'bg-black/40 border-white/5' : 'bg-blue-50 border-blue-100 shadow-sm'} p-4 rounded-2xl border flex items-center gap-3 min-w-0 overflow-hidden`}
            >
              <div className="w-11 h-11 shrink-0 bg-blue-500/10 rounded-xl flex items-center justify-center border border-blue-500/20">
                <Cpu className="w-5 h-5 text-blue-400" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className={`text-[10px] font-black uppercase tracking-wider truncate ${muted}`}>Motor Inteligente</h4>
                <span className={`block text-lg sm:text-xl font-black tracking-tight leading-tight break-words ${title}`}>{iaPlan}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <h3 className={`text-sm font-black uppercase tracking-widest flex items-center gap-4 ${muted}`}>
          Métricas de Operación
          <div className={`flex-1 h-px ${isDark ? 'bg-white/5' : 'bg-gray-100'}`} />
        </h3>

        <div className={`${card} rounded-2xl border p-6 space-y-4`}>
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <HardDrive className={`w-5 h-5 ${muted}`} />
              <span className={`text-base font-black tracking-tight ${title}`}>Capacidad de Datos</span>
            </div>
            <span className={`text-lg font-black ${storageHot ? 'text-red-500' : isDark ? 'text-neutral-200' : 'text-gray-900'}`}>
              {used.toFixed(1)} <span className={`text-sm ${muted}`}>/ {limit} MB</span>
            </span>
          </div>
          <div className={`h-3 rounded-full border p-0.5 overflow-hidden ${isDark ? 'bg-black/40 border-white/5' : 'bg-gray-100 border-gray-200'}`}>
            <div
              className={`h-full rounded-full transition-all duration-1000 ${storageHot ? 'bg-red-500' : 'bg-[#e7c90a]'}`}
              style={{ width: `${storagePct}%` }}
            />
          </div>
          <div className={`flex justify-between text-[10px] font-bold uppercase tracking-wider ${muted}`}>
            <span>Remanente: {(Math.max(0, limit - used)).toFixed(1)} MB</span>
            <span>{storagePct.toFixed(1)}%</span>
          </div>
        </div>

        <div className={`${card} rounded-2xl border p-6 space-y-4`}>
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <MessageSquare className={`w-5 h-5 ${muted}`} />
              <span className={`text-base font-black tracking-tight ${title}`}>Mensajes del Mes</span>
            </div>
            <span className={`text-lg font-black ${msgHot ? 'text-red-500' : isDark ? 'text-neutral-200' : 'text-gray-900'}`}>
              {sent.toLocaleString()} <span className={`text-sm ${muted}`}>/ {msgLimit.toLocaleString()}</span>
            </span>
          </div>
          <div className={`h-3 rounded-full border p-0.5 overflow-hidden ${isDark ? 'bg-black/40 border-white/5' : 'bg-gray-100 border-gray-200'}`}>
            <div
              className={`h-full rounded-full transition-all duration-1000 ${msgHot ? 'bg-red-500' : 'bg-blue-500'}`}
              style={{ width: `${msgPct}%` }}
            />
          </div>
          <div className={`flex justify-between text-[10px] font-bold uppercase tracking-wider ${muted}`}>
            <span>Restantes: {Math.max(0, msgLimit - sent).toLocaleString()}</span>
            <span>{msgPct.toFixed(1)}%</span>
          </div>
        </div>

        <div className={`${card} rounded-2xl border p-6 flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            <Users className={`w-5 h-5 ${muted}`} />
            <span className={`text-base font-black tracking-tight ${title}`}>Usuarios</span>
          </div>
          <span className={`text-lg font-black ${title}`}>
            {users} <span className={`text-sm ${muted}`}>/ {uLimit || '∞'}</span>
          </span>
        </div>
      </div>

      {onUpgrade && (
        <button
          onClick={onUpgrade}
          className="w-full py-4 rounded-2xl bg-[#e7c90a] text-black font-black text-xs uppercase tracking-[2px] flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all"
        >
          Mejorar plan
          <ArrowUpRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
