import React, { useState, useRef } from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import { Button, Input, Select, Textarea, Card } from '../components/UI';
import {
  Building2, Palette, Globe, FileText, Shield, Download, Upload,
  Trash2, Save, RefreshCw, Image, CheckCircle2
} from 'lucide-react';
import toast from 'react-hot-toast';

const FONT_OPTIONS = [
  { value: 'Inter', label: 'Inter (Moderno)' },
  { value: 'Roboto', label: 'Roboto (Legible)' },
  { value: 'Outfit', label: 'Outfit (Elegante)' },
  { value: 'Helvetica', label: 'Helvetica (Clásico)' },
];

const IVA_OPTIONS = [
  { value: '0', label: '0% — Exento' },
  { value: '10.5', label: '10.5% — Tasa reducida' },
  { value: '21', label: '21% — Tasa general (AR)' },
  { value: '27', label: '27% — Tasa diferencial' },
];

const CURRENCY_OPTIONS = [
  { value: '$', label: '$ — Peso Argentino (ARS)' },
  { value: 'USD', label: 'USD — Dólar Estadounidense' },
  { value: '€', label: '€ — Euro' },
  { value: 'R$', label: 'R$ — Real Brasileño' },
  { value: 'CLP', label: 'CLP — Peso Chileno' },
];

const SECTIONS = [
  { id: 'empresa', label: 'Empresa', icon: Building2 },
  { id: 'apariencia', label: 'Apariencia', icon: Palette },
  { id: 'pdf', label: 'PDF & Marca de Agua', icon: FileText },
  { id: 'comercial', label: 'Datos Comerciales', icon: Globe },
  { id: 'seguridad', label: 'Backup & Datos', icon: Shield },
];

export const Configuracion: React.FC = () => {
  const { company, setCompany, watermark, setWatermark, importBackup, resetAllData, budgets, clients, catalog, auditLogs, templates } = useBudgetStore();
  const [activeSection, setActiveSection] = useState('empresa');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);
  const watermarkImageRef = useRef<HTMLInputElement>(null);

  const handleSave = async () => {
    setSaving(true);
    await new Promise(r => setTimeout(r, 400)); // UX delay
    toast.success('Configuración guardada correctamente');
    setSaving(false);
  };

  const handleFileToBase64 = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logo' | 'signature' | 'stamp'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setCompany({ [field]: base64 });
    };
    reader.readAsDataURL(file);
  };

  const handleWatermarkImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setWatermark({ image: base64, text: '' });
    };
    reader.readAsDataURL(file);
  };

  const handleExportBackup = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      version: '1.0',
      company,
      clients,
      catalog,
      budgets,
      watermark,
      auditLogs,
      templates,
    };
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `backup_presupuestos_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Backup exportado exitosamente');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const result = importBackup(text);
      if (result.success) {
        toast.success('Datos restaurados exitosamente desde el backup');
      } else {
        toast.error(result.error || 'Error al importar el backup');
      }
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    if (window.confirm('⚠️ ¿Está SEGURO que desea borrar TODOS los datos? Esta acción no se puede deshacer. Se perderán todos los presupuestos, clientes y catálogos.')) {
      if (window.confirm('Confirme una segunda vez: ¿Borrar TODOS los datos del sistema?')) {
        resetAllData();
        toast.success('Sistema restablecido a valores iniciales');
      }
    }
  };

  const SectionLink: React.FC<{ id: string; label: string; Icon: any }> = ({ id, label, Icon }) => (
    <button
      onClick={() => setActiveSection(id)}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
        activeSection === id
          ? 'bg-primary/10 text-primary'
          : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
      }`}
    >
      <Icon size={16} />
      <span>{label}</span>
    </button>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Configuración del Sistema</h2>
          <p className="text-xs text-slate-500">Personaliza todos los aspectos de tu sistema de presupuestos</p>
        </div>
        <Button variant="primary" icon={<Save size={15} />} loading={saving} onClick={handleSave}>
          Guardar Cambios
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar Nav */}
        <div className="w-full md:w-52 flex-shrink-0">
          <Card className="border-slate-200 dark:border-slate-800 p-3 space-y-1">
            {SECTIONS.map(s => <SectionLink key={s.id} id={s.id} label={s.label} Icon={s.icon} />)}
          </Card>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-6">
          {/* Empresa Section */}
          {activeSection === 'empresa' && (
            <Card className="border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary border-b border-slate-100 dark:border-slate-800 pb-3">
                Datos de la Empresa
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Nombre Comercial" value={company.name} onChange={(e) => setCompany({ name: e.target.value })} />
                <Input label="Razón Social" value={company.razonSocial} onChange={(e) => setCompany({ razonSocial: e.target.value })} />
                <Input label="CUIT" value={company.cuit} onChange={(e) => setCompany({ cuit: e.target.value })} placeholder="30-XXXXXXXX-X" />
                <Select label="Condición IVA" value={company.ivaCondition} options={[
                  { value: 'Responsable Inscripto', label: 'Responsable Inscripto' },
                  { value: 'Monotributista', label: 'Monotributista' },
                  { value: 'Exento', label: 'Exento' },
                  { value: 'No Responsable', label: 'No Responsable' },
                ]} onChange={(e: any) => setCompany({ ivaCondition: e.target.value })} />
                <Input label="Ingresos Brutos" value={company.ingresosBrutos} onChange={(e) => setCompany({ ingresosBrutos: e.target.value })} />
                <Input label="Dirección" value={company.address} onChange={(e) => setCompany({ address: e.target.value })} />
                <Input label="Ciudad" value={company.city} onChange={(e) => setCompany({ city: e.target.value })} />
                <Input label="Provincia" value={company.province} onChange={(e) => setCompany({ province: e.target.value })} />
                <Input label="Código Postal" value={company.zipCode} onChange={(e) => setCompany({ zipCode: e.target.value })} />
                <Input label="País" value={company.country} onChange={(e) => setCompany({ country: e.target.value })} />
                <Input label="Teléfono" value={company.phone} onChange={(e) => setCompany({ phone: e.target.value })} />
                <Input label="WhatsApp" value={company.whatsapp} onChange={(e) => setCompany({ whatsapp: e.target.value })} />
                <Input label="Email" type="email" value={company.email} onChange={(e) => setCompany({ email: e.target.value })} />
                <Input label="Sitio Web" value={company.website} onChange={(e) => setCompany({ website: e.target.value })} />
                <Input label="Instagram" placeholder="@usuario" value={company.instagram} onChange={(e) => setCompany({ instagram: e.target.value })} />
                <Input label="Facebook" value={company.facebook} onChange={(e) => setCompany({ facebook: e.target.value })} />
              </div>

              <h3 className="text-xs font-bold uppercase tracking-wider text-primary border-b border-slate-100 dark:border-slate-800 pb-3 pt-4">
                Imágenes de Empresa
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { label: 'Logo', field: 'logo' as const, ref: logoInputRef },
                  { label: 'Firma Digital', field: 'signature' as const, ref: signatureInputRef },
                  { label: 'Sello Comercial', field: 'stamp' as const, ref: stampInputRef },
                ].map(({ label, field, ref }) => (
                  <div key={field}>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">{label}</label>
                    <div
                      onClick={() => ref.current?.click()}
                      className="h-28 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-center cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all"
                    >
                      {company[field] ? (
                        <img src={company[field]} alt={label} className="max-h-24 max-w-full object-contain rounded p-1" />
                      ) : (
                        <div className="text-center text-slate-400">
                          <Image size={20} className="mx-auto mb-1" />
                          <p className="text-xs">Hacer click para subir imagen</p>
                        </div>
                      )}
                    </div>
                    <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => handleFileToBase64(e, field)} />
                    {company[field] && (
                      <button onClick={() => setCompany({ [field]: '' })} className="mt-1.5 text-xs text-rose-400 hover:text-rose-600 flex items-center gap-1">
                        <Trash2 size={11} /> Eliminar imagen
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Apariencia Section */}
          {activeSection === 'apariencia' && (
            <Card className="border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary border-b border-slate-100 dark:border-slate-800 pb-3">
                Apariencia y Colores
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    Color Principal
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={company.primaryColor}
                      onChange={(e) => setCompany({ primaryColor: e.target.value })}
                      className="h-10 w-14 rounded cursor-pointer border border-slate-200 dark:border-slate-800 bg-transparent"
                    />
                    <Input
                      value={company.primaryColor}
                      onChange={(e) => setCompany({ primaryColor: e.target.value })}
                      placeholder="#4f46e5"
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    Color Secundario
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={company.secondaryColor}
                      onChange={(e) => setCompany({ secondaryColor: e.target.value })}
                      className="h-10 w-14 rounded cursor-pointer border border-slate-200 dark:border-slate-800 bg-transparent"
                    />
                    <Input
                      value={company.secondaryColor}
                      onChange={(e) => setCompany({ secondaryColor: e.target.value })}
                      placeholder="#06b6d4"
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Color PDF</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={company.pdfColor}
                      onChange={(e) => setCompany({ pdfColor: e.target.value })}
                      className="h-10 w-14 rounded cursor-pointer border border-slate-200 dark:border-slate-800 bg-transparent"
                    />
                    <Input
                      value={company.pdfColor}
                      onChange={(e) => setCompany({ pdfColor: e.target.value })}
                      placeholder="#1e293b"
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
                <Select
                  label="Tipografía Preferida"
                  value={company.typography}
                  options={FONT_OPTIONS}
                  onChange={(e: any) => setCompany({ typography: e.target.value })}
                />
              </div>
            </Card>
          )}

          {/* PDF & Watermark Section */}
          {activeSection === 'pdf' && (
            <Card className="border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary border-b border-slate-100 dark:border-slate-800 pb-3">
                Configuración PDF & Marca de Agua
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Texto de Marca de Agua"
                  value={watermark.text}
                  onChange={(e) => setWatermark({ text: e.target.value, image: '' })}
                  placeholder="PRESUPUESTO / CONFIDENCIAL"
                />
                <Select
                  label="Visibilidad"
                  value={watermark.visibility}
                  options={[
                    { value: 'pdf', label: 'Solo en PDF' },
                    { value: 'preview', label: 'Solo en Vista Previa' },
                    { value: 'both', label: 'En ambos' },
                    { value: 'none', label: 'Desactivada' },
                  ]}
                  onChange={(e: any) => setWatermark({ visibility: e.target.value })}
                />
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Opacidad: {Math.round(watermark.opacity * 100)}%
                  </label>
                  <input
                    type="range" min={0} max={0.5} step={0.01}
                    value={watermark.opacity}
                    onChange={(e) => setWatermark({ opacity: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Rotación: {watermark.rotation}°
                  </label>
                  <input
                    type="range" min={-90} max={90} step={5}
                    value={watermark.rotation}
                    onChange={(e) => setWatermark({ rotation: parseInt(e.target.value) })}
                    className="w-full"
                  />
                </div>
                <Select
                  label="Posición"
                  value={watermark.position}
                  options={[
                    { value: 'center', label: 'Centro' },
                    { value: 'top-left', label: 'Arriba Izquierda' },
                    { value: 'top-right', label: 'Arriba Derecha' },
                    { value: 'bottom-left', label: 'Abajo Izquierda' },
                    { value: 'bottom-right', label: 'Abajo Derecha' },
                  ]}
                  onChange={(e: any) => setWatermark({ position: e.target.value })}
                />
              </div>

              {/* Watermark image upload */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Imagen de Marca de Agua</label>
                <div
                  onClick={() => watermarkImageRef.current?.click()}
                  className="h-20 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-center cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all"
                >
                  {watermark.image ? (
                    <img src={watermark.image} alt="Watermark" className="max-h-16 max-w-full object-contain opacity-50 rounded" />
                  ) : (
                    <div className="text-center text-slate-400">
                      <Image size={16} className="mx-auto mb-1" />
                      <p className="text-xs">Subir imagen de marca de agua (PNG con transparencia)</p>
                    </div>
                  )}
                </div>
                <input ref={watermarkImageRef} type="file" accept="image/*" className="hidden" onChange={handleWatermarkImage} />
                {watermark.image && (
                  <button onClick={() => setWatermark({ image: '', text: 'PRESUPUESTO' })} className="mt-1 text-xs text-rose-400 hover:text-rose-600 flex items-center gap-1">
                    <Trash2 size={11} /> Usar texto en lugar de imagen
                  </button>
                )}
              </div>
            </Card>
          )}

          {/* Datos Comerciales Section */}
          {activeSection === 'comercial' && (
            <Card className="border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary border-b border-slate-100 dark:border-slate-800 pb-3">
                Configuración Comercial y Fiscal
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select label="Moneda" value={company.currency} options={CURRENCY_OPTIONS} onChange={(e: any) => setCompany({ currency: e.target.value })} />
                <Select label="IVA por Defecto" value={String(company.defaultTaxPercent)} options={IVA_OPTIONS} onChange={(e: any) => setCompany({ defaultTaxPercent: parseFloat(e.target.value) })} />
                <Input label="Validez del Presupuesto (días)" type="number" value={company.budgetValidityDays} onChange={(e) => setCompany({ budgetValidityDays: parseInt(e.target.value) || 15 })} />
                <Select label="Idioma" value={company.language} options={[{ value: 'es', label: 'Español' }, { value: 'en', label: 'English' }]} onChange={(e: any) => setCompany({ language: e.target.value })} />
              </div>
              <Textarea label="Pie de Página del PDF" value={company.footerText} onChange={(e) => setCompany({ footerText: e.target.value })} rows={2} />
              <Textarea label="Condiciones Comerciales por Defecto" value={company.commercialConditions} onChange={(e) => setCompany({ commercialConditions: e.target.value })} rows={3} />
              <Textarea label="Texto Legal / Advertencia" value={company.legalText} onChange={(e) => setCompany({ legalText: e.target.value })} rows={3} />
              <Textarea label="Observaciones por Defecto" value={company.defaultObservations} onChange={(e) => setCompany({ defaultObservations: e.target.value })} rows={3} />
            </Card>
          )}

          {/* Backup & Datos Section */}
          {activeSection === 'seguridad' && (
            <div className="space-y-4">
              <Card className="border-slate-200 dark:border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-primary border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                  Exportar / Importar Backup
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-900/40 rounded-xl p-4 space-y-2">
                    <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400 text-sm">
                      <Download size={16} /> Exportar Backup JSON
                    </div>
                    <p className="text-xs text-slate-500">Guarda una copia completa de todos tus datos: empresa, clientes, catálogo, presupuestos y configuración.</p>
                    <Button variant="success" size="sm" icon={<Download size={14} />} onClick={handleExportBackup}>
                      Descargar Backup
                    </Button>
                  </div>

                  <div className="bg-blue-50/50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-900/40 rounded-xl p-4 space-y-2">
                    <div className="flex items-center gap-2 font-semibold text-blue-700 dark:text-blue-400 text-sm">
                      <Upload size={16} /> Importar Backup JSON
                    </div>
                    <p className="text-xs text-slate-500">Restaura todos tus datos desde un archivo de backup previamente exportado.</p>
                    <label className="inline-flex items-center justify-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg border border-blue-500 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer transition-colors">
                      <Upload size={14} /> Importar Backup
                      <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleImportBackup} />
                    </label>
                  </div>
                </div>
              </Card>

              <Card className="border-rose-200 dark:border-rose-900/40 bg-rose-50/30 dark:bg-rose-900/10">
                <h3 className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 border-b border-rose-100 dark:border-rose-900/40 pb-3 mb-4">
                  ⚠️ Zona de Peligro — Restablecer Sistema
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                  Esta acción eliminará <strong>permanentemente</strong> todos los presupuestos ({budgets.length}), clientes ({clients.length}), catálogos ({catalog.length}) y configuraciones.
                  El sistema volverá a su estado inicial. <strong>Esta acción no puede revertirse.</strong>
                </p>
                <Button
                  variant="danger"
                  size="sm"
                  icon={<RefreshCw size={14} />}
                  onClick={handleReset}
                >
                  Restablecer Todos los Datos
                </Button>
              </Card>

              {/* Stats summary */}
              <Card className="border-slate-200 dark:border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                  Estadísticas de Almacenamiento
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  {[
                    { label: 'Presupuestos', value: budgets.length },
                    { label: 'Clientes', value: clients.length },
                    { label: 'Artículos en Catálogo', value: catalog.length },
                    { label: 'Registros de Auditoría', value: auditLogs.length },
                  ].map(s => (
                    <div key={s.label} className="bg-slate-50 dark:bg-slate-950 rounded-xl p-3 border border-slate-200 dark:border-slate-800">
                      <div className="text-2xl font-black text-slate-900 dark:text-white">{s.value}</div>
                      <div className="text-[10px] text-slate-400 uppercase tracking-wider mt-1">{s.label}</div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
