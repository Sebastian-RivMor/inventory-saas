"use client";

import { useState, useEffect, useRef } from 'react';
import { Search, Package, FileText, Users, X, Eye } from 'lucide-react';
import { useRouter } from 'next/navigation';
import api from '@/services/api';
import { useAuth } from '@/providers/AuthContext';

export default function GlobalSearch() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any>({ products: [], orders: [], partners: [] });
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  // Atajo de teclado (Ctrl + K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Foco automático
  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 100);
  }, [isOpen]);

  // Búsqueda en tiempo real (Debounce)
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (query.length >= 2 && user?.companyId) {
        try {
          const res = await api.get(`/search?q=${query}&companyId=${user.companyId}`);
          setResults(res.data);
        } catch (error) {
          console.error(error);
        }
      } else {
        setResults({ products: [], orders: [], partners: [] });
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  const handleSelect = (path: string) => {
    setIsOpen(false);
    setQuery('');
    router.push(path);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-[10vh] backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-800 w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-gray-200 dark:border-slate-700">

        {/* Input Header */}
        <div className="flex items-center border-b border-gray-200 dark:border-slate-700 px-4 py-3">
          <Search className="w-5 h-5 text-gray-400" />
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent border-none outline-none px-4 text-lg text-gray-800 dark:text-gray-100 placeholder-gray-400"
            placeholder="Buscar productos, órdenes, clientes..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-slate-700 rounded text-gray-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Resultados */}
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {results.products.length === 0 && results.orders.length === 0 && results.partners.length === 0 && query.length >= 2 && (
            <p className="p-4 text-center text-gray-500">No se encontraron resultados.</p>
          )}

          {/* Sección Productos */}
          {results.products.length > 0 && (
            <div className="mb-2">
              <p className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">Productos</p>
              {results.products.map((p: any) => (
                <button
                  key={p.id}
                  onClick={() => handleSelect(`/inventory?search=${p.skuCode}`)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-700 text-left transition-colors"
                >
                  <Package className="w-4 h-4 text-blue-500" />
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{p.description}</p>
                        <p className="text-xs text-gray-500 font-mono">{p.skuCode}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-bold">
                          {p._count?.movements || 0} Movimientos
                        </span>
                        <Eye className="w-4 h-4 text-gray-400 hover:text-blue-500 transition-colors" />
                      </div>
                    </div>

                    {/* Resumen de movimientos */}
                    {p.movements && p.movements.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2 border-t border-gray-100 dark:border-slate-700/50 pt-1.5">
                        {p.movements.map((m: any, idx: number) => (
                          <div key={idx} className={`text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1 ${m.type === 'INGRESO' ? 'bg-green-50 text-green-700 border border-green-100' :
                            m.type === 'SALIDA' ? 'bg-orange-50 text-orange-700 border border-orange-100' :
                              'bg-gray-50 text-gray-600'
                            }`}>
                            <span className="font-bold">{m.type}:</span>
                            <span>{Number(m.quantity)} un.</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Sección Órdenes */}
          {results.orders.length > 0 && (
            <div className="mb-2">
              <p className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">Órdenes</p>
              {results.orders.map((o: any) => (
                <button
                  key={o.id}
                  onClick={() => handleSelect(`/purchases`)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-700 text-left transition-colors"
                >
                  <FileText className="w-4 h-4 text-green-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{o.orderNumber}</p>
                    <p className="text-xs text-gray-500">{new Date(o.date).toLocaleDateString()}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Sección Socios */}
          {results.partners.length > 0 && (
            <div className="mb-2">
              <p className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">Socios</p>
              {results.partners.map((p: any) => (
                <button
                  key={p.id}
                  onClick={() => handleSelect(`/inventory`)} // O donde quieras llevar al ver un socio
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-700 text-left transition-colors"
                >
                  <Users className="w-4 h-4 text-purple-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{p.name}</p>
                    <p className="text-xs text-gray-500">{p.email}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="border-t border-gray-100 dark:border-slate-700 px-4 py-2 mt-2 text-xs text-gray-400 flex justify-between">
            <span>Resultados de búsqueda global</span>
            <span>ESC para cerrar</span>
          </div>
        </div>
      </div>
    </div>
  );
}