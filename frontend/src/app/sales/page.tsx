"use client";

import { useEffect, useState } from 'react';
import { InventoryService, Product } from '@/services/inventory.service';
import { ShoppingCart, ArrowRight, CheckCircle, Package, AlertTriangle } from 'lucide-react';

import { useAuth } from '@/providers/AuthContext';

export default function SalesPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Formulario
  const [selectedSku, setSelectedSku] = useState('');
  const [quantity, setQuantity] = useState(1);

  // Resultado de la venta (Ticket)
  const [saleResult, setSaleResult] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.companyId) loadProducts();
  }, [user]);

  const loadProducts = async () => {
    if (!user?.companyId) return;
    try {
      const data = await InventoryService.getAll(user.companyId);
      setProducts(data);
      if (data.length > 0) setSelectedSku(data[0].skuCode);
    } catch (error) {
      console.error("Error cargando productos", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.companyId || !user?.id) return;
    setError('');
    setSaleResult(null);

    try {
      const result = await InventoryService.registerExit(user.companyId, selectedSku, quantity, user.id);
      setSaleResult(result); // Guardamos el "Ticket" que devuelve el backend
      loadProducts(); // Recargamos para actualizar el stock disponible en el selector
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al procesar la salida');
    }
  };

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <ShoppingCart className="w-8 h-8 text-blue-600" /> Salida de Mercancía (Ventas)
        </h1>
        <p className="text-gray-500">El sistema aplicará lógica FIFO para descontar los lotes más antiguos automáticamente.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Columna Izquierda: Formulario */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-fit">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Registrar Salida</h2>

          <form onSubmit={handleSale} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Producto</label>
              <select
                className="w-full p-3 border rounded-lg bg-gray-50 focus:ring-2 focus:ring-blue-500 outline-none"
                value={selectedSku}
                onChange={(e) => setSelectedSku(e.target.value)}
              >
                {products.map(p => {
                  const totalStock = p.batches.reduce((sum, b) => sum + Number(b.quantity), 0);
                  return (
                    <option key={p.id} value={p.skuCode}>
                      {p.description} (Stock: {totalStock})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cantidad a Retirar</label>
              <input
                type="number"
                min="1"
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-lg transition-all flex justify-center items-center gap-2"
            >
              Procesar Salida <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Columna Derecha: Resultado (Ticket de Trazabilidad) */}
        <div className="space-y-4">
          {saleResult ? (
            <div className="bg-white p-6 rounded-xl shadow-lg border-2 border-green-100 animate-in fade-in slide-in-from-bottom-4">
              <div className="flex items-center gap-3 mb-4 text-green-700">
                <CheckCircle className="w-8 h-8" />
                <h3 className="text-xl font-bold">¡Salida Exitosa!</h3>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg mb-4">
                <p className="text-sm text-gray-500">Resumen de operación:</p>
                <p className="font-mono text-lg font-bold text-gray-900">
                  Total Retirado: {quantity} unidades
                </p>
              </div>

              <h4 className="font-medium text-gray-700 mb-2">Detalle de Lotes Afectados (FIFO):</h4>
              <div className="space-y-2">
                {saleResult.movements.map((mov: any, index: number) => (
                  <div key={index} className="flex justify-between items-center p-3 bg-blue-50 border border-blue-100 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white rounded-full text-blue-600">
                        <Package className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase font-bold">Se descontaron</p>
                        <p className="font-bold text-gray-900">{mov.quantity} un.</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Del Lote ID</p>
                      <p className="font-mono text-xs text-gray-600">{mov.batchId.substring(0, 15)}...</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl p-10">
              <ShoppingCart className="w-16 h-16 mb-4 opacity-20" />
              <p>Realiza una venta para ver el desglose de lotes.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}