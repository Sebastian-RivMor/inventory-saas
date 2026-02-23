"use client";

import { useEffect, useState } from 'react';
import { InventoryService, Product } from '@/services/inventory.service';
import { ShoppingCart, ArrowRight, CheckCircle, Package, AlertTriangle, RefreshCw } from 'lucide-react';
import { useAuth } from '@/providers/AuthContext';

export default function SalesPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Formulario
  const [selectedSku, setSelectedSku] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [clientName, setClientName] = useState('');
  const [clientTaxId, setClientTaxId] = useState('');

  // Resultado de la venta (Ticket)
  const [saleResult, setSaleResult] = useState<any>(null);
  const [recentSales, setRecentSales] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.companyId) {
      loadProducts();
      loadHistory();
    }
  }, [user]);

  const loadProducts = async () => {
    if (!user?.companyId) return;
    try {
      const data = await InventoryService.getAll(user.companyId);
      setProducts(data);
      if (data.length > 0 && !selectedSku) setSelectedSku(data[0].skuCode);
    } catch (error) {
      console.error("Error cargando productos", error);
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    if (!user?.companyId) return;
    try {
      const movs = await InventoryService.getMovementHistory(user.companyId);
      // Filtrar por salidas recientes
      const sales = movs.filter((m: any) => m.type === 'SALIDA').slice(0, 5);
      setRecentSales(sales);
    } catch (e) {
      console.error("Error cargando histórico", e);
    }
  };

  const handleSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.companyId || !user?.id) return;
    setError('');
    setSaleResult(null);

    try {
      const result = await InventoryService.registerExit(
        user.companyId,
        selectedSku,
        quantity,
        user.id,
        { name: clientName, taxId: clientTaxId }
      );
      setSaleResult(result);
      setClientName('');
      setClientTaxId('');
      loadProducts();
      loadHistory();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al procesar la salida');
    }
  };

  return (
    <div className="p-4 md:p-8 bg-transparent min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <ShoppingCart className="w-8 h-8 text-blue-600" /> Salida de Mercancía (Ventas)
        </h1>
        <p className="text-gray-500 text-sm">Registro de ventas directas con identificación de cliente.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">

        {/* Columna Izquierda: Formulario (2/3 en desktop) */}
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-6">Nueva Venta</h2>

            <form onSubmit={handleSale} className="space-y-6">
              {/* Sección Cliente */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-blue-50/50 dark:bg-blue-900/10 p-4 rounded-xl border border-blue-100/50 dark:border-blue-800/30">
                <div className="md:col-span-2">
                  <p className="text-xs font-bold text-blue-600 uppercase mb-2">Identificación del Cliente</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre / Razón Social</label>
                  <input
                    type="text"
                    placeholder="Ej. Juan Pérez o Empresa S.A."
                    className="w-full p-2.5 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">DNI / RUC</label>
                  <input
                    type="text"
                    placeholder="Opcional"
                    className="w-full p-2.5 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    value={clientTaxId}
                    onChange={(e) => setClientTaxId(e.target.value)}
                  />
                </div>
              </div>

              {/* Sección Producto */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Producto</label>
                  <select
                    className="w-full p-2.5 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    value={selectedSku}
                    onChange={(e) => setSelectedSku(e.target.value)}
                  >
                    {products.map(p => {
                      const totalStock = p.batches.reduce((sum, b) => sum + Number(b.quantity), 0);
                      return (
                        <option key={p.id} value={p.skuCode}>
                          {p.description} (Disponible: {totalStock})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cantidad</label>
                  <input
                    type="number"
                    min="1"
                    className="w-full p-2.5 border rounded-lg dark:bg-slate-700 dark:border-slate-600 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all font-bold"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm flex items-center gap-2 animate-pulse">
                  <AlertTriangle className="w-4 h-4" /> {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || products.length === 0}
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 transition-all flex justify-center items-center gap-2 group disabled:opacity-50"
              >
                Procesar Salida <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </form>
          </div>

          {/* Resultado del Ticket */}
          {saleResult && (
            <div className="bg-green-50 dark:bg-green-900/10 p-6 rounded-2xl border-2 border-green-100 dark:border-green-800 shadow-xl animate-in fade-in slide-in-from-top-4">
              <div className="flex items-center gap-3 mb-4 text-green-700 dark:text-green-400">
                <CheckCircle className="w-8 h-8" />
                <div>
                  <h3 className="text-xl font-bold">¡Salida de Mercancía Exitosa!</h3>
                  <p className="text-sm opacity-80">Se ha actualizado el stock de {selectedSku}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm">
                  <p className="text-xs text-gray-500 uppercase font-bold mb-1">Cliente</p>
                  <p className="font-bold text-gray-900 dark:text-white">{saleResult.movements[0]?.client || 'Venta Mostrador'}</p>
                </div>
                <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm text-right">
                  <p className="text-xs text-gray-500 uppercase font-bold mb-1">Total Retirado</p>
                  <p className="font-bold text-2xl text-blue-600">{quantity} un.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Columna Derecha: Historial Lateral */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 h-full">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-gray-400" /> Últimas Ventas
              </h3>
              <button onClick={loadHistory} className="text-blue-500 hover:rotate-180 transition-transform duration-500 p-1">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {recentSales.length === 0 ? (
                <div className="text-center py-10 text-gray-400">
                  <ShoppingCart className="w-10 h-10 mx-auto mb-2 opacity-20" />
                  <p className="text-xs">No hay ventas recientes.</p>
                </div>
              ) : (
                recentSales.map((sale: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-xl border border-gray-50 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                    <div className="flex justify-between items-start mb-1">
                      <p className="text-xs font-bold text-gray-900 dark:text-white truncate max-w-[150px]">
                        {sale.client || 'Mostrador'}
                      </p>
                      <span className="text-[10px] font-bold text-gray-400">
                        {new Date(sale.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="flex justify-between items-end">
                      <div>
                        <p className="text-xs text-gray-500 truncate">{sale.product?.description || 'Producto'}</p>
                        <p className="text-[10px] text-blue-500 font-mono">{sale.product?.skuCode}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-orange-600">-{Number(sale.quantity)}</p>
                        <p className="text-[9px] text-gray-400">Total: ${Number(sale.totalPrice || 0).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}