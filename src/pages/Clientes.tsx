import React, { useState, useMemo } from 'react';
import { useBudgetStore } from '../store/useBudgetStore';
import { Client } from '../types';
import { Button, Input, Select, Textarea, Modal, Card, Badge } from '../components/UI';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  UserPlus, 
  Phone, 
  Mail, 
  Building2, 
  ChevronRight,
  Filter,
  Users
} from 'lucide-react';
import toast from 'react-hot-toast';

export const Clientes: React.FC = () => {
  const { clients, addClient, updateClient, deleteClient } = useBudgetStore();
  
  // State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  // Form State
  const [form, setForm] = useState<Omit<Client, 'id'>>({
    name: '',
    lastName: '',
    company: '',
    cuit: '',
    dni: '',
    address: '',
    city: '',
    province: '',
    email: '',
    phone: '',
    whatsapp: '',
    contactName: '',
    contactRole: '',
    notes: '',
    category: 'General',
    status: 'active'
  });

  const handleOpenCreate = () => {
    setEditingClient(null);
    setForm({
      name: '',
      lastName: '',
      company: '',
      cuit: '',
      dni: '',
      address: '',
      city: '',
      province: '',
      email: '',
      phone: '',
      whatsapp: '',
      contactName: '',
      contactRole: '',
      notes: '',
      category: 'General',
      status: 'active'
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (client: Client) => {
    setEditingClient(client);
    setForm({
      name: client.name,
      lastName: client.lastName,
      company: client.company || '',
      cuit: client.cuit || '',
      dni: client.dni || '',
      address: client.address || '',
      city: client.city || '',
      province: client.province || '',
      email: client.email || '',
      phone: client.phone || '',
      whatsapp: client.whatsapp || '',
      contactName: client.contactName || '',
      contactRole: client.contactRole || '',
      notes: client.notes || '',
      category: client.category || 'General',
      status: client.status || 'active'
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('El nombre es obligatorio');
      return;
    }

    if (editingClient) {
      updateClient({ ...form, id: editingClient.id });
      toast.success('Cliente actualizado correctamente');
    } else {
      addClient(form);
      toast.success('Cliente creado correctamente');
    }
    setIsModalOpen(false);
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`¿Está seguro que desea eliminar a "${name}"?`)) {
      deleteClient(id);
      toast.success('Cliente eliminado');
    }
  };

  // Filter clients
  const filteredClients = useMemo(() => {
    return clients.filter((client) => {
      const matchesSearch = 
        `${client.name} ${client.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (client.company && client.company.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (client.email && client.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (client.cuit && client.cuit.includes(searchTerm));
      
      const matchesStatus = 
        statusFilter === 'all' || 
        client.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [clients, searchTerm, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Clientes registrados</h2>
          <p className="text-xs text-slate-500">Administra la base de datos de tus clientes y contactos comerciales</p>
        </div>
        <Button
          variant="primary"
          icon={<Plus size={16} />}
          onClick={handleOpenCreate}
        >
          Agregar Cliente
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, empresa, email o CUIT..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter size={16} className="text-slate-400 hidden md:block" />
          <select
            className="w-full md:w-40 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
            value={statusFilter}
            onChange={(e: any) => setStatusFilter(e.target.value)}
          >
            <option value="all">Todos los estados</option>
            <option value="active">Activos</option>
            <option value="inactive">Inactivos</option>
          </select>
        </div>
      </div>

      {/* Grid or Table list */}
      {filteredClients.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <Users size={48} className="text-slate-300 dark:text-slate-700 mb-4 animate-pulse" />
          <p className="text-slate-500 font-medium text-sm">No se encontraron clientes</p>
          <p className="text-xs text-slate-400 mt-1">Crea un cliente nuevo para comenzar a facturar.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClients.map((client) => (
            <Card key={client.id} className="relative flex flex-col justify-between border-slate-200 hover:border-primary/40 dark:border-slate-800 dark:hover:border-primary/40 transition-all">
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-base">
                      {client.name} {client.lastName}
                    </h4>
                    {client.company && (
                      <div className="flex items-center gap-1 text-slate-500 text-xs mt-0.5">
                        <Building2 size={13} />
                        <span>{client.company}</span>
                      </div>
                    )}
                  </div>
                  <Badge variant={client.status === 'active' ? 'success' : 'neutral'}>
                    {client.status === 'active' ? 'Activo' : 'Inactivo'}
                  </Badge>
                </div>

                <div className="space-y-2 mt-4 text-xs text-slate-600 dark:text-slate-400">
                  {client.phone && (
                    <div className="flex items-center gap-2">
                      <Phone size={14} className="text-slate-400" />
                      <span>{client.phone}</span>
                    </div>
                  )}
                  {client.email && (
                    <div className="flex items-center gap-2">
                      <Mail size={14} className="text-slate-400" />
                      <span className="truncate">{client.email}</span>
                    </div>
                  )}
                  {client.cuit && (
                    <div className="mt-2 bg-slate-50 dark:bg-slate-950 px-2 py-1 rounded inline-block font-mono text-[10px]">
                      CUIT: {client.cuit}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 mt-6 pt-3">
                <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 bg-slate-50 dark:bg-slate-950 px-2 py-0.5 rounded">
                  {client.category || 'General'}
                </span>
                
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => handleOpenEdit(client)}
                    className="p-1.5 text-slate-500 hover:text-primary hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                    title="Editar"
                  >
                    <Edit2 size={15} />
                  </button>
                  <button 
                    onClick={() => handleDelete(client.id, `${client.name} ${client.lastName}`)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 rounded-lg transition-colors"
                    title="Eliminar"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* CRUD Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingClient ? 'Editar Cliente' : 'Nuevo Cliente'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave}>
              {editingClient ? 'Guardar Cambios' : 'Crear Cliente'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Nombre *"
              placeholder="Ej: Juan"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Input
              label="Apellido"
              placeholder="Ej: Pérez"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Empresa"
              placeholder="Ej: Acero S.A."
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
            />
            <Input
              label="Categoría"
              placeholder="Ej: VIP, Distribuidor, General"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="CUIT / CUIL"
              placeholder="Ej: 30-12345678-9"
              value={form.cuit}
              onChange={(e) => setForm({ ...form, cuit: e.target.value })}
            />
            <Input
              label="DNI"
              placeholder="Ej: 34.567.890"
              value={form.dni}
              onChange={(e) => setForm({ ...form, dni: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Email"
              type="email"
              placeholder="Ej: juan@acero.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              label="Teléfono / Celular"
              placeholder="Ej: +54 9 11..."
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Dirección"
              placeholder="Ej: Av. Rivadavia 2500"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
            <Input
              label="Ciudad / Localidad"
              placeholder="Ej: Ramos Mejía"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Provincia / Estado"
              placeholder="Ej: Buenos Aires"
              value={form.province}
              onChange={(e) => setForm({ ...form, province: e.target.value })}
            />
            <Select
              label="Estado"
              value={form.status}
              options={[
                { value: 'active', label: 'Activo' },
                { value: 'inactive', label: 'Inactivo' }
              ]}
              onChange={(e: any) => setForm({ ...form, status: e.target.value })}
            />
          </div>

          <Textarea
            label="Notas Internas"
            placeholder="Comentarios adicionales sobre este cliente..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </form>
      </Modal>
    </div>
  );
};
