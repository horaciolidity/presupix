import React from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import { PlusCircle, Search, User } from 'lucide-react';
import { Button } from './UI';

export const Navbar: React.FC = () => {
  const { activePage, navigateTo } = useBudgetStore();

  const getPageTitle = () => {
    switch (activePage) {
      case 'dashboard': return 'Panel de Control';
      case 'presupuestos': return 'Historial de Presupuestos';
      case 'nuevo-presupuesto': return 'Creador de Presupuesto';
      case 'clientes': return 'Gestión de Clientes';
      case 'catalogo': return 'Catálogo de Artículos';
      case 'configuracion': return 'Configuración del Sistema';
      default: return 'Presupuestos';
    }
  };

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100 m-0 leading-none">
          {getPageTitle()}
        </h1>
      </div>

      <div className="flex items-center gap-4">
        {/* Global Search box */}
        <div className="relative w-64 hidden md:block">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Buscar en el sistema..."
            className="w-full pl-9 pr-4 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all duration-150"
            onClick={() => {
              if (activePage !== 'presupuestos') {
                navigateTo('presupuestos');
              }
            }}
          />
        </div>

        {/* Quick New Budget Button */}
        {activePage !== 'nuevo-presupuesto' && (
          <Button
            variant="primary"
            size="sm"
            icon={<PlusCircle size={16} />}
            onClick={() => navigateTo('nuevo-presupuesto')}
          >
            <span className="hidden sm:inline">Nuevo Presupuesto</span>
          </Button>
        )}

        {/* User avatar badge */}
        <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-800 pl-4">
          <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700">
            <User size={16} />
          </div>
          <div className="hidden lg:block text-left">
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Admin</div>
            <div className="text-[10px] text-slate-500 font-medium leading-none">SaaS Administrator</div>
          </div>
        </div>
      </div>
    </header>
  );
};
