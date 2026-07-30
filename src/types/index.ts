export type BudgetState = 'borrador' | 'pendiente' | 'enviado' | 'aprobado' | 'rechazado' | 'cancelado' | 'finalizado';

export type CatalogCategory =
  | 'productos'
  | 'servicios'
  | 'materiales'
  | 'mano_de_obra'
  | 'equipos'
  | 'herramientas'
  | 'alquileres'
  | 'viaticos'
  | 'transporte'
  | 'otros';

export interface Company {
  name: string;
  razonSocial: string;
  cuit: string;
  ivaCondition: string;
  ingresosBrutos: string;
  address: string;
  city: string;
  province: string;
  zipCode: string;
  country: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  instagram: string;
  facebook: string;
  linkedin: string;
  logo: string; // Base64 or URL
  signature: string; // Base64 or URL
  stamp: string; // Base64 or URL
  primaryColor: string;
  secondaryColor: string;
  pdfColor: string;
  typography: 'Inter' | 'Roboto' | 'Outfit' | 'Helvetica';
  footerText: string;
  commercialConditions: string;
  legalText: string;
  currency: string; // $, ARS, USD, EUR, etc.
  language: 'es' | 'en';
  dateFormat: string;
  numberFormat: 'es-AR' | 'en-US' | 'de-DE';
  defaultTaxPercent: number; // 21% default in Argentina
  budgetValidityDays: number;
  defaultObservations: string;
}

export interface Client {
  id: string;
  name: string;
  lastName: string;
  company: string;
  cuit: string;
  dni: string;
  address: string;
  city: string;
  province: string;
  email: string;
  phone: string;
  whatsapp: string;
  contactName: string;
  contactRole: string;
  notes: string;
  category: string;
  status: 'active' | 'inactive';
}

export interface CatalogItem {
  id: string;
  code: string;
  description: string;
  category: CatalogCategory;
  unit: string; // unidades, m², m³, kg, horas, etc.
  unitPrice: number;
  cost: number;
  notes: string;
}

export interface Watermark {
  text: string;
  image: string; // Base64 or URL
  opacity: number; // 0 to 1
  rotation: number; // degrees
  position: 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  scale: number; // 0.1 to 2
  visibility: 'both' | 'pdf' | 'preview' | 'none';
}

export interface BudgetItem {
  id: string; // uuid
  code: string;
  description: string;
  category: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  discount: number; // percentage
  iva: number; // percentage
  subtotal: number;
  notes: string;
  image?: string; // Optional product image
}

export interface BudgetRevision {
  version: number;
  date: string;
  total: number;
  items: BudgetItem[];
  modifiedBy: string;
}

export interface Budget {
  id: string;
  number: string;
  date: string;
  validityDays: number;
  state: BudgetState;
  clientId: string;
  project: string;
  description: string;
  responsible: string;
  seller: string;
  currency: string;
  discountGlobal: number; // percentage
  recargoGlobal: number; // percentage
  percepciones: number; // percentage
  retenciones: number; // percentage
  subtotal: number;
  totalIva: number;
  total: number;
  profitMargin?: number; // Internal cost profit calculations
  notes: string;
  observations: string;
  conditions: string;
  signatureRequired: boolean;
  attachments: string[]; // File names or base64
  items: BudgetItem[];
  version: number;
  revisions: BudgetRevision[];
  isFavorite: boolean;
  tags: string[];
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  budgetData: Omit<Budget, 'id' | 'number' | 'date' | 'createdAt' | 'updatedAt'>;
}

export interface AuditLog {
  id: string;
  budgetId?: string;
  action: string; // e.g. "Creación", "Edición", "Duplicado", "Cambio de Estado"
  details: string;
  date: string;
  user: string;
}
