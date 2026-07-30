import React from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  FolderHeart, 
  Settings, 
  Sun, 
  Moon,
  ChevronLeft,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { activePage, navigateTo, darkMode, toggleDarkMode, company } = useBudgetStore();
  const [collapsed, setCollapsed] = React.useState(false);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'presupuestos', label: 'Presupuestos', icon: FileText },
    { id: 'clientes', label: 'Clientes', icon: Users },
    { id: 'catalogo', label: 'Catálogo', icon: FolderHeart },
    { id: 'configuracion', label: 'Ajustes', icon: Settings },
  ];

  return (
    <aside 
      className={`hidden md:flex h-screen sticky top-0 bg-slate-900 text-slate-400 border-r border-slate-800 flex-col justify-between transition-all duration-300 z-30 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div>
        {/* Brand / Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
          {!collapsed && (
            <div className="flex items-center gap-2 font-semibold text-white tracking-wider">
              <ShieldCheck className="h-6 w-6 text-primary" />
              <span className="truncate max-w-[150px]">{company.name}</span>
            </div>
          )}
          {collapsed && (
            <ShieldCheck className="h-6 w-6 text-primary mx-auto" />
          )}
          
          <button 
            onClick={() => setCollapsed(!collapsed)}
            className="text-slate-500 hover:text-slate-300 rounded-lg p-1 hover:bg-slate-800 transition-colors"
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        {/* Menu Navigation */}
        <nav className="p-3 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id || (item.id === 'presupuestos' && activePage === 'nuevo-presupuesto');
            return (
              <button
                key={item.id}
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive 
                    ? 'bg-primary text-white font-semibold' 
                    : 'hover:bg-slate-800 hover:text-slate-200'
                }`}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={20} className={isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'} />
                {!collapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Toggler and Info */}
      <div className="p-3 border-t border-slate-800">
        <button
          onClick={toggleDarkMode}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-slate-800 hover:text-slate-200 transition-all duration-200"
        >
          {darkMode ? (
            <>
              <Sun size={20} className="text-amber-400" />
              {!collapsed && <span>Modo Claro</span>}
            </>
          ) : (
            <>
              <Moon size={20} className="text-slate-400" />
              {!collapsed && <span>Modo Oscuro</span>}
            </>
          )}
        </button>
        
        {!collapsed && (
          <div className="mt-4 px-3 py-2 text-[10px] text-slate-500 flex justify-between items-center bg-slate-950/40 rounded-lg">
            <span>SaaS Version v1.0</span>
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded font-mono uppercase">Offline OK</span>
          </div>
        )}
      </div>
    </aside>
  );
};
