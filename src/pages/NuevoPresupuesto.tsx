import React, { useState, useCallback, useMemo } from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import type { Budget, BudgetItem } from '../types';
import { Button, Input, Select, Textarea, Card, Modal } from '../components/UI';
import { 
  Plus, Trash2, Copy, ArrowUp, ArrowDown, 
  Save, FileDown, Eye, CheckCircle2, ArrowLeft, Calculator,
  X
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import toast from 'react-hot-toast';
import { exportBudgetToPdf, generateBudgetHtml } from '../pdf/PdfGenerator';

const statusOptions = [
  { value: 'borrador', label: 'Borrador' },
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'enviado', label: 'Enviado' },
  { value: 'aprobado', label: 'Aprobado' },
  { value: 'rechazado', label: 'Rechazado' },
  { value: 'cancelado', label: 'Cancelado' },
  { value: 'finalizado', label: 'Finalizado' },
];

const emptyItem = (): BudgetItem => ({
  id: uuidv4(),
  code: '',
  description: '',
  category: '',
  unit: 'unidades',
  quantity: 1,
  unitPrice: 0,
  discount: 0,
  iva: 21,
  subtotal: 0,
  notes: '',
});

function recalcItem(item: BudgetItem): BudgetItem {
  const base = item.quantity * item.unitPrice;
  const discounted = base * (1 - item.discount / 100);
  return { ...item, subtotal: discounted };
}

function recalcTotals(
  items: BudgetItem[],
  discountGlobal: number,
  recargoGlobal: number,
  percepciones: number,
  retenciones: number
) {
  const subtotalItems = items.reduce((acc, i) => acc + i.subtotal, 0);
  const afterDiscount = subtotalItems * (1 - discountGlobal / 100);
  const afterRecargo = afterDiscount * (1 + recargoGlobal / 100);
  // IVA per item (if specified) or use default company tax
  const totalIva = items.reduce((acc, i) => {
    const base = i.quantity * i.unitPrice * (1 - i.discount / 100);
    return acc + base * (i.iva / 100);
  }, 0);
  const subtotal = afterRecargo;
  const totalPercepciones = subtotal * (percepciones / 100);
  const totalRetenciones = subtotal * (retenciones / 100);
  const total = subtotal + totalIva + totalPercepciones - totalRetenciones;
  return { subtotal, totalIva, total };
}

export const NuevoPresupuesto: React.FC<{ budgetId?: string }> = ({ budgetId }) => {
  const { 
    company, clients, catalog, addBudget, updateBudget, budgets,
    navigateTo, addTemplate, watermark
  } = useBudgetStore();

  const existingBudget = budgetId ? budgets.find(b => b.id === budgetId) : undefined;

  const [form, setForm] = useState<Omit<Budget, 'id' | 'number' | 'createdAt' | 'updatedAt' | 'version' | 'revisions'>>(() => {
    if (existingBudget) {
      return {
        date: existingBudget.date,
        validityDays: existingBudget.validityDays,
        state: existingBudget.state,
        clientId: existingBudget.clientId,
        project: existingBudget.project,
        description: existingBudget.description,
        responsible: existingBudget.responsible,
        seller: existingBudget.seller,
        currency: existingBudget.currency,
        discountGlobal: existingBudget.discountGlobal,
        recargoGlobal: existingBudget.recargoGlobal,
        percepciones: existingBudget.percepciones,
        retenciones: existingBudget.retenciones,
        subtotal: existingBudget.subtotal,
        totalIva: existingBudget.totalIva,
        total: existingBudget.total,
        notes: existingBudget.notes,
        observations: existingBudget.observations,
        conditions: existingBudget.conditions,
        signatureRequired: existingBudget.signatureRequired,
        attachments: existingBudget.attachments,
        items: existingBudget.items,
        isFavorite: existingBudget.isFavorite,
        tags: existingBudget.tags,
        internalNotes: existingBudget.internalNotes,
      };
    }
    return {
      date: new Date().toISOString().split('T')[0],
      validityDays: company.budgetValidityDays,
      state: 'borrador',
      clientId: '',
      project: '',
      description: '',
      responsible: '',
      seller: '',
      currency: company.currency,
      discountGlobal: 0,
      recargoGlobal: 0,
      percepciones: 0,
      retenciones: 0,
      subtotal: 0,
      totalIva: 0,
      total: 0,
      notes: '',
      observations: company.defaultObservations,
      conditions: company.commercialConditions,
      signatureRequired: false,
      attachments: [],
      items: [emptyItem()],
      isFavorite: false,
      tags: [],
      internalNotes: '',
    };
  });

  const [showPreview, setShowPreview] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [saving, setSaving] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [showCatalogSearch, setShowCatalogSearch] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  // Dimension Calculator state
  const [calcItemId, setCalcItemId] = useState<string | null>(null);
  const [calcType, setCalcType] = useState<'area' | 'volumen' | 'lineal' | 'multiplicador'>('area');
  const [calcWidth, setCalcWidth] = useState(0);
  const [calcHeight, setCalcHeight] = useState(0);
  const [calcDepth, setCalcDepth] = useState(0);
  const [calcCount, setCalcCount] = useState(1);
  const [calcMultiplier, setCalcMultiplier] = useState(1);
  const [calcWaste, setCalcWaste] = useState(0);

  const calcResult = useMemo(() => {
    let base = 0;
    switch (calcType) {
      case 'area':
        base = calcWidth * calcHeight * calcCount;
        break;
      case 'volumen':
        base = calcWidth * calcHeight * calcDepth * calcCount;
        break;
      case 'lineal':
        base = calcWidth * calcCount;
        break;
      case 'multiplicador':
        base = calcWidth * calcMultiplier * calcCount;
        break;
    }
    return base * (1 + calcWaste / 100);
  }, [calcType, calcWidth, calcHeight, calcDepth, calcCount, calcMultiplier, calcWaste]);

  const openCalculator = (itemId: string) => {
    setCalcItemId(itemId);
    setCalcType('area');
    setCalcWidth(0);
    setCalcHeight(0);
    setCalcDepth(0);
    setCalcCount(1);
    setCalcMultiplier(1);
    setCalcWaste(0);
  };

  const applyCalculator = () => {
    if (calcItemId && calcResult > 0) {
      updateItem(calcItemId, 'quantity', parseFloat(calcResult.toFixed(4)));
      setCalcItemId(null);
      toast.success(`Cantidad actualizada: ${calcResult.toFixed(4)}`);
    }
  };

  // Calculate totals in real-time
  const calcTotals = useCallback((items: BudgetItem[], discGlobal: number, recargo: number, perc: number, ret: number) => {
    return recalcTotals(items, discGlobal, recargo, perc, ret);
  }, []);

  const updateItem = (id: string, field: keyof BudgetItem, value: any) => {
    setForm(prev => {
      const newItems = prev.items.map(item => {
        if (item.id !== id) return item;
        const updated = { ...item, [field]: value };
        return recalcItem(updated);
      });
      const totals = calcTotals(newItems, prev.discountGlobal, prev.recargoGlobal, prev.percepciones, prev.retenciones);
      return { ...prev, items: newItems, ...totals };
    });
  };

  const addItem = () => {
    setForm(prev => {
      const newItems = [...prev.items, emptyItem()];
      const totals = calcTotals(newItems, prev.discountGlobal, prev.recargoGlobal, prev.percepciones, prev.retenciones);
      return { ...prev, items: newItems, ...totals };
    });
  };

  const removeItem = (id: string) => {
    setForm(prev => {
      if (prev.items.length === 1) {
        toast.error('El presupuesto debe tener al menos 1 ítem');
        return prev;
      }
      const newItems = prev.items.filter(i => i.id !== id);
      const totals = calcTotals(newItems, prev.discountGlobal, prev.recargoGlobal, prev.percepciones, prev.retenciones);
      return { ...prev, items: newItems, ...totals };
    });
  };

  const duplicateItem = (id: string) => {
    setForm(prev => {
      const itemToDupe = prev.items.find(i => i.id === id);
      if (!itemToDupe) return prev;
      const dupedItem = { ...itemToDupe, id: uuidv4() };
      const idx = prev.items.findIndex(i => i.id === id);
      const newItems = [...prev.items.slice(0, idx + 1), dupedItem, ...prev.items.slice(idx + 1)];
      const totals = calcTotals(newItems, prev.discountGlobal, prev.recargoGlobal, prev.percepciones, prev.retenciones);
      return { ...prev, items: newItems, ...totals };
    });
  };

  const moveItem = (id: string, dir: 'up' | 'down') => {
    setForm(prev => {
      const idx = prev.items.findIndex(i => i.id === id);
      if ((dir === 'up' && idx === 0) || (dir === 'down' && idx === prev.items.length - 1)) return prev;
      const newItems = [...prev.items];
      const swapWith = dir === 'up' ? idx - 1 : idx + 1;
      [newItems[idx], newItems[swapWith]] = [newItems[swapWith], newItems[idx]];
      return { ...prev, items: newItems };
    });
  };

  const applyGlobal = (field: 'discountGlobal' | 'recargoGlobal' | 'percepciones' | 'retenciones', value: number) => {
    setForm(prev => {
      const newForm = { ...prev, [field]: value };
      const totals = calcTotals(newForm.items, newForm.discountGlobal, newForm.recargoGlobal, newForm.percepciones, newForm.retenciones);
      return { ...newForm, ...totals };
    });
  };

  const applyFromCatalog = (itemId: string, catItem: typeof catalog[0]) => {
    setForm(prev => {
      const newItems = prev.items.map(i => {
        if (i.id !== itemId) return i;
        const updated: BudgetItem = {
          ...i,
          code: catItem.code,
          description: catItem.description,
          unit: catItem.unit,
          unitPrice: catItem.unitPrice,
          iva: company.defaultTaxPercent,
        };
        return recalcItem(updated);
      });
      const totals = calcTotals(newItems, prev.discountGlobal, prev.recargoGlobal, prev.percepciones, prev.retenciones);
      return { ...prev, items: newItems, ...totals };
    });
    setShowCatalogSearch(null);
    setCatalogSearch('');
  };

  const handleSave = async () => {
    if (!form.clientId) { toast.error('Selecciona un cliente'); return; }
    if (form.items.length === 0) { toast.error('Agrega al menos un ítem'); return; }
    setSaving(true);
    try {
      if (existingBudget) {
        updateBudget({ ...existingBudget, ...form, updatedAt: new Date().toISOString() });
        toast.success('Presupuesto actualizado correctamente');
      } else {
        const id = addBudget(form);
        toast.success('¡Presupuesto guardado exitosamente!');
        navigateTo('ver-presupuesto', { budgetId: id });
        return;
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePreview = () => {
    const client = clients.find(c => c.id === form.clientId);
    const budget: Budget = {
      ...form,
      id: existingBudget?.id || 'PREV',
      number: existingBudget?.number || 'PR-PREVIEW',
      version: 1,
      revisions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const html = generateBudgetHtml(
      budget, company, watermark,
      client ? `${client.name} ${client.lastName}` : 'Cliente',
      client?.company || '',
      client?.cuit || '',
      `${client?.address || ''}, ${client?.city || ''}`
    );
    setPreviewHtml(html);
    setShowPreview(true);
  };

  const handleDownloadPdf = async () => {
    if (!form.clientId) { toast.error('Selecciona un cliente'); return; }
    const client = clients.find(c => c.id === form.clientId);
    const budget: Budget = {
      ...form,
      id: existingBudget?.id || 'GEN',
      number: existingBudget?.number || 'PR-TEMP',
      version: 1,
      revisions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    toast.loading('Generando PDF...');
    try {
      await exportBudgetToPdf(
        budget, company, watermark,
        client ? `${client.name} ${client.lastName}` : 'Cliente',
        client?.company || '',
        client?.cuit || '',
        `${client?.address || ''}, ${client?.city || ''}`
      );
      toast.dismiss();
      toast.success('PDF descargado exitosamente');
    } catch (e) {
      toast.dismiss();
      toast.error('Error al generar el PDF');
    }
  };

  const handleSaveAsTemplate = () => {
    if (!templateName.trim()) { toast.error('Ingresa un nombre para la plantilla'); return; }
    const budget: Budget = {
      ...form,
      id: existingBudget?.id || 'TPL',
      number: existingBudget?.number || 'PR-TPL',
      version: 1, revisions: [],
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    };
    addTemplate(templateName, '', budget);
    toast.success('Plantilla guardada correctamente');
    setShowTemplateModal(false);
    setTemplateName('');
  };

  const filteredCatalog = catalog.filter(c =>
    c.code.toLowerCase().includes(catalogSearch.toLowerCase()) ||
    c.description.toLowerCase().includes(catalogSearch.toLowerCase())
  );

  const clientOptions = [
    { value: '', label: '— Seleccionar cliente —' },
    ...clients.filter(c => c.status === 'active').map(c => ({
      value: c.id,
      label: `${c.name} ${c.lastName}${c.company ? ` (${c.company})` : ''}`
    }))
  ];

  const selectedClient = clients.find(c => c.id === form.clientId);

  return (
    <div className="space-y-6 max-w-300">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigateTo('presupuestos')} className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {existingBudget ? `Editar ${existingBudget.number}` : 'Nuevo Presupuesto'}
            </h2>
            <p className="text-xs text-slate-500">Complete los datos y agregue los ítems del presupuesto</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" icon={<Eye size={15} />} onClick={handlePreview}>Vista Previa</Button>
          <Button variant="ghost" size="sm" icon={<Save size={15} />} onClick={() => setShowTemplateModal(true)}>Guardar Plantilla</Button>
          <Button variant="outline" size="sm" icon={<FileDown size={15} />} onClick={handleDownloadPdf}>Descargar PDF</Button>
          <Button variant="primary" size="sm" icon={<CheckCircle2 size={15} />} loading={saving} onClick={handleSave}>
            {existingBudget ? 'Actualizar' : 'Guardar Presupuesto'}
          </Button>
        </div>
      </div>

      {/* Form main container */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Column - Items */}
        <div className="lg:col-span-2 space-y-6">
          {/* Header Fields */}
          <Card className="border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 dark:border-slate-800 pb-3">
              Información General
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Cliente *"
                value={form.clientId}
                options={clientOptions}
                onChange={(e: any) => setForm(p => ({ ...p, clientId: e.target.value }))}
              />
              <Input
                label="Proyecto / Referencia"
                placeholder="Nombre del proyecto u obra..."
                value={form.project}
                onChange={(e) => setForm(p => ({ ...p, project: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Input label="Fecha" type="date" value={form.date} onChange={(e) => setForm(p => ({ ...p, date: e.target.value }))} />
              <Input label="Validez (días)" type="number" value={form.validityDays} onChange={(e) => setForm(p => ({ ...p, validityDays: parseInt(e.target.value) || 15 }))} />
              <Select
                label="Estado"
                value={form.state}
                options={statusOptions}
                onChange={(e: any) => setForm(p => ({ ...p, state: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Responsable / Vendedor" placeholder="Nombre del responsable" value={form.responsible} onChange={(e) => setForm(p => ({ ...p, responsible: e.target.value }))} />
              <Input label="Descripción del Trabajo" placeholder="Breve descripción..." value={form.description} onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))} />
            </div>
          </Card>

          {/* Items Table */}
          <Card className="border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Ítems del Presupuesto</h3>
              <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={addItem}>
                Agregar Ítem
              </Button>
            </div>

            <div className="space-y-3">
              {form.items.map((item, idx) => (
                <div key={item.id} className="bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                  {/* Item top row: code + description */}
                  <div className="flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div className="relative">
                        <input
                          value={item.code}
                          placeholder="Código"
                          onChange={(e) => updateItem(item.id, 'code', e.target.value)}
                          onFocus={() => setShowCatalogSearch(item.id)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-primary/30 font-mono"
                        />
                        {/* Catalog Dropdown */}
                        {showCatalogSearch === item.id && catalog.length > 0 && (
                          <div className="absolute top-full left-0 z-50 mt-1 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden max-h-56 overflow-y-auto">
                            <div className="p-2 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900">
                              <input
                                placeholder="Buscar en catálogo..."
                                value={catalogSearch}
                                onChange={(e) => setCatalogSearch(e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus:outline-none"
                                autoFocus
                              />
                            </div>
                            {filteredCatalog.slice(0, 8).map(c => (
                              <button
                                key={c.id}
                                onClick={() => applyFromCatalog(item.id, c)}
                                className="w-full text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                              >
                                <div className="text-[11px] font-mono font-bold text-primary">{c.code}</div>
                                <div className="text-xs text-slate-600 dark:text-slate-300 truncate">{c.description}</div>
                                <div className="text-[10px] text-slate-400">{c.unit} — ${c.unitPrice.toLocaleString()}</div>
                              </button>
                            ))}
                            {filteredCatalog.length === 0 && (
                              <div className="px-3 py-3 text-xs text-slate-400 text-center">Sin resultados</div>
                            )}
                            <button
                              onClick={() => setShowCatalogSearch(null)}
                              className="w-full py-2 text-[11px] text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 border-t border-slate-100 dark:border-slate-800 font-medium flex items-center justify-center gap-1"
                            >
                              <X size={12} /> Cerrar
                            </button>
                          </div>
                        )}
                      </div>
                      <input
                        value={item.description}
                        placeholder="Descripción del ítem..."
                        onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                        className="md:col-span-3 w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-primary/30"
                      />
                    </div>
                  </div>

                  {/* Item numbers row */}
                  <div className="ml-11 grid grid-cols-2 md:grid-cols-6 gap-3">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Cantidad</label>
                      <div className="flex gap-1">
                        <input
                          type="number" step="0.01" value={item.quantity}
                          onChange={(e) => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-primary/30 text-right font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => openCalculator(item.id)}
                          className="p-1.5 text-slate-400 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors border border-slate-200 dark:border-slate-800 shrink-0"
                          title="Calculador de dimensiones (m², m³, lineal)"
                        >
                          <Calculator size={14} />
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Unidad</label>
                      <input
                        value={item.unit}
                        onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-primary/30"
                        placeholder="unid."
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">P. Unitario</label>
                      <input
                        type="number" step="0.01" value={item.unitPrice}
                        onChange={(e) => updateItem(item.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-primary/30 text-right font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Desc. %</label>
                      <input
                        type="number" step="0.1" value={item.discount} min={0} max={100}
                        onChange={(e) => updateItem(item.id, 'discount', parseFloat(e.target.value) || 0)}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-primary/30 text-right font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">IVA %</label>
                      <input
                        type="number" step="0.1" value={item.iva}
                        onChange={(e) => updateItem(item.id, 'iva', parseFloat(e.target.value) || 0)}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-primary/30 text-right font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Subtotal</label>
                      <div className="w-full px-2 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-slate-900 text-right font-mono font-bold text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800">
                        {company.currency} {item.subtotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>

                  {/* Item action buttons */}
                  <div className="ml-11 flex flex-col sm:flex-row sm:items-center gap-2 pt-1 border-t border-slate-200/50 dark:border-slate-800/50">
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => moveItem(item.id, 'up')} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded" title="Subir">
                        <ArrowUp size={13} />
                      </button>
                      <button onClick={() => moveItem(item.id, 'down')} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded" title="Bajar">
                        <ArrowDown size={13} />
                      </button>
                      <button onClick={() => duplicateItem(item.id)} className="p-1 text-slate-400 hover:text-primary hover:bg-primary/10 rounded" title="Duplicar">
                        <Copy size={13} />
                      </button>
                      <button onClick={() => removeItem(item.id)} className="p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 rounded" title="Eliminar">
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      value={item.notes}
                      placeholder="Nota/comentario del ítem (opcional)..."
                      onChange={(e) => updateItem(item.id, 'notes', e.target.value)}
                      className="w-full sm:flex-1 px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none text-slate-500 dark:text-slate-400 italic"
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={addItem}
              className="mt-4 w-full border-2 border-dashed border-slate-200 dark:border-slate-800 py-3 rounded-xl text-xs font-semibold text-slate-400 hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all flex items-center justify-center gap-2"
            >
              <Plus size={14} /> Agregar otro ítem
            </button>
          </Card>

          {/* Observations & Conditions */}
          <Card className="border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 dark:border-slate-800 pb-3">
              Observaciones y Condiciones
            </h3>
            <Textarea
              label="Observaciones del Presupuesto"
              value={form.observations}
              onChange={(e) => setForm(p => ({ ...p, observations: e.target.value }))}
              rows={3}
            />
            <Textarea
              label="Condiciones Comerciales"
              value={form.conditions}
              onChange={(e) => setForm(p => ({ ...p, conditions: e.target.value }))}
              rows={3}
            />
            <Textarea
              label="Notas Internas (no aparecen en el PDF)"
              value={form.internalNotes}
              onChange={(e) => setForm(p => ({ ...p, internalNotes: e.target.value }))}
              rows={2}
            />
          </Card>
        </div>

        {/* Sidebar Column - Totals */}
        <div className="space-y-6">
          {/* Client Info Card */}
          {selectedClient && (
            <Card className="border-slate-200 dark:border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Cliente Seleccionado</h4>
              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                <div className="font-bold text-sm text-slate-900 dark:text-white">{selectedClient.name} {selectedClient.lastName}</div>
                {selectedClient.company && <div className="text-slate-500">{selectedClient.company}</div>}
                {selectedClient.email && <div>{selectedClient.email}</div>}
                {selectedClient.phone && <div>{selectedClient.phone}</div>}
                {selectedClient.cuit && <div className="font-mono">CUIT: {selectedClient.cuit}</div>}
              </div>
            </Card>
          )}

          {/* Discount / Recargo */}
          <Card className="border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Ajustes Globales</h4>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Descuento Global %"
                type="number" step="0.1" min={0} max={100}
                value={form.discountGlobal}
                onChange={(e) => applyGlobal('discountGlobal', parseFloat(e.target.value) || 0)}
              />
              <Input
                label="Recargo Global %"
                type="number" step="0.1" min={0} max={100}
                value={form.recargoGlobal}
                onChange={(e) => applyGlobal('recargoGlobal', parseFloat(e.target.value) || 0)}
              />
              <Input
                label="Percepciones %"
                type="number" step="0.1" min={0}
                value={form.percepciones}
                onChange={(e) => applyGlobal('percepciones', parseFloat(e.target.value) || 0)}
              />
              <Input
                label="Retenciones %"
                type="number" step="0.1" min={0}
                value={form.retenciones}
                onChange={(e) => applyGlobal('retenciones', parseFloat(e.target.value) || 0)}
              />
            </div>
          </Card>

          {/* Totals Summary */}
          <Card className="border-slate-200 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-2">
              <Calculator size={14} className="text-primary" />
              Resumen de Totales
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Subtotal Neto:</span>
                <span className="font-mono">{company.currency} {form.subtotal.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
              </div>
              {form.discountGlobal > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Desc. Global ({form.discountGlobal}%):</span>
                  <span className="font-mono">-{company.currency} {(form.subtotal * form.discountGlobal / 100).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                </div>
              )}
              {form.recargoGlobal > 0 && (
                <div className="flex justify-between text-amber-600 dark:text-amber-400">
                  <span>Recargo ({form.recargoGlobal}%):</span>
                  <span className="font-mono">+{company.currency} {(form.subtotal * form.recargoGlobal / 100).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>IVA ({company.defaultTaxPercent}%):</span>
                <span className="font-mono">{company.currency} {form.totalIva.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
              </div>
              {form.percepciones > 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>Percepciones ({form.percepciones}%):</span>
                  <span className="font-mono">{company.currency} {(form.total * form.percepciones / 100).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                </div>
              )}
              {form.retenciones > 0 && (
                <div className="flex justify-between text-rose-500">
                  <span>Retenciones ({form.retenciones}%):</span>
                  <span className="font-mono">-{company.currency} {(form.total * form.retenciones / 100).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                </div>
              )}
              <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <span className="font-bold text-base text-slate-900 dark:text-white">TOTAL:</span>
                <span className="font-mono font-black text-lg text-primary">
                  {company.currency} {form.total.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* PDF Preview Modal */}
      <Modal
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        title={`Vista Previa PDF — ${form.project || 'Presupuesto'}`}
        size="xl"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowPreview(false)}>Cerrar</Button>
            <Button variant="primary" size="sm" icon={<FileDown size={14} />} onClick={() => { setShowPreview(false); handleDownloadPdf(); }}>
              Descargar PDF
            </Button>
          </>
        }
      >
        <div className="overflow-auto">
          <div className="scale-75 origin-top-left" style={{ width: '133%' }}>
            <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
          </div>
        </div>
      </Modal>

      {/* Save as Template Modal */}
      <Modal
        isOpen={showTemplateModal}
        onClose={() => setShowTemplateModal(false)}
        title="Guardar como Plantilla"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowTemplateModal(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" onClick={handleSaveAsTemplate}>Guardar Plantilla</Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-500">Guarda este presupuesto como plantilla reutilizable para futuros proyectos.</p>
          <Input
            label="Nombre de la Plantilla"
            placeholder="Ej: Presupuesto Instalación Eléctrica"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
          />
        </div>
      </Modal>

      {/* Dimension Calculator Modal */}
      <Modal
        isOpen={calcItemId !== null}
        onClose={() => setCalcItemId(null)}
        title="Calculador de Dimensiones"
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCalcItemId(null)}>Cancelar</Button>
            <Button variant="primary" size="sm" icon={<Calculator size={14} />} onClick={applyCalculator} disabled={calcResult <= 0}>
              Aplicar ({calcResult.toFixed(4)})
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          {/* Calculation Type Selector */}
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Tipo de Cálculo</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { value: 'area' as const, label: 'Área (m²)', emoji: '📐' },
                { value: 'volumen' as const, label: 'Volumen (m³)', emoji: '📦' },
                { value: 'lineal' as const, label: 'Lineal (m)', emoji: '📏' },
                { value: 'multiplicador' as const, label: 'Multiplicador', emoji: '✖️' },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setCalcType(opt.value)}
                  className={`p-2.5 rounded-xl border text-xs font-medium text-center transition-all ${
                    calcType === opt.value
                      ? 'bg-primary/10 border-primary text-primary ring-1 ring-primary/30 scale-[1.02]'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="text-lg mb-0.5">{opt.emoji}</div>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dimension Inputs */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                {calcType === 'lineal' ? 'Largo (m)' : calcType === 'multiplicador' ? 'Medida Base' : 'Ancho (m)'}
              </label>
              <input
                type="number" step="0.01" value={calcWidth || ''}
                onChange={(e) => setCalcWidth(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-primary/30 text-right font-mono"
                placeholder="0.00"
              />
            </div>

            {(calcType === 'area' || calcType === 'volumen') && (
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  {calcType === 'area' ? 'Alto/Largo (m)' : 'Alto (m)'}
                </label>
                <input
                  type="number" step="0.01" value={calcHeight || ''}
                  onChange={(e) => setCalcHeight(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-primary/30 text-right font-mono"
                  placeholder="0.00"
                />
              </div>
            )}

            {calcType === 'volumen' && (
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Profundidad (m)</label>
                <input
                  type="number" step="0.01" value={calcDepth || ''}
                  onChange={(e) => setCalcDepth(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-primary/30 text-right font-mono"
                  placeholder="0.00"
                />
              </div>
            )}

            {calcType === 'multiplicador' && (
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Factor / Escala</label>
                <input
                  type="number" step="0.01" value={calcMultiplier || ''}
                  onChange={(e) => setCalcMultiplier(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-primary/30 text-right font-mono"
                  placeholder="1.00"
                />
              </div>
            )}

            <div>
              <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Piezas / Repeticiones</label>
              <input
                type="number" step="1" min="1" value={calcCount || ''}
                onChange={(e) => setCalcCount(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-primary/30 text-right font-mono"
                placeholder="1"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Desperdicio / Merma %</label>
              <input
                type="number" step="0.5" min="0" value={calcWaste || ''}
                onChange={(e) => setCalcWaste(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-primary/30 text-right font-mono"
                placeholder="0"
              />
            </div>
          </div>

          {/* Result Preview */}
          <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Resultado</div>
                <div className="text-sm text-slate-500 mt-1">
                  {calcType === 'area' && `${calcWidth} × ${calcHeight} × ${calcCount} pza`}
                  {calcType === 'volumen' && `${calcWidth} × ${calcHeight} × ${calcDepth} × ${calcCount} pza`}
                  {calcType === 'lineal' && `${calcWidth} m × ${calcCount} pza`}
                  {calcType === 'multiplicador' && `${calcWidth} × ${calcMultiplier} × ${calcCount} pza`}
                  {calcWaste > 0 && ` + ${calcWaste}% merma`}
                </div>
              </div>
              <div className="text-2xl font-bold font-mono text-primary">
                {calcResult.toFixed(4)}
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
