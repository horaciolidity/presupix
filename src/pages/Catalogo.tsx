import React, { useState, useMemo } from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import type { CatalogItem, CatalogCategory } from '../types';
import { Button, Input, Select, Textarea, Modal, Card } from '../components/UI';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  FolderHeart, 
  Tag, 
  Layers, 
  Sparkles,
  Download,
  Upload
} from 'lucide-react';
import toast from 'react-hot-toast';

export const Catalogo: React.FC = () => {
  const { 
    catalog, 
    addCatalogItem, 
    updateCatalogItem, 
    deleteCatalogItem,
    rubros,
    addRubro,
    deleteRubro,
    company
  } = useBudgetStore();

  const [activeTab, setActiveTab] = useState<'catalog' | 'rubros'>('catalog');
  
  // Catalog states
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CatalogCategory | 'all'>('all');
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);
  
  // Catalog form state
  const [itemForm, setItemForm] = useState<Omit<CatalogItem, 'id'>>({
    code: '',
    description: '',
    category: 'productos',
    unit: 'unidades',
    unitPrice: 0,
    cost: 0,
    notes: ''
  });

  // Rubros state
  const [newRubro, setNewRubro] = useState('');

  // Auto Code Generation Helper
  const handleCategoryChange = (cat: CatalogCategory) => {
    const prefix = cat.substring(0, 3).toUpperCase();
    const count = catalog.filter(i => i.category === cat).length + 1;
    const generatedCode = `${prefix}-${count.toString().padStart(4, '0')}`;
    setItemForm(prev => ({
      ...prev,
      category: cat,
      code: generatedCode
    }));
  };

  const handleOpenCreateCatalog = () => {
    setEditingItem(null);
    setItemForm({
      code: 'PROD-0001',
      description: '',
      category: 'productos',
      unit: 'unidades',
      unitPrice: 0,
      cost: 0,
      notes: ''
    });
    setIsCatalogModalOpen(true);
  };

  const handleOpenEditCatalog = (item: CatalogItem) => {
    setEditingItem(item);
    setItemForm({
      code: item.code,
      description: item.description,
      category: item.category,
      unit: item.unit,
      unitPrice: item.unitPrice,
      cost: item.cost,
      notes: item.notes
    });
    setIsCatalogModalOpen(true);
  };

  const handleSaveCatalog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.code.trim() || !itemForm.description.trim()) {
      toast.error('El código y la descripción son obligatorios');
      return;
    }

    if (editingItem) {
      updateCatalogItem({ ...itemForm, id: editingItem.id });
      toast.success('Artículo actualizado');
    } else {
      addCatalogItem(itemForm);
      toast.success('Artículo agregado al catálogo');
    }
    setIsCatalogModalOpen(false);
  };

  const handleDeleteCatalog = (id: string, name: string) => {
    if (window.confirm(`¿Desea eliminar "${name}" del catálogo?`)) {
      deleteCatalogItem(id);
      toast.success('Artículo eliminado');
    }
  };

  // Rubros Handlers
  const handleAddRubro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRubro.trim()) return;
    if (rubros.includes(newRubro.trim())) {
      toast.error('Este rubro ya existe');
      return;
    }
    addRubro(newRubro.trim());
    toast.success('Rubro agregado');
    setNewRubro('');
  };

  const handleDeleteRubroClick = (name: string) => {
    if (window.confirm(`¿Desea eliminar el rubro "${name}"?`)) {
      deleteRubro(name);
      toast.success('Rubro eliminado');
    }
  };

  // CSV Import/Export
  const handleExportCSV = () => {
    if (catalog.length === 0) {
      toast.error('No hay artículos para exportar');
      return;
    }
    const headers = ['Código', 'Descripción', 'Categoría', 'Unidad de Medida', 'Precio Unitario', 'Costo Interno', 'Notas'];
    const csvRows = [
      headers.join(','),
      ...catalog.map(item => [
        `"${item.code.replace(/"/g, '""')}"`,
        `"${item.description.replace(/"/g, '""')}"`,
        item.category,
        `"${item.unit.replace(/"/g, '""')}"`,
        item.unitPrice,
        item.cost,
        `"${item.notes.replace(/"/g, '""')}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `catalogo_${company.name.toLowerCase().replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split('\n');
        let importedCount = 0;

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;

          // Simple CSV splitter (handles quotes roughly)
          const cols = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
          if (cols.length < 5) continue;

          const code = cols[0].replace(/^"|"$/g, '').trim();
          const description = cols[1].replace(/^"|"$/g, '').trim();
          const category = (cols[2].trim() || 'productos') as CatalogCategory;
          const unit = cols[3].replace(/^"|"$/g, '').trim() || 'unidades';
          const unitPrice = parseFloat(cols[4]) || 0;
          const cost = cols[5] ? parseFloat(cols[5]) || 0 : 0;
          const notes = cols[6] ? cols[6].replace(/^"|"$/g, '').trim() : '';

          if (code && description) {
            addCatalogItem({
              code,
              description,
              category,
              unit,
              unitPrice,
              cost,
              notes
            });
            importedCount++;
          }
        }
        toast.success(`Se importaron ${importedCount} artículos exitosamente`);
      } catch (err) {
        toast.error('Error al parsear el archivo CSV');
      }
    };
    reader.readAsText(file);
  };

  const filteredCatalog = useMemo(() => {
    return catalog.filter(item => {
      const matchesSearch = 
        item.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.notes.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [catalog, searchTerm, categoryFilter]);

  const categoriesOptions = [
    { value: 'productos', label: 'Productos' },
    { value: 'servicios', label: 'Servicios' },
    { value: 'materiales', label: 'Materiales' },
    { value: 'mano_de_obra', label: 'Mano de Obra' },
    { value: 'equipos', label: 'Equipos/Herramientas' },
    { value: 'alquileres', label: 'Alquileres' },
    { value: 'viaticos', label: 'Viáticos/Transporte' },
    { value: 'otros', label: 'Otros' }
  ];

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Catálogo & Rubros</h2>
          <p className="text-xs text-slate-500">Administra tus servicios, materiales y rubros comerciales para tus cotizaciones</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'catalog' && (
            <>
              <Button variant="outline" size="sm" icon={<Download size={14} />} onClick={handleExportCSV}>
                Exportar CSV
              </Button>
              <label className="inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none text-xs px-3 py-1.5 gap-1.5 border border-slate-300 dark:border-slate-700 bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer">
                <Upload size={14} />
                <span>Importar CSV</span>
                <input type="file" accept=".csv" className="hidden" onChange={handleImportCSV} />
              </label>
              <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={handleOpenCreateCatalog}>
                Nuevo Artículo
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex gap-4">
        <button
          onClick={() => setActiveTab('catalog')}
          className={`pb-2.5 text-sm font-semibold tracking-wider uppercase border-b-2 px-1 transition-all ${
            activeTab === 'catalog' 
              ? 'border-primary text-primary' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Catálogo General
        </button>
        <button
          onClick={() => setActiveTab('rubros')}
          className={`pb-2.5 text-sm font-semibold tracking-wider uppercase border-b-2 px-1 transition-all ${
            activeTab === 'rubros' 
              ? 'border-primary text-primary' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Rubros & Categorías
        </button>
      </div>

      {activeTab === 'catalog' && (
        <div className="space-y-6">
          {/* Catalog Filter Bar */}
          <div className="flex flex-col md:flex-row items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por código, descripción o notas..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="flex items-center gap-2 w-full md:w-auto">
              <Layers size={16} className="text-slate-400 hidden md:block" />
              <select
                className="w-full md:w-44 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
                value={categoryFilter}
                onChange={(e: any) => setCategoryFilter(e.target.value)}
              >
                <option value="all">Todas las categorías</option>
                {categoriesOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Catalog list */}
          {filteredCatalog.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <FolderHeart size={48} className="text-slate-300 dark:text-slate-700 mb-4 animate-bounce" />
              <p className="text-slate-500 font-medium text-sm">No se encontraron artículos en el catálogo</p>
              <p className="text-xs text-slate-400 mt-1">Crea tu primer artículo o impórtalo desde un archivo CSV.</p>
            </div>
          ) : (
        <>
          <div className="space-y-4 md:hidden">
          {filteredCatalog.map((item) => (
            <div key={item.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col gap-3">
              <div className="flex justify-between items-start">
                <div>
                  <span className="font-mono font-bold text-xs text-primary">{item.code}</span>
                  <div className="font-semibold text-slate-900 dark:text-slate-100 text-sm mt-0.5">{item.description}</div>
                  {item.notes && <div className="text-[11px] text-slate-400 mt-1">{item.notes}</div>}
                </div>
                <span className="capitalize text-[10px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-600 dark:text-slate-400">
                  {item.category.replace('_', ' ')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs border-t border-slate-100 dark:border-slate-800/80 pt-3">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Unidad</span>
                  <span className="font-medium text-slate-700 dark:text-slate-355">{item.unit}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block text-[10px] uppercase">Costo Interno</span>
                  <span className="font-mono text-slate-650 dark:text-slate-400">
                    {company.currency} {item.cost.toLocaleString(company.language, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center border-t border-slate-100 dark:border-slate-800/80 pt-3 mt-1">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Precio Unitario</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white text-base">
                    {company.currency} {item.unitPrice.toLocaleString(company.language, { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => handleOpenEditCatalog(item)}
                    className="p-2 text-slate-500 hover:text-primary hover:bg-slate-150 dark:hover:bg-slate-800 rounded-lg transition-colors border border-slate-200 dark:border-slate-800"
                  >
                    <Edit2 size={15} />
                  </button>
                  <button
                    onClick={() => handleDeleteCatalog(item.id, item.description)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 rounded-lg transition-colors border border-slate-200 dark:border-slate-800"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/55 dark:bg-slate-950/20 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                  <th className="px-6 py-4">Código</th>
                  <th className="px-6 py-4">Descripción</th>
                  <th className="px-6 py-4">Categoría</th>
                  <th className="px-6 py-4">Unidad</th>
                  <th className="px-6 py-4 text-right">Costo Interno</th>
                  <th className="px-6 py-4 text-right">Precio Unitario</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 dark:divide-slate-800 text-sm">
                {filteredCatalog.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-xs text-slate-900 dark:text-white">
                      {item.code}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-800 dark:text-slate-100">
                      {item.description}
                      {item.notes && <div className="text-[11px] text-slate-400 mt-0.5">{item.notes}</div>}
                    </td>
                    <td className="px-6 py-4">
                      <span className="capitalize text-xs text-slate-600 dark:text-slate-400">
                        {item.category.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-slate-500">{item.unit}</td>
                    <td className="px-6 py-4 text-right font-mono text-xs text-slate-500">
                      {company.currency} {item.cost.toLocaleString(company.language, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-right font-mono font-semibold text-slate-950 dark:text-white">
                      {company.currency} {item.unitPrice.toLocaleString(company.language, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEditCatalog(item)}
                          className="p-1.5 text-slate-500 hover:text-primary hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteCatalog(item.id, item.description)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 rounded-lg transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </>
          )}

          {/* Catalog Item Modal */}
          <Modal
            isOpen={isCatalogModalOpen}
            onClose={() => setIsCatalogModalOpen(false)}
            title={editingItem ? 'Editar Artículo' : 'Nuevo Artículo'}
            footer={
              <>
                <Button variant="outline" size="sm" onClick={() => setIsCatalogModalOpen(false)}>
                  Cancelar
                </Button>
                <Button variant="primary" size="sm" onClick={handleSaveCatalog}>
                  {editingItem ? 'Guardar Cambios' : 'Agregar Artículo'}
                </Button>
              </>
            }
          >
            <form onSubmit={handleSaveCatalog} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Select
                  label="Categoría"
                  value={itemForm.category}
                  options={categoriesOptions}
                  onChange={(e: any) => handleCategoryChange(e.target.value)}
                />
                <Input
                  label="Código Único *"
                  placeholder="Ej: SERV-0010"
                  value={itemForm.code}
                  onChange={(e) => setItemForm({ ...itemForm, code: e.target.value })}
                  required
                />
              </div>

              <Input
                label="Descripción *"
                placeholder="Ej: Servicio de instalación eléctrica por jornada"
                value={itemForm.description}
                onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                required
              />

              <div className="grid grid-cols-3 gap-4">
                <Input
                  label="Costo Interno ($)"
                  type="number"
                  step="0.01"
                  value={itemForm.cost}
                  onChange={(e) => setItemForm({ ...itemForm, cost: parseFloat(e.target.value) || 0 })}
                />
                <Input
                  label="Precio Venta ($) *"
                  type="number"
                  step="0.01"
                  value={itemForm.unitPrice}
                  onChange={(e) => setItemForm({ ...itemForm, unitPrice: parseFloat(e.target.value) || 0 })}
                  required
                />
                <Input
                  label="Unidad de Medida"
                  placeholder="unidades, m², m³, kg, hs"
                  value={itemForm.unit}
                  onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}
                />
              </div>

              <Textarea
                label="Notas / Especificación Técnica"
                placeholder="Observaciones adicionales sobre el producto o condiciones de servicio..."
                value={itemForm.notes}
                onChange={(e) => setItemForm({ ...itemForm, notes: e.target.value })}
              />
            </form>
          </Modal>
        </div>
      )}

      {activeTab === 'rubros' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="md:col-span-1 border-slate-200 dark:border-slate-800 h-fit">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-2">
              <Sparkles size={16} className="text-primary" />
              Nuevo Rubro Personalizado
            </h3>
            <form onSubmit={handleAddRubro} className="space-y-4">
              <Input
                label="Nombre del Rubro"
                placeholder="Ej: Pintura Industrial, Catering"
                value={newRubro}
                onChange={(e) => setNewRubro(e.target.value)}
              />
              <Button variant="primary" size="sm" type="submit" className="w-full">
                Agregar Rubro
              </Button>
            </form>
          </Card>

          <Card className="md:col-span-2 border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">
              Rubros Registrados
            </h3>
            <div className="flex flex-wrap gap-2">
              {rubros.map((r) => (
                <div 
                  key={r} 
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 hover:border-rose-500/50 group transition-all"
                >
                  <Tag size={13} className="text-slate-400" />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{r}</span>
                  <button 
                    onClick={() => handleDeleteRubroClick(r)}
                    className="text-slate-400 hover:text-rose-600 transition-colors p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded opacity-0 group-hover:opacity-100"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
