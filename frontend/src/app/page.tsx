"use client";

import { useEffect, useState } from 'react';
import { InventoryService } from '@/services/inventory.service';
import { DollarSign, Package, AlertTriangle, TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { COMPANY_ID } from '@/lib/constants';
import { useAuth } from '@/providers/AuthContext';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
export default function Dashboard() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState({
    totalValue: 0,
    totalProducts: 0,
    lowStockAlerts: 0,
  });
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.companyId) loadDashboardData();
  }, [user]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // 1. Cargar Productos y Movimientos en paralelo
      const [products, movements] = await Promise.all([
        InventoryService.getAll(user.companyId),
        InventoryService.getMovementHistory(user.companyId)
      ]);

      // --- CALCULO DE KPIs ---
      let calculatedValue = 0;
      let alerts = 0;

      // Validación de array por seguridad
      const safeProducts = Array.isArray(products) ? products : [];

      safeProducts.forEach((product) => {
        // Valor total
        product.batches.forEach((batch) => {
          calculatedValue += Number(batch.quantity) * Number(batch.unitPrice);
        });

        // Alertas de Stock
        const totalStock = product.batches.reduce((sum, b) => sum + Number(b.quantity), 0);
        if (product.minStockLevel > 0 && totalStock <= product.minStockLevel) {
          alerts++;
        }
      });

      // --- CALCULO DEL GRÁFICO (Últimos 7 días) ---
      const processedChart = processMovementsForChart(Array.isArray(movements) ? movements : []);

      setMetrics({
        totalValue: calculatedValue,
        totalProducts: safeProducts.length,
        lowStockAlerts: alerts,
      });
      setChartData(processedChart);

    } catch (error) {
      console.error("Error cargando dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  // Función auxiliar para agrupar movimientos por día
  const processMovementsForChart = (movements: any[]) => {
    const last7Days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i)); // Ordenar de pasado a hoy
      return d.toISOString().split('T')[0];
    });

    return last7Days.map(dateStr => {
      const dayMoves = movements.filter((m: any) => m.createdAt.startsWith(dateStr));

      return {
        name: new Date(dateStr).toLocaleDateString('es-ES', { weekday: 'short' }), // "lun", "mar"
        Entradas: dayMoves.filter((m: any) => m.type === 'INGRESO').reduce((acc: number, m: any) => acc + Number(m.quantity), 0),
        Salidas: dayMoves.filter((m: any) => m.type === 'SALIDA').reduce((acc: number, m: any) => acc + Number(m.quantity), 0),
      };
    });
  };

  return (
    <div className="p-4 md:p-8 space-y-8 min-h-screen">

      {/* Encabezado */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Panel de Control</h1>
        <p className="text-gray-500 dark:text-gray-400">Visión general del rendimiento del almacén.</p>
      </div>

      {/* --- TARJETAS DE KPI --- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Valorización */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div className="p-4 bg-green-100 dark:bg-green-900/30 rounded-xl">
            <DollarSign className="w-8 h-8 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Valor del Inventario</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {loading ? "..." : `$${metrics.totalValue.toLocaleString()}`}
            </h3>
            <div className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-full w-fit mt-1">
              <TrendingUp className="w-3 h-3" /> <span>Activo</span>
            </div>
          </div>
        </div>

        {/* Productos */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div className="p-4 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
            <Package className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Total Productos</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {loading ? "..." : metrics.totalProducts}
            </h3>
            <p className="text-xs text-gray-400 mt-1">SKUs registrados</p>
          </div>
        </div>

        {/* Alertas */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div className="p-4 bg-red-100 dark:bg-red-900/30 rounded-xl">
            <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Stock Crítico</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {loading ? "..." : metrics.lowStockAlerts}
            </h3>
            <div className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded-full w-fit mt-1">
              <span>Requiere Atención</span>
            </div>
          </div>
        </div>
      </div>

      {/* --- GRÁFICO DE MOVIMIENTOS --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Columna Principal: Gráfico */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Flujo de Inventario</h3>
              <p className="text-sm text-gray-500">Entradas vs Salidas (Últimos 7 días)</p>
            </div>
          </div>

          <div className="h-[300px] w-full">
            {loading ? (
              <div className="h-full flex items-center justify-center text-gray-400">Cargando gráfico...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorIn" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.1} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorOut" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EF4444" stopOpacity={0.1} />
                      <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                  <CartesianGrid vertical={false} stroke="#E5E7EB" strokeDasharray="3 3" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend iconType="circle" />
                  <Area type="monotone" dataKey="Entradas" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#colorIn)" />
                  <Area type="monotone" dataKey="Salidas" stroke="#EF4444" strokeWidth={3} fillOpacity={1} fill="url(#colorOut)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Columna Lateral: Resumen Rápido */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Actividad Reciente</h3>
          <div className="space-y-4">
            {chartData.slice(-3).reverse().map((day, idx) => (
              <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-slate-700/50 rounded-lg">
                <span className="font-medium text-gray-600 dark:text-gray-300 capitalize">{day.name === new Date().toLocaleDateString('es-ES', { weekday: 'short' }) ? 'Hoy' : day.name}</span>
                <div className="flex gap-4">
                  <div className="flex items-center gap-1 text-green-600 dark:text-green-400 font-bold text-sm">
                    <ArrowDownRight className="w-4 h-4" /> {day.Entradas}
                  </div>
                  <div className="flex items-center gap-1 text-red-600 dark:text-red-400 font-bold text-sm">
                    <ArrowUpRight className="w-4 h-4" /> {day.Salidas}
                  </div>
                </div>
              </div>
            ))}
            <button className="w-full mt-4 py-2 text-sm text-blue-600 dark:text-blue-400 font-medium hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors">
              Ver Historial Completo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}