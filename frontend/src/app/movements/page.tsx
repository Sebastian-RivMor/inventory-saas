"use client";

import { useEffect, useState } from 'react';
import { InventoryService } from '@/services/inventory.service';
import { Clock, Package, User, Truck, MapPin, Search as SearchIcon, XCircle, FileDown } from 'lucide-react';
import { useAuth } from '@/providers/AuthContext';

// Define interfaces for the Movement data, matching the backend's include structure
interface Product {
  id: string;
  skuCode: string;
  description: string;
}

interface Batch {
  id: string;
  batchCode: string;
}

interface User {
  id: string;
  email: string;
}

interface Movement {
  id: string;
  type: 'INGRESO' | 'SALIDA' | 'AJUSTE';
  quantity: number;
  createdAt: string;
  product: Product;
  batch: Batch;
  user: User; // User who performed the movement
  client?: string; // For SALIDA movements
  orderId?: string; // For INGRESO movements
  unitPrice?: number;
  totalPrice?: number;
}

export default function MovementsPage() {
  const { user } = useAuth();
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (user?.companyId) fetchMovements();
  }, [user]);

  const fetchMovements = async () => {
    if (!user?.companyId) return;
    setLoading(true);
    setError(null);
    try {
      const fetchedMovements = await InventoryService.getMovementHistory(user.companyId);
      setMovements(fetchedMovements);
    } catch (err) {
      console.error("Error fetching movements:", err);
      setError("No se pudo cargar el historial de movimientos.");
    } finally {
      setLoading(false);
    }
  };

  const getTypeColor = (type: Movement['type']) => {
    switch (type) {
      case 'INGRESO': return 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300';
      case 'SALIDA': return 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300';
      case 'AJUSTE': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  // Filter movements based on searchTerm
  const filteredMovements = movements.filter(m =>
    m.product?.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.product?.skuCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.batch?.batchCode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const exportToExcel = () => {
    if (filteredMovements.length === 0) return;

    // Crear cabeceras
    const headers = ["Fecha", "Tipo", "SKU", "Producto", "Lote", "Cantidad", "P. Unit", "Total", "Usuario", "Referencia"];

    // Convertir datos a filas CSV
    const rows = filteredMovements.map(m => [
      new Date(m.createdAt).toLocaleString(),
      m.type,
      m.product?.skuCode,
      m.product?.description,
      m.batch?.batchCode || 'N/A',
      m.quantity,
      m.unitPrice || 0,
      m.totalPrice || 0,
      m.user?.email,
      m.orderId ? `Order: ${m.orderId}` : m.client || 'N/A'
    ]);

    // Construir contenido CSV
    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(val => `"${val}"`).join(","))
    ].join("\n");

    // Descargar archivo
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Reporte_Movimientos_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full max-w-full min-h-screen bg-transparent p-4 md:p-8 flex flex-col overflow-hidden">
      {/* Cabecera */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Historial de Movimientos</h1>
          <p className="text-gray-500 dark:text-gray-400">Trazabilidad completa de stock.</p>
        </div>
        <button
          onClick={fetchMovements}
          className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-900 dark:text-gray-100 text-sm font-medium transition-colors"
        >
          <Clock className="w-4 h-4" /> Actualizar
        </button>
      </div>

      {/* Buscador y Acciones */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar por Producto, SKU o Lote..."
            className="w-full pl-10 pr-4 py-3 rounded-xl border bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 border-gray-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button
          onClick={exportToExcel}
          disabled={filteredMovements.length === 0}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-xl font-bold transition-all shadow-lg shadow-green-500/20"
        >
          <FileDown className="w-5 h-5" /> Exportar Reporte
        </button>
      </div>

      {/* Contenido principal */}
      {loading ? (
        <p className="text-center text-gray-500 dark:text-gray-400 py-10">Cargando historial de movimientos...</p>
      ) : error ? (
        <div className="text-center py-10 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-700 text-red-700 dark:text-red-300">
          <XCircle className="w-12 h-12 mx-auto mb-3" />
          <p>{error}</p>
        </div>
      ) : filteredMovements.length === 0 ? ( // Use filteredMovements here
        <div className="text-center py-10 bg-white dark:bg-slate-800 rounded-xl border border-dashed border-gray-300 dark:border-slate-700">
          <Truck className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">No se encontraron movimientos.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
              <thead className="bg-gray-50 dark:bg-slate-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Fecha / Hora</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Tipo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">SKU</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Producto</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Lote</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Cantidad</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">P. Unit.</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Realizado por</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Ref. Adicional</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-800 divide-y divide-gray-200 dark:divide-slate-700">
                {filteredMovements.map((movement) => (
                  <tr key={movement.id} className="hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {new Date(movement.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getTypeColor(movement.type)}`}>
                        {movement.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900 dark:text-gray-100 uppercase">
                      {movement.product?.skuCode}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                        {movement.product?.description}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                        {movement.batch?.batchCode || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium text-gray-900 dark:text-gray-100">
                      {movement.quantity}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-600 dark:text-gray-300">
                      {movement.unitPrice ? `$${Number(movement.unitPrice).toFixed(2)}` : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-bold text-gray-900 dark:text-gray-100">
                      {movement.totalPrice ? `$${Number(movement.totalPrice).toFixed(2)}` : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                        {movement.user?.email || 'Desconocido'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {movement.orderId ? `Order: ${movement.orderId}` : movement.client || 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
