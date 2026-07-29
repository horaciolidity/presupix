import React, { useMemo } from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import { Card, Badge } from '../components/UI';
import {
  TrendingUp, FileText, CheckCircle2, Clock, XCircle, DollarSign,
  Users, ArrowUpRight, ArrowDownRight, Star, Calendar
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend
} from 'recharts';

const COLORS = ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const statusLabels: Record<string, string> = {
  borrador: 'Borrador',
  pendiente: 'Pendiente',
  enviado: 'Enviado',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
  cancelado: 'Cancelado',
  finalizado: 'Finalizado',
};

const statusBadgeVariants: Record<string, any> = {
  borrador: 'neutral',
  pendiente: 'warning',
  enviado: 'info',
  aprobado: 'success',
  rechazado: 'danger',
  cancelado: 'neutral',
  finalizado: 'secondary',
};

export const Dashboard: React.FC = () => {
  const { budgets, clients, company, navigateTo } = useBudgetStore();

  const stats = useMemo(() => {
    const total = budgets.length;
    const approved = budgets.filter(b => b.state === 'aprobado').length;
    const pending = budgets.filter(b => b.state === 'pendiente' || b.state === 'enviado').length;
    const rejected = budgets.filter(b => b.state === 'rechazado').length;
    const totalAmount = budgets.reduce((acc, b) => acc + b.total, 0);
    const approvedAmount = budgets.filter(b => b.state === 'aprobado').reduce((acc, b) => acc + b.total, 0);
    return { total, approved, pending, rejected, totalAmount, approvedAmount };
  }, [budgets]);

  // Monthly chart data (last 6 months)
  const monthlyData = useMemo(() => {
    const months: Record<string, { name: string; total: number; aprobados: number; count: number }> = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months[key] = {
        name: d.toLocaleDateString('es-AR', { month: 'short', year: '2-digit' }),
        total: 0,
        aprobados: 0,
        count: 0
      };
    }
    budgets.forEach(b => {
      const key = b.createdAt.substring(0, 7);
      if (months[key]) {
        months[key].total += b.total;
        months[key].count++;
        if (b.state === 'aprobado') months[key].aprobados += b.total;
      }
    });
    return Object.values(months);
  }, [budgets]);

  // State distribution for pie chart
  const stateData = useMemo(() => {
    const counts: Record<string, number> = {};
    budgets.forEach(b => {
      counts[b.state] = (counts[b.state] || 0) + 1;
    });
    return Object.entries(counts).map(([state, count]) => ({
      name: statusLabels[state] || state,
      value: count
    }));
  }, [budgets]);

  // Top clients
  const topClients = useMemo(() => {
    const clientTotals: Record<string, { name: string; total: number; count: number }> = {};
    budgets.forEach(b => {
      const client = clients.find(c => c.id === b.clientId);
      if (client) {
        const name = `${client.name} ${client.lastName}`;
        if (!clientTotals[client.id]) clientTotals[client.id] = { name, total: 0, count: 0 };
        clientTotals[client.id].total += b.total;
        clientTotals[client.id].count++;
      }
    });
    return Object.values(clientTotals).sort((a, b) => b.total - a.total).slice(0, 5);
  }, [budgets, clients]);

  // Latest budgets
  const latestBudgets = useMemo(() => [...budgets].slice(0, 6), [budgets]);

  const formatAmount = (n: number) =>
    `${company.currency} ${n.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  const StatCard: React.FC<{
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ReactNode;
    accent?: string;
    trend?: 'up' | 'down' | 'neutral';
    onClick?: () => void;
  }> = ({ title, value, subtitle, icon, accent = '#4f46e5', trend, onClick }) => (
    <div
      onClick={onClick}
      className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm transition-all duration-200 ${onClick ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5' : ''}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">{title}</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white leading-none">{value}</p>
          {subtitle && <p className="text-xs text-slate-400 mt-1.5">{subtitle}</p>}
        </div>
        <div
          className="h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: accent + '18', color: accent }}
        >
          {icon}
        </div>
      </div>
      {trend && (
        <div className={`flex items-center gap-1 mt-3 text-xs font-medium ${trend === 'up' ? 'text-emerald-600' : trend === 'down' ? 'text-rose-500' : 'text-slate-400'}`}>
          {trend === 'up' ? <ArrowUpRight size={13} /> : trend === 'down' ? <ArrowDownRight size={13} /> : null}
          {trend === 'up' ? 'En crecimiento' : trend === 'down' ? 'Tendencia a la baja' : 'Estable'}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 rounded-2xl p-6 flex items-center justify-between border border-slate-700 shadow-lg">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">
            ¡Bienvenido, <span style={{ color: company.primaryColor }}>{company.name}</span>!
          </h2>
          <p className="text-slate-400 text-sm">
            Tienes <strong className="text-white">{stats.pending}</strong> presupuesto(s) pendientes y <strong className="text-white">{stats.total}</strong> en total.
          </p>
        </div>
        <button
          onClick={() => navigateTo('nuevo-presupuesto')}
          className="hidden md:flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl text-white transition-all hover:opacity-90 hover:scale-105 active:scale-95 shadow-lg"
          style={{ background: `linear-gradient(135deg, ${company.primaryColor}, ${company.secondaryColor})` }}
        >
          <FileText size={16} />
          Crear Presupuesto
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard
          title="Total Presupuestos"
          value={stats.total}
          icon={<FileText size={20} />}
          accent="#4f46e5"
          onClick={() => navigateTo('presupuestos')}
        />
        <StatCard
          title="Aprobados"
          value={stats.approved}
          icon={<CheckCircle2 size={20} />}
          accent="#10b981"
          trend="up"
        />
        <StatCard
          title="Pendientes"
          value={stats.pending}
          icon={<Clock size={20} />}
          accent="#f59e0b"
        />
        <StatCard
          title="Rechazados"
          value={stats.rejected}
          icon={<XCircle size={20} />}
          accent="#ef4444"
        />
        <StatCard
          title="Total Presupuestado"
          value={formatAmount(stats.totalAmount)}
          icon={<DollarSign size={20} />}
          accent="#06b6d4"
          subtitle="Monto acumulado total"
        />
        <StatCard
          title="Clientes"
          value={clients.length}
          icon={<Users size={20} />}
          accent="#8b5cf6"
          onClick={() => navigateTo('clientes')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Bar Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">Monto Presupuestado por Mes</h3>
          {monthlyData.some(m => m.total > 0) ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthlyData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-800" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} className="text-slate-500" />
                <YAxis tick={{ fontSize: 10 }} width={60} tickFormatter={(v) => `${company.currency}${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  formatter={(value: number) => [`${company.currency} ${value.toLocaleString('es-AR')}`, 'Total']}
                  contentStyle={{ borderRadius: 8, fontSize: 12, backgroundColor: '#1e293b', border: '1px solid #334155', color: '#f1f5f9' }}
                />
                <Bar dataKey="total" name="Total" fill={company.primaryColor} radius={[4, 4, 0, 0]} />
                <Bar dataKey="aprobados" name="Aprobados" fill={company.secondaryColor} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-52 flex items-center justify-center text-slate-400 text-sm">
              <p>No hay datos para mostrar. ¡Creá tu primer presupuesto!</p>
            </div>
          )}
        </div>

        {/* Pie Chart - States */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">Estado de Presupuestos</h3>
          {stateData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={stateData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                    {stateData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => [value, 'presupuestos']}
                    contentStyle={{ borderRadius: 8, fontSize: 12, backgroundColor: '#1e293b', border: '1px solid #334155', color: '#f1f5f9' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 space-y-1.5">
                {stateData.map((entry, idx) => (
                  <div key={entry.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                      <span className="text-slate-600 dark:text-slate-400">{entry.name}</span>
                    </div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{entry.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-52 flex items-center justify-center text-slate-400 text-sm">
              <p>Sin presupuestos aún.</p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Latest + Top Clients */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Latest Budgets */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Últimos Presupuestos</h3>
            <button
              onClick={() => navigateTo('presupuestos')}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Ver todos →
            </button>
          </div>
          {latestBudgets.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-sm">No hay presupuestos registrados.</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {latestBudgets.map(b => {
                const client = clients.find(c => c.id === b.clientId);
                const clientName = client ? `${client.name} ${client.lastName}` : 'Cliente sin asignar';
                return (
                  <div
                    key={b.id}
                    onClick={() => navigateTo('ver-presupuesto', { budgetId: b.id })}
                    className="px-5 py-3.5 flex items-center gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <div className="h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                      style={{ backgroundColor: company.primaryColor }}>
                      <FileText size={14} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold font-mono text-slate-900 dark:text-white">{b.number}</div>
                      <div className="text-xs text-slate-500 truncate">{clientName} · {b.project || 'Sin proyecto'}</div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-sm font-bold font-mono text-slate-900 dark:text-white">
                        {company.currency} {b.total.toLocaleString('es-AR', { minimumFractionDigits: 0 })}
                      </span>
                      <Badge variant={statusBadgeVariants[b.state] || 'neutral'}>
                        {statusLabels[b.state] || b.state}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Clients */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Clientes Frecuentes</h3>
          </div>
          {topClients.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-sm">Aún no hay estadísticas de clientes.</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {topClients.map((c, idx) => (
                <div key={c.name} className="px-5 py-3.5 flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                    style={{ backgroundColor: COLORS[idx % COLORS.length] + 'cc' }}>
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{c.name}</div>
                    <div className="text-[11px] text-slate-400">{c.count} presupuesto(s)</div>
                  </div>
                  <span className="text-xs font-bold font-mono text-slate-700 dark:text-slate-200">
                    {company.currency} {c.total.toLocaleString('es-AR', { minimumFractionDigits: 0 })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
