"use client";

import { useEffect, useState } from 'react';
import { OrderService, Order } from '@/services/order.service';
import { Truck, CheckCircle, Clock, MapPin, Calendar, Package } from 'lucide-react';

export default function PurchasesPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Estado para el formulario de recepción (MIGO)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [entryForm, setEntryForm] = useState({ location: 'ZONA-A', expiry: '2026-12-31' });

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await OrderService.getAll();
      // Ordenamos para ver las PENDING primero
      const sorted = data.sort((a, b) => (a.status === 'PENDING' ? -1 : 1));
      setOrders(sorted);
    } catch (error) {
      console.error("Error cargando órdenes", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReceiveClick = (order: Order) => {
    setSelectedOrder(order);
  };

  const submitMigo = async () => {
    if (!selectedOrder) return;
    
    // Tomamos el primer item de la orden para simplificar el MVP
    // (En un sistema real iteraríamos por cada item)
    const item = selectedOrder.items[0]; 
    if (!item) return alert("Esta orden no tiene items");

    try {
      await OrderService.registerEntry(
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
      </div>

      {/* Lista de Órdenes */}
      <div className="grid gap-6">
        {loading ? <p>Cargando contratos...</p> : orders.map((order) => (
          <div key={order.id} className={`bg-white rounded-xl shadow-sm border p-6 flex justify-between items-center
            ${order.status === 'COMPLETED' ? 'border-gray-200 opacity-75' : 'border-blue-200 ring-1 ring-blue-50'}
          `}>
            
            {/* Info Orden */}
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="font-mono text-lg font-bold text-gray-800">{order.orderNumber}</span>
                {order.status === 'PENDING' 
                  ? <span className="px-3 py-1 bg-yellow-100 text-yellow-700 text-xs font-bold rounded-full flex items-center gap-1"><Clock className="w-3 h-3"/> PENDIENTE</span>
                  : <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full flex items-center gap-1"><CheckCircle className="w-3 h-3"/> COMPLETADA</span>
                }
              </div>
              <p className="text-sm text-gray-500">Fecha: {new Date(order.date).toLocaleDateString()}</p>
              
              {/* Items Preview */}
              <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                <Package className="w-4 h-4" />
                {order.items.length > 0 ? (
                  <span>Producto ID: {order.items[0].productId.substring(0,8)}... (x{order.items[0].quantity} un.)</span>
                ) : <span>Sin items</span>}
              </div>
            </div>

            {/* Acciones */}
            <div>
              {order.status === 'PENDING' && (
                <button 
                  onClick={() => handleReceiveClick(order)}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg shadow-md transition-all flex items-center gap-2"
                >
                  <Truck className="w-4 h-4" /> Recibir Mercancía
                </button>
              )}
              {order.status === 'COMPLETED' && (
                <p className="text-sm text-green-600 font-medium">Inventariado</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal / Formulario Flotante de Recepción */}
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
                    onChange={(e) => setEntryForm({...entryForm, location: e.target.value})}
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
                    onChange={(e) => setEntryForm({...entryForm, expiry: e.target.value})}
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