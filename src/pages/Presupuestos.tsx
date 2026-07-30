import React, { useState, useMemo } from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import type { Budget, BudgetState } from '../types';
import { Badge, Button } from '../components/UI';
import {
  Search, Plus, Edit2, Trash2, Copy,
  FileDown,
  Star, FileText, ChevronDown
} from 'lucide-react';
import toast from 'react-hot-toast';
import { exportBudgetToPdf } from '../pdf/PdfGenerator';

const stateLabels: Record<string, string> = {
  borrador: 'Borrador', pendiente: 'Pendiente', enviado: 'Enviado',
  aprobado: 'Aprobado', rechazado: 'Rechazado', cancelado: 'Cancelado', finalizado: 'Finalizado',
};
const stateBadgeVariant: Record<string, any> = {
  borrador: 'neutral', pendiente: 'warning', enviado: 'info',
  aprobado: 'success', rechazado: 'danger', cancelado: 'neutral', finalizado: 'secondary',
};

const stateOptions: Array<{ value: string; label: string }> = [
  { value: 'all', label: 'Todos los estados' },
  { value: 'borrador', label: 'Borrador' },
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'enviado', label: 'Enviado' },
  { value: 'aprobado', label: 'Aprobado' },
  { value: 'rechazado', label: 'Rechazado' },
  { value: 'cancelado', label: 'Cancelado' },
  { value: 'finalizado', label: 'Finalizado' },
];

export const Presupuestos: React.FC = () => {
  const {
    budgets, clients, company, watermark,
    deleteBudget, duplicateBudget, updateBudget, updateBudgetStatus,
    navigateTo
  } = useBudgetStore();

  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [showMenu, setShowMenu] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return budgets.filter(b => {
      const client = clients.find(c => c.id === b.clientId);
      const clientName = client ? `${client.name} ${client.lastName} ${client.company || ''}` : '';
      const matchSearch = 
        b.number.toLowerCase().includes(search.toLowerCase()) ||
        b.project.toLowerCase().includes(search.toLowerCase()) ||
        b.description.toLowerCase().includes(search.toLowerCase()) ||
        clientName.toLowerCase().includes(search.toLowerCase()) ||
        String(b.total).includes(search);
      const matchState = stateFilter === 'all' || b.state === stateFilter;
      return matchSearch && matchState;
    });
  }, [budgets, clients, search, stateFilter]);

  const handleDelete = (id: string, num: string) => {
    if (window.confirm(`¿Eliminar presupuesto "${num}"? Esta acción no se puede deshacer.`)) {
      deleteBudget(id);
      toast.success(`Presupuesto ${num} eliminado`);
    }
    setShowMenu(null);
  };

  const handleDuplicate = (id: string) => {
    duplicateBudget(id);
    toast.success('Presupuesto duplicado exitosamente');
    setShowMenu(null);
  };

  const handleChangeState = (id: string, state: BudgetState) => {
    updateBudgetStatus(id, state);
    toast.success(`Estado actualizado: ${stateLabels[state]}`);
    setShowMenu(null);
  };

  const handleToggleFavorite = (b: Budget) => {
    updateBudget({ ...b, isFavorite: !b.isFavorite, updatedAt: new Date().toISOString() });
    toast.success(b.isFavorite ? 'Quitado de favoritos' : 'Marcado como favorito');
  };

  const handleExportPdf = async (b: Budget) => {
    const client = clients.find(c => c.id === b.clientId);
    setShowMenu(null);
    toast.loading('Generando PDF...');
    try {
      await exportBudgetToPdf(
        b, company, watermark,
        client ? `${client.name} ${client.lastName}` : 'Cliente',
        client?.company || '',
        client?.cuit || '',
        `${client?.address || ''}, ${client?.city || ''}`
      );
      toast.dismiss();
      toast.success('PDF descargado');
    } catch {
      toast.dismiss();
      toast.error('Error al generar el PDF');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Historial de Presupuestos</h2>
          <p className="text-xs text-slate-500">{budgets.length} presupuesto(s) registrado(s) en total</p>
        </div>
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => navigateTo('nuevo-presupuesto')}>
          Nuevo Presupuesto
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            placeholder="Buscar por número, cliente, proyecto, monto..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="w-full md:w-44 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
        >
          {stateOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-14 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <FileText size={48} className="text-slate-300 dark:text-slate-700 mb-4" />
          <p className="text-slate-500 font-medium">No hay presupuestos que coincidan con tu búsqueda</p>
        </div>
      ) : (
        <>
          <div className="space-y-4 md:hidden">
          {filtered.map((b) => {
            const client = clients.find(c => c.id === b.clientId);
            const clientName = client ? `${client.name} ${client.lastName}` : '—';
            return (
              <div key={b.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleToggleFavorite(b)} className="text-slate-350 hover:text-amber-400 transition-colors">
                      {b.isFavorite ? <Star size={15} className="text-amber-400 fill-amber-400" /> : <Star size={15} />}
                    </button>
                    <span className="font-mono font-bold text-xs text-primary">{b.number}</span>
                  </div>
                  <div className="relative inline-block">
                    <button
                      onClick={() => setShowMenu(showMenu === b.id + '_state' ? null : b.id + '_state')}
                      className="flex items-center gap-1.5"
                    >
                      <Badge variant={stateBadgeVariant[b.state] || 'neutral'}>
                        {stateLabels[b.state]}
                      </Badge>
                      <ChevronDown size={12} className="text-slate-400" />
                    </button>
                    {showMenu === b.id + '_state' && (
                      <div className="absolute right-0 top-full z-50 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl py-1 min-w-35">
                        {stateOptions.slice(1).map(o => (
                          <button
                            key={o.value}
                            onClick={() => handleChangeState(b.id, o.value as BudgetState)}
                            className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800 font-medium text-slate-700 dark:text-slate-200"
                          >
                            {o.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400">
                  <div className="font-semibold text-slate-900 dark:text-slate-100 text-sm">{clientName}</div>
                  {client?.company && <div className="text-[10px] text-slate-400 mt-0.5">{client.company}</div>}
                  <div className="mt-2 text-slate-500">Proyecto: <span className="font-medium text-slate-700 dark:text-slate-300">{b.project || '—'}</span></div>
                  <div className="mt-1 text-[10px] text-slate-400">Fecha: {new Date(b.createdAt).toLocaleDateString('es-AR')}</div>
                </div>

                <div className="flex justify-between items-center border-t border-slate-100 dark:border-slate-800/80 pt-3 mt-1">
                  <div className="font-mono font-bold text-slate-900 dark:text-white text-base">
                    {company.currency} {b.total.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => navigateTo('nuevo-presupuesto', { budgetId: b.id })}
                      className="p-1.5 text-slate-400 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors border border-slate-200 dark:border-slate-800"
                      title="Editar"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => handleDuplicate(b.id)}
                      className="p-1.5 text-slate-400 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors border border-slate-200 dark:border-slate-800"
                      title="Duplicar"
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      onClick={() => handleExportPdf(b)}
                      className="p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-colors border border-slate-200 dark:border-slate-800"
                      title="Descargar PDF"
                    >
                      <FileDown size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(b.id, b.number)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 rounded-lg transition-colors border border-slate-200 dark:border-slate-800"
                      title="Eliminar"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden md:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                  <th className="px-5 py-3.5 w-5">★</th>
                  <th className="px-5 py-3.5">Número</th>
                  <th className="px-5 py-3.5">Cliente</th>
                  <th className="px-5 py-3.5">Proyecto</th>
                  <th className="px-5 py-3.5">Fecha</th>
                  <th className="px-5 py-3.5">Estado</th>
                  <th className="px-5 py-3.5 text-right">Total</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((b) => {
                  const client = clients.find(c => c.id === b.clientId);
                  const clientName = client ? `${client.name} ${client.lastName}` : '—';
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors group">
                      <td className="px-5 py-3">
                        <button onClick={() => handleToggleFavorite(b)} className="text-slate-300 hover:text-amber-400 transition-colors">
                          {b.isFavorite ? <Star size={15} className="text-amber-400 fill-amber-400" /> : <Star size={15} />}
                        </button>
                      </td>
                      <td className="px-5 py-3">
                        <span className="font-mono font-bold text-xs text-primary">{b.number}</span>
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-800 dark:text-slate-200">
                        {clientName}
                        {client?.company && <div className="text-[11px] text-slate-400">{client.company}</div>}
                      </td>
                      <td className="px-5 py-3 text-slate-600 dark:text-slate-400 max-w-40 truncate">
                        {b.project || '—'}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {new Date(b.createdAt).toLocaleDateString('es-AR')}
                      </td>
                      <td className="px-5 py-3">
                        <div className="relative inline-block">
                          <button
                            onClick={() => setShowMenu(showMenu === b.id + '_state' ? null : b.id + '_state')}
                            className="flex items-center gap-1.5"
                          >
                            <Badge variant={stateBadgeVariant[b.state] || 'neutral'}>
                              {stateLabels[b.state]}
                            </Badge>
                            <ChevronDown size={12} className="text-slate-400" />
                          </button>
                          {showMenu === b.id + '_state' && (
                            <div className="absolute top-full left-0 z-50 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl py-1 min-w-35">
                              {stateOptions.slice(1).map(o => (
                                <button
                                  key={o.value}
                                  onClick={() => handleChangeState(b.id, o.value as BudgetState)}
                                  className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800 font-medium text-slate-700 dark:text-slate-200"
                                >
                                  {o.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {company.currency} {b.total.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => navigateTo('nuevo-presupuesto', { budgetId: b.id })}
                            className="p-1.5 text-slate-400 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Editar"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDuplicate(b.id)}
                            className="p-1.5 text-slate-400 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Duplicar"
                          >
                            <Copy size={14} />
                          </button>
                          <button
                            onClick={() => handleExportPdf(b)}
                            className="p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-colors"
                            title="Descargar PDF"
                          >
                            <FileDown size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(b.id, b.number)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 rounded-lg transition-colors"
                            title="Eliminar"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}
    </div>
  );
};
