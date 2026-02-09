"use client";

import { useEffect, useState } from 'react';
import { InventoryService } from '@/services/inventory.service';
import { DollarSign, Package, AlertTriangle, RefreshCw } from 'lucide-react';
import { COMPANY_ID } from '@/lib/constants';

// Define interface for valuation report item
interface ValuationItem {
  productId: string;
  skuCode: string;
  description: string;
  minStockLevel: number;
  maxStockLevel?: number;
  totalQuantity: number;
  totalValue: number;
}

export default function ValuationReportPage() {
  const [valuationData, setValuationData] = useState<ValuationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchValuationData();
  }, []);

  const fetchValuationData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await InventoryService.getInventoryValuation(COMPANY_ID);
      setValuationData(data);
    } catch (err) {
      console.error("Error fetching valuation data:", err);
      setError("No se pudo cargar el reporte de valoración.");
    } finally {
      setLoading(false);
    }
  };

  const totalInventoryValue = valuationData.reduce((sum, item) => sum + item.totalValue, 0);

  return (
    <div className="p-8 bg-transparent min-h-screen">
      {/* Cabecera */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Reporte de Valoración de Inventario</h1>
          <p className="text-gray-500 dark:text-gray-400">Análisis detallado del valor de tu stock.</p>
        </div>
        <button
          onClick={fetchValuationData}
          className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-900 dark:text-gray-100 text-sm font-medium transition-colors"
        >
          <RefreshCw className="w-4 h-4" /> Actualizar
        </button>
      </div>

      {/* Resumen General */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 mb-6 flex items-center space-x-4">
        <div className="p-3 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
          <DollarSign className="w-8 h-8 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Valor Total del Inventario</p>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            {loading ? "..." : `$${totalInventoryValue.toLocaleString()}`}
          </h3>
        </div>
      </div>

      {/* Contenido principal */}
      {loading ? (
        <p className="text-center text-gray-500 dark:text-gray-400 py-10">Cargando reporte de valoración...</p>
      ) : error ? (
        <div className="text-center py-10 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-700 text-red-700 dark:text-red-300">
          <AlertTriangle className="w-12 h-12 mx-auto mb-3" />
          <p>{error}</p>
        </div>
      ) : valuationData.length === 0 ? (
        <div className="text-center py-10 bg-white dark:bg-slate-800 rounded-xl border border-dashed border-gray-300 dark:border-slate-700">
          <Package className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">No se encontraron productos en el inventario.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
            <thead className="bg-gray-50 dark:bg-slate-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">SKU</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Producto</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Stock Total</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Valor Total</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-800 divide-y divide-gray-200 dark:divide-slate-700">
              {valuationData.map((item) => (
                <tr key={item.productId} className="hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600 dark:text-gray-300">{item.skuCode}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">{item.description}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900 dark:text-gray-100">{item.totalQuantity} un.</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium text-gray-900 dark:text-gray-100">${item.totalValue.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
