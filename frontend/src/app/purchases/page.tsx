"use client";

import { useEffect, useState } from 'react';
import { OrderService, Order, CreateOrderDto } from '@/services/order.service';
import { BusinessPartnerService, BusinessPartner } from '@/services/business-partner.service';
import { InventoryService, Product } from '@/services/inventory.service';
import { Truck, CheckCircle, Clock, MapPin, Calendar, Package, Plus, Trash2, X, Eye, DollarSign, History, ChevronRight, UserPlus, PackagePlus } from 'lucide-react';

import { useAuth } from '@/providers/AuthContext';
import CreateSupplierModal from '@/components/CreateSupplierModal';
import CreateProductModal from '@/components/CreateProductModal';
import LocationModal from '@/components/LocationModal';
import { COMPANY_ID, USER_ID } from '@/lib/constants';

export default function PurchasesPage() {
  const { user } = useAuth();

  // Data State
  const [orders, setOrders] = useState<Order[]>([]);
  const [suppliers, setSuppliers] = useState<BusinessPartner[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [incomingsTab, setIncomingsTab] = useState<'pending' | 'history'>('pending');

  // Modals State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null); // For MIGO (Receive)
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null); // For View Details

  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [selectedMovement, setSelectedMovement] = useState<any>(null);

  // Create Form State
  const [newOrder, setNewOrder] = useState<{
    businessPartnerId: string;
    items: { productId: string; quantity: number; price: number }[];
    expectedDate: string;
  }>({
    businessPartnerId: '',
    items: [],
    expectedDate: ''
  });

  // MIGO Form State
  const [entryForm, setEntryForm] = useState({ location: 'ALMACEN-CENTRAL', expiry: new Date().toISOString().split('T')[0] });

  useEffect(() => {
    if (user?.companyId) {
      loadInitialData();
    }
  }, [user]);

  const loadInitialData = async () => {
    if (!user?.companyId) return;
    setLoading(true);
    try {
      const [ordersData, suppliersData, productsData, movementsData] = await Promise.all([
        OrderService.getAll(user.companyId),
        BusinessPartnerService.getAll(user.companyId, 'SUPPLIER'),
        InventoryService.getAll(user.companyId),
        InventoryService.getMovementHistory(user.companyId)
      ]);

      // Sort PENDING first
      setOrders(ordersData.sort((a, b) => (a.status === 'PENDING' ? -1 : 1)));
      setSuppliers(suppliersData);
      setProducts(productsData);
      setMovements(movementsData.filter((m: any) => m.type === 'INGRESO'));
    } catch (error) {
      console.error("Error cargando datos", error);
    } finally {
      setLoading(false);
    }
  };

  const loadMovements = async () => {
    if (!user?.companyId) return;
    const data = await InventoryService.getMovementHistory(user.companyId);
    setMovements(data.filter((m: any) => m.type === 'INGRESO'));
  };

  const loadOrders = async () => {
    if (!user?.companyId) return;
    const data = await OrderService.getAll(user.companyId);
    setOrders(data.sort((a, b) => (a.status === 'PENDING' ? -1 : 1)));
  };

  // --- Handlers para Entradas e Historial ---
  const handleMovementClick = (movement: any) => {
    setSelectedMovement(movement);
    setIsLocationModalOpen(true);
  };

  const handleUpdateLocation = async (newLocation: string) => {
    if (!selectedMovement?.batchId) return;
    try {
      await InventoryService.updateBatchLocation(selectedMovement.batchId, newLocation);
      setIsLocationModalOpen(false);
      loadMovements(); // Recargar lista
    } catch (error) {
      console.error(error);
      alert("Error al actualizar la ubicación");
    }
  };

  // --- Handlers para Creación de Orden ---

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Submit triggered", { user, newOrder });

    if (!user?.companyId || !user?.id) {
      alert("❌ Sesión expirada o incompleta: Por favor cierre sesión y vuelva a entrar para activar los nuevos cambios.");
      return;
    }
    if (newOrder.items.length === 0) return alert("⚠️ Agrega al menos un producto a la orden");
    if (!newOrder.businessPartnerId) return alert("⚠️ Selecciona un proveedor");

    try {
      const dto: CreateOrderDto = {
        companyId: user.companyId,
        userId: user.id,
        businessPartnerId: newOrder.businessPartnerId,
        type: 'PURCHASE',
        items: newOrder.items,
        expectedDate: (newOrder.expectedDate && newOrder.expectedDate.trim() !== "") ? newOrder.expectedDate : undefined
      };

      await OrderService.create(dto);
      setIsCreateModalOpen(false);
      setNewOrder({ businessPartnerId: '', items: [], expectedDate: '' }); // Reset
      loadOrders();
    } catch (error: any) {
      console.error(error);
      const message = error.response?.data?.message || "Error al crear la orden";
      alert(`❌ ${message}`);
    }
  };

  const addItemRow = (productId?: string) => {
    const defaultProduct = productId || (products.length > 0 ? products[0].id : '');
    setNewOrder({
      ...newOrder,
      items: [...newOrder.items, { productId: defaultProduct, quantity: 1, price: 0 }]
    });
  };

  const removeItemRow = (index: number) => {
    const updated = [...newOrder.items];
    updated.splice(index, 1);
    setNewOrder({ ...newOrder, items: updated });
  };

  const updateItemRow = (index: number, field: string, value: any) => {
    const updated = [...newOrder.items];
    updated[index] = { ...updated[index], [field]: value };
    setNewOrder({ ...newOrder, items: updated });
  };

  const calculateTotal = () => {
    return newOrder.items.reduce((acc, item) => acc + (item.quantity * item.price), 0);
  };

  // --- Handlers MIGO existentes ---
  const handleReceiveClick = (order: Order) => {
    setSelectedOrder(order);
  };

  const submitMigo = async () => {
    if (!selectedOrder || !user?.companyId || !user?.id) {
      alert("❌ Sesión inválida: Por favor cierre sesión y vuelva a entrar.");
      return;
    }

    // Tomamos el primer item de la orden para simplificar el MVP
    const item = selectedOrder.items[0];
    if (!item) return alert("Esta orden no tiene items");

    try {
      await OrderService.registerEntry(
        user.companyId,
        user.id,
        selectedOrder.id,
        item.productId,
        item.quantity,
        entryForm.location,
        entryForm.expiry
      );

      setSelectedOrder(null);
      loadOrders(); // Recargar para ver que la orden cambie a COMPLETED
      loadMovements(); // Recargar entradas
    } catch (error) {
      console.error(error);
      alert("❌ Error al recibir mercancía");
    }
  };

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Truck className="w-8 h-8 text-blue-600" /> Gestión de Compras
          </h1>
          <p className="text-gray-500">Órdenes de Compra y Recepción de Mercancía</p>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <Plus className="w-5 h-5" /> Nueva Orden
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* LADO IZQUIERDO: Órdenes de Compra */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-500" /> Órdenes Realizadas
            </h2>
            <span className="text-xs font-medium text-gray-400">{orders.length} órdenes en total</span>
          </div>

          <div className="grid gap-4">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
                <div className="w-10 h-10 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin mb-4" />
                <p className="text-gray-400 font-medium">Cargando órdenes...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
                <Package className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                <p className="text-gray-400 font-medium">No hay órdenes registradas</p>
              </div>
            ) : orders.map((order) => (
              <div key={order.id} className={`bg-white rounded-xl shadow-sm border p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all hover:shadow-md
                ${order.status === 'COMPLETED' ? 'border-gray-100 opacity-80' : 'border-blue-100 ring-1 ring-blue-50'}
              `}>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-mono text-base font-bold text-gray-800">{order.orderNumber}</span>
                    {order.status === 'PENDING'
                      ? <span className="px-2.5 py-0.5 bg-yellow-100 text-yellow-700 text-[10px] font-black rounded-full flex items-center gap-1 uppercase tracking-wider"><Clock className="w-3 h-3" /> Pendiente</span>
                      : <span className="px-2.5 py-0.5 bg-green-100 text-green-700 text-[10px] font-black rounded-full flex items-center gap-1 uppercase tracking-wider"><CheckCircle className="w-3 h-3" /> Completada</span>
                    }
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                    <span className="flex items-center gap-1"><Calendar className="w-4 h-4 text-gray-300" /> {new Date(order.date).toLocaleDateString()}</span>
                    {order.businessPartner && (
                      <span className="font-semibold text-gray-700 flex items-center gap-1"><Truck className="w-4 h-4 text-blue-400" /> {order.businessPartner.name}</span>
                    )}
                    <span className="flex items-center gap-1 font-bold text-blue-600 bg-blue-50 px-2 rounded-md">${Number(order.totalAmount).toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setViewingOrder(order)}
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors border border-transparent hover:border-blue-100"
                    title="Ver Detalle"
                  >
                    <Eye className="w-5 h-5" />
                  </button>

                  {order.status === 'PENDING' && (
                    <button
                      onClick={() => handleReceiveClick(order)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all flex items-center gap-2 hover:translate-x-1"
                    >
                      Recibir <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* LADO DERECHO: Entradas Recientes (Incomings) */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden h-fit">
          <div className="p-6 border-b bg-gray-50/50 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <History className="w-5 h-5 text-green-500" /> Entradas (Incomings)
              </h2>
              <div className="px-3 py-1 bg-green-100 text-green-700 text-[10px] font-bold rounded-full uppercase">Stock Actualizado</div>
            </div>

            <div className="flex bg-gray-100 p-1 rounded-xl w-fit">
              <button
                onClick={() => setIncomingsTab('pending')}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${incomingsTab === 'pending' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Pendientes
              </button>
              <button
                onClick={() => setIncomingsTab('history')}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${incomingsTab === 'history' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Historial
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3">Producto / Fecha Rec.</th>
                  <th className="px-6 py-3 text-right">Cant.</th>
                  <th className="px-6 py-3 text-right">Subtotal</th>
                  <th className="px-6 py-3">Ubicación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(() => {
                  const filtered = movements.filter(m => {
                    if (incomingsTab === 'pending') {
                      return !m.batch?.location || m.batch.location === 'RECEPCIÓN';
                    }
                    return true;
                  });

                  if (filtered.length === 0) {
                    return (
                      <tr>
                        <td colSpan={4} className="px-6 py-10 text-center text-gray-400 text-sm italic">
                          {incomingsTab === 'pending' ? 'No hay entradas pendientes de ubicación' : 'No hay registros de entrada'}
                        </td>
                      </tr>
                    );
                  }

                  return filtered.map((m: any) => (
                    <tr
                      key={m.id}
                      onClick={() => handleMovementClick(m)}
                      className="hover:bg-blue-50/30 cursor-pointer transition-colors group"
                    >
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{m.product?.description}</div>
                        <div className="text-[10px] text-gray-400 flex items-center gap-2 mt-0.5">
                          <span className="flex items-center gap-0.5"><History className="w-3 h-3" /> {new Date(m.createdAt).toLocaleDateString()}</span>
                          {m.order && <span className="bg-gray-100 px-1.5 rounded">PO: {m.order.orderNumber} ({new Date(m.order.date).toLocaleDateString()})</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono font-bold text-gray-700">+{Number(m.quantity)}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono font-bold text-blue-600">${Number(m.totalPrice).toLocaleString()}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className={`p-1 rounded-md ${(!m.batch?.location || m.batch.location === 'RECEPCIÓN') ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'}`}>
                            <MapPin className="w-3.5 h-3.5" />
                          </div>
                          <span className={`text-xs font-bold ${(!m.batch?.location || m.batch.location === 'RECEPCIÓN') ? 'text-amber-700' : 'text-green-700'}`}>
                            {m.batch?.location || 'RECEPCIÓN'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* --- MODAL NUEVA ORDEN --- */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4 scale-in-center">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col border border-gray-100">
            <div className="p-8 border-b flex justify-between items-center sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-2xl font-black text-gray-900">Nueva Orden de Compra</h3>
                <p className="text-sm text-gray-400 mt-1">Completa los datos para emitir una nueva orden externa.</p>
              </div>
              <button onClick={() => setIsCreateModalOpen(false)} className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-all">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="p-8 space-y-8 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-sm font-bold text-gray-700 ml-1">Proveedor *</label>
                    <button
                      type="button"
                      onClick={() => setIsSupplierModalOpen(true)}
                      className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-bold"
                    >
                      <UserPlus className="w-3 h-3" /> Nuevo Proveedor
                    </button>
                  </div>
                  <div className="relative">
                    <Truck className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                    <select
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none cursor-pointer text-gray-800 font-medium"
                      value={newOrder.businessPartnerId}
                      onChange={e => setNewOrder({ ...newOrder, businessPartnerId: e.target.value })}
                      required
                    >
                      <option value="">Seleccione un Proveedor...</option>
                      {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} ({s.taxId})</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5 ml-1">Fecha Esperada</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                    <input type="date" className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none"
                      value={newOrder.expectedDate}
                      onChange={e => setNewOrder({ ...newOrder, expectedDate: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Tabla de Items */}
              <div className="border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
                <div className="flex justify-between items-center px-6 py-4 bg-gray-50/50 border-b">
                  <h4 className="text-sm font-black text-gray-800 uppercase tracking-wider">Productos en la Orden</h4>
                  <button
                    type="button"
                    onClick={() => setIsProductModalOpen(true)}
                    className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-bold"
                  >
                    <PackagePlus className="w-3.5 h-3.5" /> Nuevo Producto
                  </button>
                </div>
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50/30">
                    <tr>
                      <th className="px-6 py-3 text-left text-[11px] font-bold text-gray-400 uppercase tracking-tighter">Producto</th>
                      <th className="px-6 py-3 text-right text-[11px] font-bold text-gray-400 uppercase tracking-tighter w-28">Cantidad</th>
                      <th className="px-6 py-3 text-right text-[11px] font-bold text-gray-400 uppercase tracking-tighter w-36">Costo Unit.</th>
                      <th className="px-6 py-3 text-right text-[11px] font-bold text-gray-400 uppercase tracking-tighter w-36">Subtotal</th>
                      <th className="px-6 py-3 w-12"></th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {newOrder.items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-3">
                          <select
                            className="w-full p-2 bg-transparent border border-gray-100 rounded-lg text-sm font-medium focus:ring-1 focus:ring-blue-500"
                            value={item.productId}
                            onChange={(e) => updateItemRow(idx, 'productId', e.target.value)}
                          >
                            {products.map(p => <option key={p.id} value={p.id}>{p.description} ({p.skuCode})</option>)}
                          </select>
                        </td>
                        <td className="px-6 py-3">
                          <input type="number" min="1" className="w-full p-2 bg-transparent border border-gray-100 rounded-lg text-right text-sm font-bold"
                            value={item.quantity}
                            onChange={(e) => updateItemRow(idx, 'quantity', Number(e.target.value))}
                          />
                        </td>
                        <td className="px-6 py-3">
                          <div className="relative">
                            <span className="absolute left-2 top-2 text-gray-300 text-xs">$</span>
                            <input type="number" min="0" step="0.01" className="w-full p-2 pl-5 bg-transparent border border-gray-100 rounded-lg text-right text-sm font-bold"
                              value={item.price}
                              onChange={(e) => updateItemRow(idx, 'price', Number(e.target.value))}
                            />
                          </div>
                        </td>
                        <td className="px-6 py-3 text-right text-sm font-black text-gray-900">
                          ${(item.quantity * item.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-3 text-center">
                          <button type="button" onClick={() => removeItemRow(idx)} className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                    {newOrder.items.length === 0 && (
                      <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-400 text-sm">No has agregado productos a esta orden</td></tr>
                    )}
                  </tbody>
                  <tfoot className="bg-blue-50/30">
                    <tr>
                      <td colSpan={3} className="px-6 py-4 text-right font-bold text-gray-600">Monto Total Estimado:</td>
                      <td className="px-6 py-4 text-right font-black text-blue-600 text-xl">${calculateTotal().toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <button
                type="button"
                onClick={() => addItemRow()}
                className="w-full py-4 border-2 border-dashed border-gray-200 rounded-2xl text-sm text-gray-400 font-bold hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/30 transition-all flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" /> Agregar Fila de Producto
              </button>

              <div className="pt-6 flex gap-4">
                <button type="button" onClick={() => setIsCreateModalOpen(false)} className="flex-1 px-8 py-4 text-gray-500 font-bold hover:bg-gray-100 rounded-2xl transition-all">Cancelar</button>
                <button type="submit" className="flex-1 px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl shadow-xl shadow-blue-500/30 transition-all transform active:scale-95">GENERAR ORDEN DE COMPRA</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL VER DETALLE --- */}
      {viewingOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col border border-gray-100">
            <div className="p-8 border-b flex justify-between items-center bg-gray-50/50">
              <div>
                <h3 className="text-2xl font-black text-gray-900">Resumen de Orden</h3>
                <p className="text-sm text-gray-500 font-mono mt-1">{viewingOrder.orderNumber} • {new Date(viewingOrder.date).toLocaleDateString()}</p>
              </div>
              <button onClick={() => setViewingOrder(null)} className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-white transition-all"><X className="w-6 h-6" /></button>
            </div>
            <div className="p-8 overflow-y-auto">
              <div className="mb-8 grid grid-cols-2 gap-6">
                <div className="p-5 bg-blue-50/50 rounded-2xl border border-blue-100">
                  <p className="text-xs text-blue-600 font-black uppercase tracking-widest mb-2">Proveedor</p>
                  <p className="font-black text-gray-900 text-lg leading-tight">{viewingOrder.businessPartner?.name || 'N/A'}</p>
                  <p className="text-sm text-blue-400 font-mono mt-1">ID: {viewingOrder.businessPartner?.taxId}</p>
                </div>
                <div className="p-5 bg-gray-900 rounded-2xl shadow-inner text-right relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16" />
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mb-2">Total de Compra</p>
                  <p className="text-3xl font-black text-white">${Number(viewingOrder.totalAmount).toLocaleString()}</p>
                  <p className="text-[10px] text-green-400 font-bold mt-1 tracking-widest uppercase">{viewingOrder.status}</p>
                </div>
              </div>

              <h4 className="font-black text-gray-800 mb-4 px-1 text-sm uppercase tracking-widest">Items Solicitados</h4>
              <div className="border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50/50">
                    <tr>
                      <th className="px-6 py-3 text-left text-[10px] font-black text-gray-400 uppercase">Producto</th>
                      <th className="px-6 py-3 text-right text-[10px] font-black text-gray-400 uppercase">Cant.</th>
                      <th className="px-6 py-3 text-right text-[10px] font-black text-gray-400 uppercase">P. Unit</th>
                      <th className="px-6 py-3 text-right text-[10px] font-black text-gray-400 uppercase">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {viewingOrder.items.map(item => (
                      <tr key={item.id} className="hover:bg-gray-50/30 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-bold text-gray-800 text-sm">{item.product?.description || 'Item'}</p>
                          <p className="text-[10px] text-gray-400 font-mono">{item.product?.skuCode}</p>
                        </td>
                        <td className="px-6 py-4 text-right font-mono font-bold text-gray-700">{item.quantity}</td>
                        <td className="px-6 py-4 text-right font-mono text-gray-500 text-sm">${Number(item.price).toFixed(2)}</td>
                        <td className="px-6 py-4 text-right font-black text-gray-900 text-sm">${(Number(item.quantity) * Number(item.price)).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="p-6 border-t bg-gray-50/50 flex justify-end">
              <button
                onClick={() => setViewingOrder(null)}
                className="px-10 py-3 bg-gray-900 text-white font-black rounded-2xl shadow-lg hover:bg-black transition-all transform active:scale-95"
              >
                CERRAR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL MIGO (RECEPCCIÓN) --- */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[130] p-4 animate-in zoom-in duration-200">
          <div className="bg-white rounded-[2.5rem] shadow-2xl p-10 w-full max-w-md border border-gray-100">
            <div className="w-16 h-16 bg-blue-100 rounded-3xl flex items-center justify-center mb-6">
              <Truck className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="text-3xl font-black text-gray-900 leading-tight">Recepción de Mercancía</h3>
            <p className="text-gray-400 mt-2 font-medium">
              Orden <span className="text-blue-600 font-mono font-black">{selectedOrder.orderNumber}</span>.
              Valida los datos físicos del envío a ingresar.
            </p>

            <div className="mt-8 space-y-5">
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Ubicación Destino</label>
                <div className="relative group">
                  <MapPin className="absolute left-4 top-4 text-gray-300 group-focus-within:text-blue-500 transition-colors w-5 h-5" />
                  <input
                    type="text"
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-bold text-gray-800"
                    placeholder="Ej: ALMACEN-A"
                    value={entryForm.location}
                    onChange={(e) => setEntryForm({ ...entryForm, location: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Fecha de Vencimiento (Lote)</label>
                <div className="relative group">
                  <Calendar className="absolute left-4 top-4 text-gray-300 group-focus-within:text-blue-500 transition-colors w-5 h-5" />
                  <input
                    type="date"
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-bold text-gray-800"
                    value={entryForm.expiry}
                    onChange={(e) => setEntryForm({ ...entryForm, expiry: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="mt-10 flex gap-4">
              <button
                onClick={() => setSelectedOrder(null)}
                className="flex-1 py-4 text-gray-400 hover:text-gray-600 font-black tracking-widest text-xs uppercase"
              >
                Cancelar
              </button>
              <button
                onClick={submitMigo}
                className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-[1.25rem] font-black shadow-xl shadow-blue-500/40 transition-all hover:scale-105 active:scale-95"
              >
                CONFIRMAR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALES SECUNDARIOS */}
      <CreateSupplierModal
        isOpen={isSupplierModalOpen}
        onClose={() => setIsSupplierModalOpen(false)}
        onSuccess={(s) => {
          setSuppliers([...suppliers, s]);
          setNewOrder({ ...newOrder, businessPartnerId: s.id });
        }}
        companyId={user?.companyId || ''}
      />

      <CreateProductModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        onSuccess={(p) => {
          setProducts([...products, p]);
          addItemRow(p.id);
        }}
        companyId={user?.companyId || ''}
      />

      <LocationModal
        isOpen={isLocationModalOpen}
        onClose={() => { setIsLocationModalOpen(false); setSelectedMovement(null); }}
        onConfirm={handleUpdateLocation}
        currentLocation={selectedMovement?.batch?.location}
      />
    </div>
  );
}