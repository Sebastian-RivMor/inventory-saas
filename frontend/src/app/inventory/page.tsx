"use client";

import { useEffect, useState } from 'react';
import { InventoryService, Product, Batch } from '@/services/inventory.service';
import { Search, Package, MapPin, Calendar, RefreshCw, FileText } from 'lucide-react';
import { COMPANY_ID } from '@/lib/constants'; // Importamos COMPANY_ID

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

  const handleExportCSV = async () => {
    try {
      const response = await fetch(`/api/inventory/export-csv?companyId=${COMPANY_ID}`);
      
      if (!response.ok) {
        throw new Error(`Error en la exportación: ${response.statusText}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'inventario.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url); // Liberar el objeto URL
    } catch (error) {
      console.error("Error al exportar CSV:", error);
      alert("Hubo un error al intentar exportar el inventario. Verifique la consola para más detalles.");
    }
  };

  // Función para determinar el estado del lote (Semáforo)
  const getBatchStatus = (batch: Batch) => {
    if (Number(batch.quantity) === 0) return { label: 'Agotado', color: 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300' };
    
    // Si tuviera fecha de vencimiento, aquí calcularíamos si está por vencer
    // Por ahora, si hay stock, está OK
    return { label: 'Disponible', color: 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-400' };
  };

  // Filtrado simple por nombre o SKU
  const filteredProducts = products.filter(p => 
    p.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.skuCode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 bg-transparent min-h-screen">
      
      {/* Cabecera */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Monitor de Inventario</h1>
          <p className="text-gray-500 dark:text-gray-400">Gestión de Lotes y Ubicaciones en tiempo real</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={loadInventory}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-900 dark:text-gray-100 text-sm font-medium transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> Actualizar
          </button>
          <button 
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 dark:bg-blue-700 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-800 text-sm font-medium transition-colors"
          >
            <FileText className="w-4 h-4" /> Exportar a CSV
          </button>
        </div>
      </div>

      {/* Buscador */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-5 h-5" />
        <input 
          type="text" 
          placeholder="Buscar por SKU o Producto..." 
          className="w-full pl-10 pr-4 py-3 rounded-xl border bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 border-gray-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Tabla de Productos y Lotes */}
      <div className="space-y-6">
        {loading ? (
          <p className="text-center text-gray-500 dark:text-gray-400 py-10">Cargando datos del almacén...</p>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-10 bg-white dark:bg-slate-800 rounded-xl border border-dashed border-gray-300 dark:border-slate-700">
            <Package className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">No se encontraron productos.</p>
          </div>
        ) : (
          filteredProducts.map((product) => (
            <div key={product.id} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 overflow-hidden">
              {/* Cabecera del Producto */}
              <div className="bg-gray-50 dark:bg-slate-700 px-6 py-3 border-b border-gray-100 dark:border-slate-600 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
                    <Package className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-gray-100">{product.description}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">SKU: {product.skuCode}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Mín: {product.minStockLevel} {product.maxStockLevel ? `Máx: ${product.maxStockLevel}` : ''}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wider font-semibold">Stock Total</span>
                  <p className="text-xl font-bold text-gray-900 dark:text-gray-100">
                    {product.batches.reduce((sum, b) => sum + Number(b.quantity), 0)} un.
                  </p>
                </div>
              </div>

              {/* Lista de Lotes (Tabla interna) */}
              <table className="w-full text-sm text-left">
                <thead className="bg-white dark:bg-slate-800 text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-slate-700">
                  <tr>
                    <th className="px-6 py-3 font-medium">Lote / Batch</th>
                    <th className="px-6 py-3 font-medium">Ubicación</th>
                    <th className="px-6 py-3 font-medium">Vencimiento</th>
                    <th className="px-6 py-3 font-medium text-right">Cantidad</th>
                    <th className="px-6 py-3 font-medium text-center">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-slate-700">
                  {product.batches.map((batch) => {
                    const status = getBatchStatus(batch);
                    return (
                      <tr key={batch.id} className="hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors">
                        <td className="px-6 py-3 font-mono text-gray-600 dark:text-gray-300">{batch.batchCode}</td>
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                            <MapPin className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                            {batch.location || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-3 text-gray-500 dark:text-gray-400">
                          {batch.expiryDate ? (
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                              {new Date(batch.expiryDate).toLocaleDateString()}
                            </div>
                          ) : '-'}
                        </td>
                        <td className="px-6 py-3 text-right font-medium text-gray-900 dark:text-gray-100">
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