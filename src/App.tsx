import React from 'react';
import { Toaster } from 'react-hot-toast';
import { useBudgetStore } from './store/useBudgetStore';
import { AppLayout } from './layouts/AppLayout';
import { Dashboard } from './pages/Dashboard';
import { Presupuestos } from './pages/Presupuestos';
import { NuevoPresupuesto } from './pages/NuevoPresupuesto';
import { Clientes } from './pages/Clientes';
import { Catalogo } from './pages/Catalogo';
import { Configuracion } from './pages/Configuracion';

function App() {
  const { activePage, activePageParams } = useBudgetStore();

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard />;
      case 'presupuestos':
        return <Presupuestos />;
      case 'nuevo-presupuesto':
        return <NuevoPresupuesto budgetId={activePageParams?.budgetId} />;
      case 'clientes':
        return <Clientes />;
      case 'catalogo':
        return <Catalogo />;
      case 'configuracion':
        return <Configuracion />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#1e293b',
            color: '#f8fafc',
            border: '1px solid #334155',
            borderRadius: '12px',
            fontSize: '13px',
            fontWeight: 500,
            boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#f8fafc',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#f8fafc',
            },
          },
        }}
      />
      <AppLayout>
        {renderPage()}
      </AppLayout>
    </>
  );
}

export default App;
