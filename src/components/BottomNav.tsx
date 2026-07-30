import React from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  FolderHeart, 
  Settings 
} from 'lucide-react';

export const BottomNav: React.FC = () => {
  const { activePage, navigateTo } = useBudgetStore();

  const menuItems = [
    { id: 'dashboard', label: 'Inicio', icon: LayoutDashboard },
    { id: 'presupuestos', label: 'Historial', icon: FileText },
    { id: 'clientes', label: 'Clientes', icon: Users },
    { id: 'catalogo', label: 'Catálogo', icon: FolderHeart },
    { id: 'configuracion', label: 'Ajustes', icon: Settings },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 flex items-center justify-around px-2 pb-safe z-30 shadow-2xl">
      {menuItems.map((item) => {
        const Icon = item.icon;
        const isActive = activePage === item.id || (item.id === 'presupuestos' && activePage === 'nuevo-presupuesto');
        return (
          <button
            key={item.id}
            onClick={() => navigateTo(item.id)}
            className="flex flex-col items-center justify-center flex-1 py-1 px-2 h-full transition-all relative"
          >
            <div className={`p-1.5 rounded-xl transition-all duration-200 ${
              isActive 
                ? 'text-primary scale-110 bg-primary/10' 
                : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
            }`}>
              <Icon size={20} />
            </div>
            <span className={`text-[9px] font-medium tracking-wide mt-0.5 transition-colors ${
              isActive 
                ? 'text-primary font-bold' 
                : 'text-slate-500 dark:text-slate-400'
            }`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
