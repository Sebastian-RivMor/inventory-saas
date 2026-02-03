"use client";

import { useEffect, useState } from 'react';
import { InventoryService, Product, Batch } from '@/services/inventory.service';
import { Search, Package, MapPin, Calendar, RefreshCw } from 'lucide-react';

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Cargar datos al iniciar
  useEffect(() => {
    loadInventory();
  }, []);

  const loadInventory = async () => {
    setLoading(true);
    try {
      const data = await InventoryService.getAll();
      setProducts(data);
    } catch (error) {
      console.error("Error cargando inventario:", error);
    } finally {
      setLoading(false);
    }
  };

  // Función para determinar el estado del lote (Semáforo)
  const getBatchStatus = (batch: Batch) => {
    if (Number(batch.quantity) === 0) return { label: 'Agotado', color: 'bg-gray-100 text-gray-500' };
    
    // Si tuviera fecha de vencimiento, aquí calcularíamos si está por vencer
    // Por ahora, si hay stock, está OK
    return { label: 'Disponible', color: 'bg-green-100 text-green-700' };
  };

  // Filtrado simple por nombre o SKU
  const filteredProducts = products.filter(p => 
    p.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.skuCode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      
      {/* Cabecera */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Monitor de Inventario</h1>
          <p className="text-gray-500">Gestión de Lotes y Ubicaciones en tiempo real</p>
        </div>
        <button 
          onClick={loadInventory}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors"
        >
          <RefreshCw className="w-4 h-4" /> Actualizar
        </button>
      </div>

      {/* Buscador */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input 
          type="text" 
          placeholder="Buscar por SKU o Producto..." 
          className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Tabla de Productos y Lotes */}
      <div className="space-y-6">
        {loading ? (
          <p className="text-center text-gray-500 py-10">Cargando datos del almacén...</p>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-xl border border-dashed border-gray-300">
            <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No se encontraron productos.</p>
          </div>
        ) : (
          filteredProducts.map((product) => (
            <div key={product.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              {/* Cabecera del Producto */}
              <div className="bg-gray-50 px-6 py-3 border-b border-gray-100 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Package className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{product.description}</h3>
                    <p className="text-xs text-gray-500 font-mono">SKU: {product.skuCode}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Stock Total</span>
                  <p className="text-xl font-bold text-gray-900">
                    {product.batches.reduce((sum, b) => sum + Number(b.quantity), 0)} un.
                  </p>
                </div>
              </div>

              {/* Lista de Lotes (Tabla interna) */}
              <table className="w-full text-sm text-left">
                <thead className="bg-white text-gray-500 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-3 font-medium">Lote / Batch</th>
                    <th className="px-6 py-3 font-medium">Ubicación</th>
                    <th className="px-6 py-3 font-medium">Vencimiento</th>
                    <th className="px-6 py-3 font-medium text-right">Cantidad</th>
                    <th className="px-6 py-3 font-medium text-center">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {product.batches.map((batch) => {
                    const status = getBatchStatus(batch);
                    return (
                      <tr key={batch.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-3 font-mono text-gray-600">{batch.batchCode}</td>
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-2 text-gray-600">
                            <MapPin className="w-4 h-4 text-gray-400" />
                            {batch.location || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-3 text-gray-500">
                          {batch.expiryDate ? (
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-gray-400" />
                              {new Date(batch.expiryDate).toLocaleDateString()}
                            </div>
                          ) : '-'}
                        </td>
                        <td className="px-6 py-3 text-right font-medium text-gray-900">
                          {Number(batch.quantity)}
                        </td>
                        <td className="px-6 py-3 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.color}`}>
                            {status.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))
        )}
      </div>
    </div>
  );
}