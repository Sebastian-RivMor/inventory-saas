"use client";

import { useEffect, useState } from 'react';
import { OrderService, Order, CreateOrderDto } from '@/services/order.service';
import { BusinessPartnerService, BusinessPartner } from '@/services/business-partner.service';
import { InventoryService, Product } from '@/services/inventory.service';
import { Truck, CheckCircle, Clock, MapPin, Calendar, Package, Plus, Trash2, X, Eye, DollarSign } from 'lucide-react';

import { useAuth } from '@/providers/AuthContext';

export default function PurchasesPage() {
  const { user } = useAuth();

  // Data State
  const [orders, setOrders] = useState<Order[]>([]);
  const [suppliers, setSuppliers] = useState<BusinessPartner[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null); // For MIGO (Receive)
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null); // For View Details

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
  const [entryForm, setEntryForm] = useState({ location: 'ZONA-A', expiry: '2026-12-31' });

  useEffect(() => {
    if (user?.companyId) {
      loadInitialData();
    }
  }, [user]);

  const loadInitialData = async () => {
    if (!user?.companyId) return;
    setLoading(true);
    try {
      const [ordersData, suppliersData, productsData] = await Promise.all([
        OrderService.getAll(user.companyId),
        BusinessPartnerService.getAll(user.companyId, 'SUPPLIER'),
        InventoryService.getAll(user.companyId)
      ]);

      // Sort PENDING first
      setOrders(ordersData.sort((a, b) => (a.status === 'PENDING' ? -1 : 1)));
      setSuppliers(suppliersData);
      setProducts(productsData);
    } catch (error) {
      console.error("Error cargando datos", error);
    } finally {
      setLoading(false);
    }
  };

  const loadOrders = async () => {
    if (!user?.companyId) return;
    const data = await OrderService.getAll(user.companyId);
    setOrders(data.sort((a, b) => (a.status === 'PENDING' ? -1 : 1)));
  };

  // --- Handlers para Creación de Orden ---

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.companyId || !user?.id) return;
    if (newOrder.items.length === 0) return alert("Agrega al menos un producto");

    try {
      const dto: CreateOrderDto = {
        companyId: user.companyId,
        userId: user.id,
        businessPartnerId: newOrder.businessPartnerId,
        type: 'PURCHASE',
        items: newOrder.items,
        expectedDate: newOrder.expectedDate
      };

      await OrderService.create(dto);
      alert("Orden de Compra creada existosamente");
      setIsCreateModalOpen(false);
      setNewOrder({ businessPartnerId: '', items: [], expectedDate: '' }); // Reset
      loadOrders();
    } catch (error) {
      console.error(error);
      alert("Error al crear la orden");
    }
  };

  const addItemRow = () => {
    if (products.length === 0) return;
    setNewOrder({
      ...newOrder,
      items: [...newOrder.items, { productId: products[0].id, quantity: 1, price: 0 }]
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
    if (!selectedOrder || !user?.companyId || !user?.id) return;

    // Tomamos el primer item de la orden para simplificar el MVP
    // (En un sistema real iteraríamos por cada item)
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

      alert("✅ ¡Recepción Exitosa! Stock actualizado.");
      setSelectedOrder(null);
      loadOrders(); // Recargar para ver que la orden cambie a COMPLETED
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
          <p className="text-gray-500">Monitor de Órdenes de Compra y Recepción (MIGO)</p>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-md transition-all"
        >
          <Plus className="w-5 h-5" /> Nueva Orden
        </button>
      </div>

      {/* Lista de Órdenes */}
      <div className="grid gap-6">
        {loading ? <p className="text-center text-gray-500">Cargando órdenes...</p> : orders.map((order) => (
          <div key={order.id} className={`bg-white rounded-xl shadow-sm border p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4
            ${order.status === 'COMPLETED' ? 'border-gray-200 opacity-75' : 'border-blue-200 ring-1 ring-blue-50'}
          `}>

            {/* Info Orden */}
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <span className="font-mono text-lg font-bold text-gray-800">{order.orderNumber}</span>
                {order.status === 'PENDING'
                  ? <span className="px-3 py-1 bg-yellow-100 text-yellow-700 text-xs font-bold rounded-full flex items-center gap-1"><Clock className="w-3 h-3" /> PENDIENTE</span>
                  : <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full flex items-center gap-1"><CheckCircle className="w-3 h-3" /> COMPLETADA</span>
                }
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> {new Date(order.date).toLocaleDateString()}</span>
                {order.businessPartner && (
                  <span className="font-semibold text-gray-700 flex items-center gap-1"><Truck className="w-4 h-4" /> {order.businessPartner.name}</span>
                )}
                <span className="flex items-center gap-1 font-medium text-gray-900"><DollarSign className="w-4 h-4 text-gray-400" /> Total: ${Number(order.totalAmount).toLocaleString()}</span>
              </div>
            </div>

            {/* Acciones */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setViewingOrder(order)}
                className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="Ver Detalle"
              >
                <Eye className="w-5 h-5" />
              </button>

              {order.status === 'PENDING' && (
                <button
                  onClick={() => handleReceiveClick(order)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow transition-all flex items-center gap-2"
                >
                  <Truck className="w-4 h-4" /> Recibir (MIGO)
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* --- MODAL NUEVA ORDEN --- */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col">
            <div className="p-6 border-b flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="text-xl font-bold text-gray-900">Nueva Orden de Compra</h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-gray-400 hover:text-red-500"><X /></button>
            </div>

            <form onSubmit={handleCreateOrder} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Proveedor *</label>
                  <select
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={newOrder.businessPartnerId}
                    onChange={e => setNewOrder({ ...newOrder, businessPartnerId: e.target.value })}
                    required
                  >
                    <option value="">Seleccione un Proveedor...</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} ({s.taxId})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Esperada</label>
                  <input type="date" className="w-full p-2 border rounded-lg"
                    value={newOrder.expectedDate}
                    onChange={e => setNewOrder({ ...newOrder, expectedDate: e.target.value })}
                  />
                </div>
              </div>

              {/* Tabla de Items */}
              <div className="border rounded-xl  overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Producto</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase w-24">Cant.</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase w-32">Costo Unit.</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase w-32">Subtotal</th>
                      <th className="px-4 py-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {newOrder.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-2">
                          <select
                            className="w-full p-1 border rounded text-sm"
                            value={item.productId}
                            onChange={(e) => updateItemRow(idx, 'productId', e.target.value)}
                          >
                            {products.map(p => <option key={p.id} value={p.id}>{p.description} ({p.skuCode})</option>)}
                          </select>
                        </td>
                        <td className="px-4 py-2">
                          <input type="number" min="1" className="w-full p-1 border rounded text-right text-sm"
                            value={item.quantity}
                            onChange={(e) => updateItemRow(idx, 'quantity', Number(e.target.value))}
                          />
                        </td>
                        <td className="px-4 py-2">
                          <input type="number" min="0" step="0.01" className="w-full p-1 border rounded text-right text-sm"
                            value={item.price}
                            onChange={(e) => updateItemRow(idx, 'price', Number(e.target.value))}
                          />
                        </td>
                        <td className="px-4 py-2 text-right text-sm font-medium text-gray-900">
                          ${(item.quantity * item.price).toFixed(2)}
                        </td>
                        <td className="px-4 py-2 text-center">
                          <button type="button" onClick={() => removeItemRow(idx)} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                    {newOrder.items.length === 0 && (
                      <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400 text-sm">No has agregado productos</td></tr>
                    )}
                  </tbody>
                  <tfoot className="bg-gray-50">
                    <tr>
                      <td colSpan={3} className="px-4 py-3 text-right font-bold text-gray-700">Total Estimado:</td>
                      <td className="px-4 py-3 text-right font-bold text-blue-600 text-lg">${calculateTotal().toFixed(2)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <button type="button" onClick={addItemRow} className="text-sm text-blue-600 font-medium hover:underline flex items-center gap-1">
                <Plus className="w-4 h-4" /> Agregar Producto
              </button>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setIsCreateModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
                <button type="submit" className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow">Crear Orden</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL VER DETALLE --- */}
      {viewingOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b flex justify-between items-center bg-gray-50 rounded-t-2xl">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Orden {viewingOrder.orderNumber}</h3>
                <p className="text-sm text-gray-500">{new Date(viewingOrder.date).toLocaleDateString()} - {viewingOrder.status}</p>
              </div>
              <button onClick={() => setViewingOrder(null)} className="text-gray-400 hover:text-gray-600"><X /></button>
            </div>
            <div className="p-6">
              <div className="mb-6 grid grid-cols-2 gap-4">
                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="text-xs text-blue-600 font-bold uppercase">Proveedor</p>
                  <p className="font-medium text-gray-900">{viewingOrder.businessPartner?.name || 'N/A'}</p>
                  <p className="text-xs text-gray-500">{viewingOrder.businessPartner?.taxId}</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg text-right">
                  <p className="text-xs text-green-600 font-bold uppercase">Total</p>
                  <p className="text-2xl font-bold text-gray-900">${Number(viewingOrder.totalAmount).toLocaleString()}</p>
                </div>
              </div>

              <h4 className="font-bold text-gray-800 mb-3">Items Solicitados</h4>
              <div className="border rounded-lg overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Producto</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Cant.</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Precio</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {viewingOrder.items.map(item => (
                      <tr key={item.id}>
                        <td className="px-4 py-2 text-sm text-gray-700">{item.product?.description || 'Item'}</td>
                        <td className="px-4 py-2 text-right text-sm text-gray-700">{item.quantity}</td>
                        <td className="px-4 py-2 text-right text-sm text-gray-700">${Number(item.price).toFixed(2)}</td>
                        <td className="px-4 py-2 text-right text-sm font-medium text-gray-900">${(Number(item.quantity) * Number(item.price)).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="p-4 border-t bg-gray-50 rounded-b-2xl flex justify-end">
              <button onClick={() => setViewingOrder(null)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal / Formulario Flotante de Recepción (MIGO) */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Recepción de Mercancía (MIGO)</h3>
            <p className="text-sm text-gray-500 mb-6">
              Estás recibiendo la orden <span className="font-mono font-bold">{selectedOrder.orderNumber}</span>.
              Confirma los datos del lote físico.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ubicación en Almacén</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    value={entryForm.location}
                    onChange={(e) => setEntryForm({ ...entryForm, location: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de Vencimiento</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 text-gray-400 w-4 h-4" />
                  <input
                    type="date"
                    className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    value={entryForm.expiry}
                    onChange={(e) => setEntryForm({ ...entryForm, expiry: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="mt-8 flex gap-3">
              <button
                onClick={() => setSelectedOrder(null)}
                className="flex-1 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={submitMigo}
                className="flex-1 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold shadow-lg"
              >
                Confirmar Ingreso
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}