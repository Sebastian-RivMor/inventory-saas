"use client";

import { useEffect, useState } from 'react';
import { InventoryService, Product } from '@/services/inventory.service'; // Asegúrate que la ruta sea correcta
import { DollarSign, Package, AlertTriangle, TrendingUp } from 'lucide-react';

export default function Dashboard() {
  // Estados para guardar los datos reales
  const [totalValue, setTotalValue] = useState(0);
  const [totalProducts, setTotalProducts] = useState(0);
  const [lowStockAlerts, setLowStockAlerts] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cargarDatosDashboard();
  }, []);

  const cargarDatosDashboard = async () => {
    try {
      // 1. Pedimos los datos al Backend
      const products = await InventoryService.getAll();
      
      // 2. Calculamos los KPIs en tiempo real
      let calculatedValue = 0;
      let alerts = 0;

      products.forEach((product) => {
        // Sumar valor de todos los lotes (Cantidad * Precio)
        product.batches.forEach((batch) => {
          const qty = Number(batch.quantity);
          const price = Number(batch.unitPrice);
          calculatedValue += qty * price;
        });

        // Ejemplo de alerta simple: Si tiene menos de 10 unidades en total
        const totalStock = product.batches.reduce((sum, b) => sum + Number(b.quantity), 0);
        if (totalStock < 10) alerts++;
      });

      // 3. Actualizamos la pantalla
      setTotalValue(calculatedValue);
      setTotalProducts(products.length);
      setLowStockAlerts(alerts);
    } catch (error) {
      console.error("Error cargando dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 space-y-8 min-h-screen">
      {/* Encabezado */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Panel de Control</h1>
        <p className="text-gray-500 dark:text-gray-400">Resumen general de tu almacén en tiempo real.</p>
      </div>

      {/* Tarjetas de KPI (Con datos reales) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* KPI 1: Valorización del Inventario */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 flex items-center space-x-4">
          <div className="p-3 bg-green-100 dark:bg-green-900/50 rounded-lg">
            <DollarSign className="w-8 h-8 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Valor del Inventario</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {loading ? "..." : `${totalValue.toLocaleString()}`}
            </h3>
            <p className="text-xs text-green-600 dark:text-green-500 flex items-center mt-1">
              <TrendingUp className="w-3 h-3 mr-1" /> Actualizado ahora
            </p>
          </div>
        </div>

        {/* KPI 2: Total de Productos */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 flex items-center space-x-4">
          <div className="p-3 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
            <Package className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Productos Únicos</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {loading ? "..." : totalProducts}
            </h3>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">SKUs registrados</p>
          </div>
        </div>

        {/* KPI 3: Alertas (Stock Crítico) */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 flex items-center space-x-4">
          <div className="p-3 bg-red-100 dark:bg-red-900/50 rounded-lg">
            <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Stock Crítico</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {loading ? "..." : lowStockAlerts}
            </h3>
            <p className="text-xs text-red-500 mt-1">Productos por agotarse</p>
          </div>
        </div>

      </div>

      {/* Sección vacía para futuras gráficas */}
      <div className="h-64 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 border-dashed flex items-center justify-center text-gray-400 dark:text-gray-500">
        Próximamente: Gráfico de Movimientos del Mes
      </div>
    </div>
  );
}