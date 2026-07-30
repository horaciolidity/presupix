import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { 
  Company, 
  Client, 
  CatalogItem, 
  Watermark, 
  Budget, 
  Template, 
  AuditLog, 
  BudgetState 
} from '../types';
import { v4 as uuidv4 } from 'uuid';

interface BudgetStore {
  company: Company;
  clients: Client[];
  catalog: CatalogItem[];
  budgets: Budget[];
  watermark: Watermark;
  templates: Template[];
  auditLogs: AuditLog[];
  rubros: string[];
  darkMode: boolean;
  activePage: string;
  activePageParams: any;
  navigateTo: (page: string, params?: any) => void;
  
  // Actions
  setCompany: (company: Partial<Company>) => void;
  toggleDarkMode: () => void;
  
  // Clients
  addClient: (client: Omit<Client, 'id'>) => void;
  updateClient: (client: Client) => void;
  deleteClient: (id: string) => void;
  
  // Catalog
  addCatalogItem: (item: Omit<CatalogItem, 'id'>) => void;
  updateCatalogItem: (item: CatalogItem) => void;
  deleteCatalogItem: (id: string) => void;
  
  // Budgets
  addBudget: (budget: Omit<Budget, 'id' | 'number' | 'createdAt' | 'updatedAt' | 'version' | 'revisions'>) => string;
  updateBudget: (budget: Budget) => void;
  deleteBudget: (id: string) => void;
  duplicateBudget: (id: string) => void;
  updateBudgetStatus: (id: string, status: BudgetState, user?: string) => void;
  saveBudgetRevision: (id: string, modifiedBy: string) => void;
  
  // Watermark
  setWatermark: (watermark: Partial<Watermark>) => void;
  
  // Templates
  addTemplate: (name: string, description: string, budget: Budget) => void;
  deleteTemplate: (id: string) => void;
  
  // Rubros
  addRubro: (rubro: string) => void;
  deleteRubro: (rubro: string) => void;
  
  // Logs
  addAuditLog: (budgetId: string | undefined, action: string, details: string, user?: string) => void;
  
  // Backup / Recovery
  importBackup: (backupJson: string) => { success: boolean; error?: string };
  resetAllData: () => void;
}

const defaultCompany: Company = {
  name: 'Empresa Demo S.A.',
  razonSocial: 'Empresa Demo Sociedad Anónima',
  cuit: '30-12345678-9',
  ivaCondition: 'Responsable Inscripto',
  ingresosBrutos: '901-123456-7',
  address: 'Av. Corrientes 1234, Piso 5',
  city: 'Ciudad Autónoma de Buenos Aires',
  province: 'CABA',
  zipCode: 'C1043AAN',
  country: 'Argentina',
  phone: '+54 11 4321-8765',
  whatsapp: '+54 9 11 5555-5555',
  email: 'contacto@empresademo.com',
  website: 'www.empresademo.com',
  instagram: 'empresademo',
  facebook: 'empresademo.ok',
  linkedin: 'empresa-demo',
  logo: '',
  signature: '',
  stamp: '',
  primaryColor: '#4f46e5', // Indigo
  secondaryColor: '#06b6d4', // Cyan
  pdfColor: '#1e293b', // Slate-800
  typography: 'Inter',
  footerText: 'Gracias por confiar en nosotros. El presupuesto es válido por los días indicados.',
  commercialConditions: 'Forma de pago: 50% de anticipo, saldo contra entrega o finalización del servicio.',
  legalText: 'Los precios expresados en este presupuesto no incluyen IVA a menos que se especifique lo contrario. Precios sujetos a modificación sin previo aviso.',
  currency: '$',
  language: 'es',
  dateFormat: 'DD/MM/YYYY',
  numberFormat: 'es-AR',
  defaultTaxPercent: 21,
  budgetValidityDays: 15,
  defaultObservations: 'El plazo de entrega estimado es de 10 a 15 días hábiles a partir de la firma del contrato y acreditación del anticipo.'
};

const defaultWatermark: Watermark = {
  text: 'PRESUPUESTO',
  image: '',
  opacity: 0.08,
  rotation: 45,
  position: 'center',
  scale: 1,
  visibility: 'pdf'
};

const initialRubros = [
  'Construcción', 'Plomería', 'Electricidad', 'Carpintería', 'Metalúrgica', 
  'Mecánica', 'Pintura', 'Arquitectura', 'Ingeniería', 'Servicios', 
  'Consultoría', 'Marketing', 'Software', 'Diseño', 'Automotor'
];

export const useBudgetStore = create<BudgetStore>()(
  persist(
    (set, get) => ({
      company: defaultCompany,
      clients: [],
      catalog: [],
      budgets: [],
      watermark: defaultWatermark,
      templates: [],
      auditLogs: [],
      rubros: initialRubros,
      darkMode: false,
      activePage: 'dashboard',
      activePageParams: null,
      
      navigateTo: (page, params = null) => set({ activePage: page, activePageParams: params }),
      
      setCompany: (company) => set((state) => {
        const updated = { ...state.company, ...company };
        // Apply color theme dynamically
        document.documentElement.style.setProperty('--primary-color', updated.primaryColor);
        document.documentElement.style.setProperty('--secondary-color', updated.secondaryColor);
        return { company: updated };
      }),
      
      toggleDarkMode: () => set((state) => {
        const nextMode = !state.darkMode;
        if (nextMode) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
        return { darkMode: nextMode };
      }),
      
      // Clients CRUD
      addClient: (client) => set((state) => {
        const newClient: Client = {
          ...client,
          id: uuidv4()
        };
        const updatedClients = [...state.clients, newClient];
        get().addAuditLog(undefined, 'Cliente', `Cliente creado: ${client.name} ${client.lastName}`);
        return { clients: updatedClients };
      }),
      
      updateClient: (client) => set((state) => {
        const updatedClients = state.clients.map((c) => c.id === client.id ? client : c);
        get().addAuditLog(undefined, 'Cliente', `Cliente actualizado: ${client.name} ${client.lastName}`);
        return { clients: updatedClients };
      }),
      
      deleteClient: (id) => set((state) => {
        const client = state.clients.find((c) => c.id === id);
        const name = client ? `${client.name} ${client.lastName}` : id;
        get().addAuditLog(undefined, 'Cliente', `Cliente eliminado: ${name}`);
        return { clients: state.clients.filter((c) => c.id !== id) };
      }),
      
      // Catalog CRUD
      addCatalogItem: (item) => set((state) => {
        const newItem: CatalogItem = {
          ...item,
          id: uuidv4()
        };
        const updatedCatalog = [...state.catalog, newItem];
        get().addAuditLog(undefined, 'Catálogo', `Ítem agregado: ${item.code} - ${item.description}`);
        return { catalog: updatedCatalog };
      }),
      
      updateCatalogItem: (item) => set((state) => {
        const updatedCatalog = state.catalog.map((i) => i.id === item.id ? item : i);
        get().addAuditLog(undefined, 'Catálogo', `Ítem actualizado: ${item.code}`);
        return { catalog: updatedCatalog };
      }),
      
      deleteCatalogItem: (id) => set((state) => {
        const item = state.catalog.find((i) => i.id === id);
        const code = item ? item.code : id;
        get().addAuditLog(undefined, 'Catálogo', `Ítem eliminado: ${code}`);
        return { catalog: state.catalog.filter((i) => i.id !== id) };
      }),
      
      // Budgets CRUD
      addBudget: (budgetData) => {
        const id = uuidv4();
        const dateObj = new Date();
        const year = dateObj.getFullYear();
        
        // Auto-increment budget number
        const budgets = get().budgets;
        const currentYearBudgets = budgets.filter((b) => b.createdAt.startsWith(year.toString()));
        const nextSeqNum = currentYearBudgets.length + 1;
        const number = `PR-${year}-${nextSeqNum.toString().padStart(4, '0')}`;
        
        const newBudget: Budget = {
          ...budgetData,
          id,
          number,
          version: 1,
          revisions: [],
          isFavorite: false,
          createdAt: dateObj.toISOString(),
          updatedAt: dateObj.toISOString()
        };
        
        set((state) => ({ budgets: [newBudget, ...state.budgets] }));
        get().addAuditLog(id, 'Creación', `Presupuesto creado con número ${number}`);
        return id;
      },
      
      updateBudget: (budget) => set((state) => {
        const updatedBudgets = state.budgets.map((b) => {
          if (b.id === budget.id) {
            return {
              ...budget,
              updatedAt: new Date().toISOString()
            };
          }
          return b;
        });
        get().addAuditLog(budget.id, 'Edición', `Presupuesto ${budget.number} actualizado`);
        return { budgets: updatedBudgets };
      }),
      
      deleteBudget: (id) => set((state) => {
        const budget = state.budgets.find((b) => b.id === id);
        const num = budget ? budget.number : id;
        get().addAuditLog(undefined, 'Eliminar', `Presupuesto eliminado: ${num}`);
        return { budgets: state.budgets.filter((b) => b.id !== id) };
      }),
      
      duplicateBudget: (id) => {
        const budget = get().budgets.find((b) => b.id === id);
        if (!budget) return;
        
        const dateObj = new Date();
        const year = dateObj.getFullYear();
        const currentYearBudgets = get().budgets.filter((b) => b.createdAt.startsWith(year.toString()));
        const nextSeqNum = currentYearBudgets.length + 1;
        const number = `PR-${year}-${nextSeqNum.toString().padStart(4, '0')}`;
        
        const duplicated: Budget = {
          ...budget,
          id: uuidv4(),
          number,
          state: 'borrador',
          version: 1,
          revisions: [],
          isFavorite: false,
          createdAt: dateObj.toISOString(),
          updatedAt: dateObj.toISOString()
        };
        
        set((state) => ({ budgets: [duplicated, ...state.budgets] }));
        get().addAuditLog(duplicated.id, 'Duplicado', `Presupuesto duplicado de ${budget.number} a ${number}`);
      },
      
      updateBudgetStatus: (id, status, user) => set((state) => {
        const updatedBudgets = state.budgets.map((b) => {
          if (b.id === id) {
            return {
              ...b,
              state: status,
              updatedAt: new Date().toISOString()
            };
          }
          return b;
        });
        const budget = state.budgets.find((b) => b.id === id);
        get().addAuditLog(id, 'Cambio de estado', `Estado cambiado a: ${status.toUpperCase()} para presupuesto ${budget?.number || id}`, user);
        return { budgets: updatedBudgets };
      }),
      
      saveBudgetRevision: (id, modifiedBy) => set((state) => {
        const budget = state.budgets.find((b) => b.id === id);
        if (!budget) return {};
        
        const newRevision = {
          version: budget.version,
          date: new Date().toISOString(),
          total: budget.total,
          items: JSON.parse(JSON.stringify(budget.items)),
          modifiedBy
        };
        
        const updatedBudgets = state.budgets.map((b) => {
          if (b.id === id) {
            return {
              ...b,
              version: b.version + 1,
              revisions: [newRevision, ...b.revisions]
            };
          }
          return b;
        });
        
        get().addAuditLog(id, 'Versión', `Nueva versión guardada v${budget.version + 1} por ${modifiedBy}`);
        return { budgets: updatedBudgets };
      }),
      
      // Watermark Config
      setWatermark: (watermark) => set((state) => ({
        watermark: { ...state.watermark, ...watermark }
      })),
      
      // Templates CRUD
      addTemplate: (name, description, budget) => set((state) => {
        const budgetData = JSON.parse(JSON.stringify(budget));
        delete budgetData.id;
        delete budgetData.number;
        delete budgetData.date;
        delete budgetData.createdAt;
        delete budgetData.updatedAt;
        
        const newTemplate: Template = {
          id: uuidv4(),
          name,
          description,
          budgetData
        };
        
        get().addAuditLog(undefined, 'Plantilla', `Plantilla creada: ${name}`);
        return { templates: [...state.templates, newTemplate] };
      }),
      
      deleteTemplate: (id) => set((state) => {
        const template = state.templates.find((t) => t.id === id);
        get().addAuditLog(undefined, 'Plantilla', `Plantilla eliminada: ${template?.name || id}`);
        return { templates: state.templates.filter((t) => t.id !== id) };
      }),
      
      // Rubros
      addRubro: (rubro) => set((state) => {
        if (state.rubros.includes(rubro)) return {};
        get().addAuditLog(undefined, 'Rubro', `Rubro agregado: ${rubro}`);
        return { rubros: [...state.rubros, rubro] };
      }),
      
      deleteRubro: (rubro) => set((state) => {
        get().addAuditLog(undefined, 'Rubro', `Rubro eliminado: ${rubro}`);
        return { rubros: state.rubros.filter((r) => r !== rubro) };
      }),
      
      // Audit Logs
      addAuditLog: (budgetId, action, details, user = 'Usuario Administrador') => set((state) => {
        const log: AuditLog = {
          id: uuidv4(),
          budgetId,
          action,
          details,
          date: new Date().toISOString(),
          user
        };
        return { auditLogs: [log, ...state.auditLogs].slice(0, 1000) }; // Keep last 1000 logs
      }),
      
      // Backup utilities
      importBackup: (backupJson) => {
        try {
          const parsed = JSON.parse(backupJson);
          if (!parsed.company || !Array.isArray(parsed.clients) || !Array.isArray(parsed.budgets)) {
            return { success: false, error: 'Formato de backup inválido. Faltan propiedades obligatorias.' };
          }
          
          set({
            company: parsed.company,
            clients: parsed.clients,
            catalog: parsed.catalog || [],
            budgets: parsed.budgets,
            watermark: parsed.watermark || defaultWatermark,
            templates: parsed.templates || [],
            auditLogs: parsed.auditLogs || [],
            rubros: parsed.rubros || initialRubros,
            darkMode: parsed.darkMode || false
          });
          
          // Apply primary color from imported company
          if (parsed.company.primaryColor) {
            document.documentElement.style.setProperty('--primary-color', parsed.company.primaryColor);
            document.documentElement.style.setProperty('--secondary-color', parsed.company.secondaryColor);
          }
          
          get().addAuditLog(undefined, 'Backup', 'Importación de copia de seguridad exitosa');
          return { success: true };
        } catch (e: any) {
          return { success: false, error: e.message || 'Error al procesar el archivo JSON' };
        }
      },
      
      resetAllData: () => {
        set({
          company: defaultCompany,
          clients: [],
          catalog: [],
          budgets: [],
          watermark: defaultWatermark,
          templates: [],
          auditLogs: [],
          rubros: initialRubros,
          darkMode: false
        });
        document.documentElement.style.setProperty('--primary-color', defaultCompany.primaryColor);
        document.documentElement.style.setProperty('--secondary-color', defaultCompany.secondaryColor);
        get().addAuditLog(undefined, 'Reset', 'Base de datos restablecida a los valores predeterminados');
      }
    }),
    {
      name: 'creador_presupuestos_storage',
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Apply colors when hydrated
          document.documentElement.style.setProperty('--primary-color', state.company.primaryColor);
          document.documentElement.style.setProperty('--secondary-color', state.company.secondaryColor);
          if (state.darkMode) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }
      }
    }
  )
);
