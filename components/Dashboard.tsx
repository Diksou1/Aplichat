
import React, { useMemo } from 'react';
import {
  Users,
  MessageSquare,
  Zap,
  TrendingUp,
  UserPlus,
  Clock,
  AlertTriangle,
  Wallet,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { CRMStats } from '../types';

interface DashboardProps {
  stats: CRMStats;
  channelLabel?: string;
}

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string }> = ({ title, value, icon, color }) => (
  <div className="bg-[#1a1a1a] p-6 rounded-2xl shadow-sm border border-[#1a1a1a] flex items-center gap-4">
    <div className={`p-3 rounded-xl ${color}`}>
      {icon}
    </div>
    <div>
      <p className="text-sm font-medium text-white/70">{title}</p>
      <p className="text-2xl font-bold text-white">{value}</p>
    </div>
  </div>
);

const emptyWeek = () => {
  const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const out: Array<{ name: string; interactions: number; leads: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push({ name: dayNames[d.getDay()], interactions: 0, leads: 0 });
  }
  return out;
};

export const Dashboard: React.FC<DashboardProps> = ({ stats, channelLabel }) => {
  const chartData = useMemo(() => {
    const fromApi = stats.interactivityData;
    if (Array.isArray(fromApi) && fromApi.length > 0) {
      return fromApi.map((row, idx) => ({
        name: row.name,
        interactions: Number(row.interactions || 0),
        leads: Number((stats.leadData && stats.leadData[idx]?.leads) || (row as any).leads || 0),
      }));
    }
    return emptyWeek();
  }, [stats.interactivityData, stats.leadData]);

  const hasActivity = chartData.some((d) => d.interactions > 0 || d.leads > 0);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-white tracking-tight">Resumen de Estadísticas</h1>
        <p className="text-white/70">
          {channelLabel
            ? `Solo canal ${channelLabel}: rendimiento de bot y CRM en esta red.`
            : 'Rendimiento de tu bot y CRM durante esta semana (filtrado por la red activa).'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Usuarios Totales" value={stats.totalUsers} icon={<Users className="w-6 h-6 text-[#00ff00]" />} color="bg-[#00ff00]/10" />
        <StatCard title="Chats Activos" value={stats.activeChats} icon={<MessageSquare className="w-6 h-6 text-[#00ff00]" />} color="bg-[#00ff00]/10" />
        <StatCard title="Eficiencia del Bot" value={`${stats.botResolutionRate}%`} icon={<Zap className="w-6 h-6 text-[#00ff00]" />} color="bg-[#00ff00]/10" />
        <StatCard title="Nuevos Prospectos" value={stats.newLeadsToday} icon={<UserPlus className="w-6 h-6 text-[#00ff00]" />} color="bg-[#00ff00]/10" />
        <StatCard title="Deudores" value={stats.totalDebtors ?? 0} icon={<Wallet className="w-6 h-6 text-[#ff9f00]" />} color="bg-[#ff9f00]/10" />
        <StatCard title="Alertas" value={stats.totalAlerts ?? 0} icon={<AlertTriangle className="w-6 h-6 text-[#ff4d4d]" />} color="bg-[#ff4d4d]/10" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-[#1a1a1a] p-6 rounded-2xl shadow-sm border border-[#1a1a1a]">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-semibold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#00ff00]" />
              Interacciones del Bot
            </h3>
            <span className="text-xs font-medium text-white/70">Últimos 7 Días</span>
          </div>
          <div className="h-64 relative">
            {!hasActivity && (
              <div className="absolute inset-0 z-10 flex items-center justify-center text-sm text-white/40 pointer-events-none">
                Sin actividad en este canal
              </div>
            )}
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorInter" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="interactions" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorInter)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#1a1a1a] p-6 rounded-2xl shadow-sm border border-[#1a1a1a]">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-semibold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#00ff00]" />
              Nuevos Leads
            </h3>
            <span className="text-xs font-medium text-white/70">Historial 7 días</span>
          </div>
          <div className="h-64 relative">
            {!hasActivity && (
              <div className="absolute inset-0 z-10 flex items-center justify-center text-sm text-white/40 pointer-events-none">
                Sin leads en este canal
              </div>
            )}
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="leads" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
