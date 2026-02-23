"use client";

import { useEffect, useState, useRef } from 'react';
import { InventoryService, Product, Batch } from '@/services/inventory.service';
import { Search, Package, MapPin, Calendar, RefreshCw, Plus, UploadCloud, Edit, X, Filter, Save, Trash2, ChevronDown, Eye } from 'lucide-react';
import { COMPANY_ID } from '@/lib/constants';
import { useAuth } from '@/providers/AuthContext'; // <--- 1. Importar useAuth para leer los roles


// --- TIPOS PARA VISTAS GUARDADAS ---
interface SavedView {
  id: string;
  name: string;
  filters: {
    search: string;
    status: string;
    location: string;
  };
}

// --- COMPONENTE MODAL (Sin cambios) ---
function ProductModal({ isOpen, onClose, onSubmit, initialData }: any) {
  const [formData, setFormData] = useState({
    skuCode: '', description: '', minStockLevel: 5, maxStockLevel: 100
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        skuCode: initialData.skuCode,
        description: initialData.description,
        minStockLevel: initialData.minStockLevel || 0,
        maxStockLevel: initialData.maxStockLevel || 0
      });
    } else {
      setFormData({ skuCode: '', description: '', minStockLevel: 5, maxStockLevel: 100 });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-gray-100 dark:border-slate-700">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-700 flex justify-between items-center bg-gray-50 dark:bg-slate-900/50">
          <h3 className="font-bold text-lg text-gray-800 dark:text-white">{initialData ? 'Editar Producto' : 'Nuevo Producto'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-red-500"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">SKU</label>
            <input required disabled={!!initialData} type="text" className="w-full p-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white disabled:opacity-50" value={formData.skuCode} onChange={(e) => setFormData({ ...formData, skuCode: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción</label>
            <input required type="text" className="w-full p-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mínimo</label>
              <input type="number" className="w-full p-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" value={formData.minStockLevel} onChange={(e) => setFormData({ ...formData, minStockLevel: Number(e.target.value) })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Máximo</label>
              <input type="number" className="w-full p-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white" value={formData.maxStockLevel} onChange={(e) => setFormData({ ...formData, maxStockLevel: Number(e.target.value) })} />
            </div>
          </div>
          <div className="pt-4 flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg">Cancelar</button>
            <button type="submit" className="flex-1 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --- PÁGINA PRINCIPAL ---
export default function InventoryPage() {
  const { user } = useAuth(); // <--- 2. Obtener los datos del usuario logueado
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Variable de ayuda para verificar permisos de edición (Admin o Jefe)
  const canEdit = user?.role === 'ADMIN_EMPRESA' || user?.role === 'JEFE_ALMACEN';

  // --- ESTADOS DE FILTROS ---
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [locationFilter, setLocationFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // --- ESTADOS DE VISTAS ---
  const [savedViews, setSavedViews] = useState<SavedView[]>([]);
  const [currentViewName, setCurrentViewName] = useState('');

  // Estados Modal y CSV
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Carga Inicial
  useEffect(() => {
    if (user) loadInventory();
    const storedViews = localStorage.getItem('inventory_views');
    if (storedViews) setSavedViews(JSON.parse(storedViews));
  }, [user]);

  const loadInventory = async () => {
    if (!user?.companyId) return; // Wait for user data
    setLoading(true);
    try {
      const data = await InventoryService.getAll(user.companyId);
      setProducts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error cargando inventario:", error);
    } finally {
      setLoading(false);
    }
  };

  // --- LÓGICA DE FILTRADO INTELIGENTE ---
  const getProductStatus = (p: Product, totalStock: number) => {
    if (p.minStockLevel > 0 && totalStock <= p.minStockLevel) return 'CRITICAL';
    if (p.maxStockLevel && totalStock >= p.maxStockLevel) return 'OVERSTOCK';
    return 'NORMAL';
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.description.toLowerCase().includes(searchTerm.toLowerCase()) || p.skuCode.toLowerCase().includes(searchTerm.toLowerCase());
    const totalStock = p.batches.reduce((sum, b) => sum + Number(b.quantity), 0);
    const status = getProductStatus(p, totalStock);
    const matchesStatus = statusFilter === 'ALL' || status === statusFilter;
    const matchesLocation = locationFilter === '' || p.batches.some(b => b.location?.toLowerCase().includes(locationFilter.toLowerCase()));
    return matchesSearch && matchesStatus && matchesLocation;
  });

  // --- Handlers ---
  const handleCreateClick = () => { setEditingProduct(null); setIsModalOpen(true); };
  const handleEditClick = (product: Product) => { setEditingProduct(product); setIsModalOpen(true); };
  const handleModalSubmit = async (formData: any) => {
    if (!user?.companyId) return;
    try {
      if (editingProduct) await InventoryService.updateProduct(editingProduct.id, formData);
      else await InventoryService.createProduct(user.companyId, formData);
      setIsModalOpen(false); loadInventory();
    } catch (e) { alert("Error al guardar"); }
  };
  const handleImportClick = () => fileInputRef.current?.click();
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user?.companyId) return;
    const formData = new FormData();
    formData.append('file', file);
    // companyId appended in service
    try { setLoading(true); await InventoryService.importCsv(user.companyId, formData); loadInventory(); }
    catch (e) { alert("Error importando"); } finally { setLoading(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
  };
  const getBatchStatus = (batch: Batch) => {
    if (Number(batch.quantity) === 0) return { label: 'Agotado', color: 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300' };
    return { label: 'Disponible', color: 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-400' };
  };

  return (
    <div className="p-4 md:p-8 bg-transparent min-h-screen">
      <ProductModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSubmit={handleModalSubmit} initialData={editingProduct} />

      {/* HEADER */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100">Monitor de Inventario</h1>
          <p className="text-gray-500 text-sm">
            {currentViewName ? <span className="text-blue-600 font-semibold">Vista: {currentViewName}</span> : 'Gestión de Catálogo y Stocks'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 w-full xl:w-auto">
          <button onClick={() => setShowFilters(!showFilters)} className={`flex items-center gap-2 px-3 py-2 border rounded-lg text-sm font-medium transition-colors ${showFilters ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-300' : 'bg-white dark:bg-slate-800 dark:text-gray-300'}`}>
            <Filter className="w-4 h-4" /> Filtros
          </button>

          <button onClick={loadInventory} className="p-2 border rounded-lg bg-white dark:bg-slate-800 hover:bg-gray-50">
            <RefreshCw className="w-5 h-5 text-gray-600" />
          </button>

          {/* 3. BOTONES CONDICIONALES: Solo visibles para Admin y Jefe */}
          {canEdit && (
            <>
              <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
              <button onClick={handleImportClick} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium flex items-center gap-2">
                <UploadCloud className="w-4 h-4" /> <span className="hidden md:inline">Importar</span>
              </button>
              <button onClick={handleCreateClick} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-md text-sm font-medium flex items-center gap-2">
                <Plus className="w-4 h-4" /> <span className="hidden md:inline">Nuevo</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* BARRA DE FILTROS AVANZADOS (Se mantiene igual) */}
      <div className={`grid gap-4 mb-6 transition-all duration-300 ease-in-out overflow-hidden ${showFilters ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 grid grid-cols-1 md:grid-cols-3 gap-4 min-h-0">
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Buscar</label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
              <input type="text" placeholder="SKU, Nombre..." className="w-full pl-9 pr-4 py-2 rounded-lg border bg-gray-50 dark:bg-slate-700 dark:border-slate-600 text-sm outline-none focus:ring-2 focus:ring-blue-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Estado</label>
            <select className="w-full px-3 py-2 rounded-lg border bg-gray-50 dark:bg-slate-700 dark:border-slate-600 text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:text-white" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} >
              <option value="ALL">📦 Todos</option>
              <option value="CRITICAL">🔴 Crítico</option>
              <option value="OVERSTOCK">🟡 Exceso</option>
              <option value="NORMAL">🟢 Normal</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Ubicación</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
              <input type="text" placeholder="Zona A..." className="w-full pl-9 pr-4 py-2 rounded-lg border bg-gray-50 dark:bg-slate-700 dark:border-slate-600 text-sm outline-none focus:ring-2 focus:ring-blue-500" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} />
            </div>
          </div>
        </div>
      </div>

      {/* TABLA DE PRODUCTOS */}
      <div className="space-y-6">
        {loading ? <p className="text-center py-10 text-gray-500">Cargando almacén...</p> : filteredProducts.length === 0 ? (
          <div className="text-center py-10 bg-white dark:bg-slate-800 rounded-xl border border-dashed border-gray-300">
            <Filter className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No hay productos que coincidan con los filtros.</p>
          </div>
        ) : (
          filteredProducts.map((product) => {
            const totalStock = product.batches.reduce((sum, b) => sum + Number(b.quantity), 0);
            const status = getProductStatus(product, totalStock);

            return (
              <div key={product.id} className={`bg-white dark:bg-slate-800 rounded-xl shadow-sm border overflow-hidden transition-all ${status === 'CRITICAL' ? 'border-l-4 border-l-red-500' :
                status === 'OVERSTOCK' ? 'border-l-4 border-l-yellow-400' : 'border-gray-100 dark:border-slate-700'
                }`}>
                <div className="px-4 py-4 md:px-6 flex justify-between items-center gap-4">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-lg ${status === 'CRITICAL' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                      <Package className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white">{product.description}</h3>
                      <p className="text-xs text-gray-500 font-mono">{product.skuCode}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-left md:text-right px-4 border-r border-gray-100 dark:border-slate-700">
                      <p className="text-xs text-orange-500 uppercase font-bold">Salidas</p>
                      <p className="text-lg font-bold text-orange-600">
                        {product.movements?.reduce((sum, m) => sum + Number(m.quantity), 0) || 0}
                      </p>
                    </div>

                    <div className="text-left md:text-right">
                      <p className="text-xs text-gray-400 uppercase font-bold">Stock Actual</p>
                      <p className={`text-xl font-bold ${status === 'CRITICAL' ? 'text-red-600' : ''}`}>{totalStock}</p>
                    </div>

                    {/* 4. BOTÓN EDITAR CONDICIONAL: Solo para Admin y Jefe */}
                    {canEdit && (
                      <button onClick={() => handleEditClick(product)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 rounded-full transition-all">
                        <Edit className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Tabla de Lotes */}
                {product.batches.length > 0 && (
                  <div className="overflow-x-auto border-t border-gray-100 dark:border-slate-700">
                    <table className="w-full text-sm text-left min-w-[600px]">
                      <thead className="bg-gray-50 dark:bg-slate-700/50 text-gray-500">
                        <tr>
                          <th className="px-6 py-2 font-medium">Lote</th>
                          <th className="px-6 py-2 font-medium">Ubicación</th>
                          <th className="px-6 py-2 text-right">Cant. Actual</th>
                          <th className="px-6 py-2 text-right">Salidas</th>
                          <th className="px-6 py-2 text-center">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50 dark:divide-slate-700">
                        {product.batches.map((batch) => {
                          const bStatus = getBatchStatus(batch);
                          const batchExits = batch.movements?.reduce((sum, m) => sum + Number(m.quantity), 0) || 0;
                          const isHighlighted = locationFilter && batch.location?.toLowerCase().includes(locationFilter.toLowerCase());
                          return (
                            <tr key={batch.id} className={`${isHighlighted ? 'bg-yellow-50 dark:bg-yellow-900/20' : 'hover:bg-gray-50 dark:hover:bg-slate-700/50'}`}>
                              <td className="px-6 py-2 font-mono">{batch.batchCode}</td>
                              <td className="px-6 py-2">{batch.location || 'N/A'}</td>
                              <td className="px-6 py-2 text-right font-bold">{Number(batch.quantity)}</td>
                              <td className="px-6 py-2 text-right text-orange-600 font-medium">-{batchExits}</td>
                              <td className="px-6 py-2 text-center">
                                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${bStatus.color}`}>{bStatus.label}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}