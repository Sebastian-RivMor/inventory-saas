"use client";

import { useEffect, useState } from 'react';
import { InventoryService } from '@/services/inventory.service';
import { DollarSign, Package, AlertTriangle, RefreshCw, BarChart3, MapPin, TrendingUp, Info } from 'lucide-react';
import { useAuth } from '@/providers/AuthContext';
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
  const { user } = useAuth();
  const [valuationData, setValuationData] = useState<ValuationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const effectiveCompanyId = user?.companyId || COMPANY_ID;

  useEffect(() => {
    if (effectiveCompanyId) {
      fetchValuationData();
    }
  }, [effectiveCompanyId]);

  const fetchValuationData = async () => {
    if (!effectiveCompanyId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await InventoryService.getInventoryValuation(effectiveCompanyId);
      setValuationData(data);
    } catch (err) {
      console.error("Error fetching valuation data:", err);
      setError("No se pudo cargar el reporte de valoración. Verifique su conexión o sesión.");
    } finally {
      setLoading(false);
    }
  };

  const totalInventoryValue = valuationData.reduce((sum, item) => sum + item.totalValue, 0);
  const totalItems = valuationData.reduce((sum, item) => sum + item.totalQuantity, 0);
  const highestValueProduct = valuationData.length > 0
    ? [...valuationData].sort((a, b) => b.totalValue - a.totalValue)[0]
    : null;

  return (
    <div className="p-8 bg-[#f8fafc] min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-2 bg-blue-600 rounded-lg">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Valoración de Inventario</h1>
          </div>
          <p className="text-slate-500 font-medium">Análisis financiero en tiempo real de tus activos físicos.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex flex-col items-end mr-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Última Actualización</span>
            <span className="text-xs font-bold text-slate-600">{new Date().toLocaleTimeString()}</span>
          </div>
          <button
            onClick={fetchValuationData}
            disabled={loading}
            className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-700 text-sm font-bold shadow-sm transition-all active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Actualizar
          </button>
        </div>
      </div>

      {/* Main KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-5 group hover:shadow-md transition-all">
          <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
            <DollarSign className="w-8 h-8" />
          </div>
          <div>
            <p className="text-xs font-black text-slate-400 uppercase tracking-wider mb-1">Valor Total en Stock</p>
            <h3 className="text-2xl font-black text-slate-900">
              {loading ? "..." : `$${totalInventoryValue.toLocaleString()}`}
            </h3>
            <div className="flex items-center gap-1 mt-1">
              <TrendingUp className="w-3 h-3 text-emerald-500" />
              <span className="text-[10px] font-bold text-emerald-600">Activo Financiero</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-5 group hover:shadow-md transition-all">
          <div className="p-4 bg-purple-50 text-purple-600 rounded-2xl group-hover:bg-purple-600 group-hover:text-white transition-colors">
            <Package className="w-8 h-8" />
          </div>
          <div>
            <p className="text-xs font-black text-slate-400 uppercase tracking-wider mb-1">Unidades Totales</p>
            <h3 className="text-2xl font-black text-slate-900">
              {loading ? "..." : `${totalItems.toLocaleString()} un.`}
            </h3>
            <p className="text-[10px] font-bold text-slate-500 mt-1 flex items-center gap-1">
              <Info className="w-3 h-3" /> Distribuidos en Lotes
            </p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-5 group hover:shadow-md transition-all">
          <div className="p-4 bg-amber-50 text-amber-600 rounded-2xl group-hover:bg-amber-600 group-hover:text-white transition-colors">
            <TrendingUp className="w-8 h-8" />
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-black text-slate-400 uppercase tracking-wider mb-1">Producto de Mayor Valor</p>
            <h3 className="text-lg font-black text-slate-900 truncate" title={highestValueProduct?.description}>
              {loading ? "..." : (highestValueProduct?.description || "N/A")}
            </h3>
            <p className="text-xs font-bold text-amber-600 mt-1">
              {loading ? "" : `$${highestValueProduct?.totalValue.toLocaleString()}`}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 bg-white rounded-3xl border border-dashed border-slate-200">
            <div className="w-12 h-12 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin mb-4" />
            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Analizando Datos...</p>
          </div>
        ) : error ? (
          <div className="text-center py-20 bg-red-50 rounded-3xl border border-red-100 text-red-700">
            <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-red-400" />
            <h4 className="text-xl font-black mb-2">Error de Conexión</h4>
            <p className="font-medium opacity-80">{error}</p>
            <button onClick={fetchValuationData} className="mt-6 px-6 py-2 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors">
              Reintentar
            </button>
          </div>
        ) : valuationData.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-3xl border border-dashed border-slate-200">
            <Package className="w-20 h-20 text-slate-100 mx-auto mb-4" />
            <h4 className="text-xl font-black text-slate-400">Sin Inventario Valorable</h4>
            <p className="text-slate-400 font-medium max-w-sm mx-auto mt-2">
              No hay productos con stock positivo para generar este reporte financiero.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-8 py-6 border-b flex items-center justify-between bg-slate-50/50">
              <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest">Detalle por Producto</h4>
              <span className="text-[11px] font-bold text-slate-500 bg-slate-200 px-2.5 py-1 rounded-full">{valuationData.length} SKUs</span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-white">
                  <tr>
                    <th className="px-8 py-4 text-left text-[11px] font-black text-slate-400 uppercase tracking-tighter">SKU</th>
                    <th className="px-8 py-4 text-left text-[11px] font-black text-slate-400 uppercase tracking-tighter">Descripción del Producto</th>
                    <th className="px-8 py-4 text-right text-[11px] font-black text-slate-400 uppercase tracking-tighter w-40">Stock Físico</th>
                    <th className="px-8 py-4 text-right text-[11px] font-black text-slate-400 uppercase tracking-tighter w-48">Valor Proyectado</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-50">
                  {valuationData.map((item) => (
                    <tr key={item.productId} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-5 whitespace-nowrap">
                        <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg font-mono text-xs font-bold border border-slate-200">
                          {item.skuCode}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{item.description}</div>
                        <div className="text-[10px] text-slate-400 font-bold mt-0.5">Vía {user?.valuationMethod || 'PROMEDIO'}</div>
                      </td>
                      <td className="px-8 py-5 text-right whitespace-nowrap">
                        <div className="text-sm font-black text-slate-700">{item.totalQuantity} un.</div>
                        <div className={`text-[10px] font-bold ${item.totalQuantity <= item.minStockLevel ? 'text-rose-500' : 'text-emerald-500'}`}>
                          {item.totalQuantity <= item.minStockLevel ? 'BAJO MÍNIMO' : 'STOCK ÓPTIMO'}
                        </div>
                      </td>
                      <td className="px-8 py-5 text-right whitespace-nowrap">
                        <div className="text-base font-black text-blue-700 tracking-tight">
                          ${item.totalValue.toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-400 font-bold">Costo Acumulado</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
