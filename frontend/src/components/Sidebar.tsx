"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  LayoutDashboard, Package, ShoppingCart, Truck,
  Settings, LogOut, Menu, X, Clock, FileBarChart,
  Users // <--- Añadimos el icono de Usuarios
} from 'lucide-react';
import { useAuth } from '@/providers/AuthContext';

const menuItems = [
  { name: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { name: 'Inventario', icon: Package, path: '/inventory' },
  { name: 'Compras / Entradas', icon: Truck, path: '/purchases' },
  { name: 'Ventas / Salidas', icon: ShoppingCart, path: '/sales' },
  { name: 'Historial Movs.', icon: Clock, path: '/movements' },
  { name: 'Valoración Inv.', icon: FileBarChart, path: '/valuation-report' },
  { name: 'Configuración', icon: Settings, path: '/settings' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false); // Estado para abrir/cerrar en móvil
  const { user, logout } = useAuth();

  return (
    <>
      {/* --- BOTÓN HAMBURGUESA (Solo Móvil) --- */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-slate-900 text-white rounded-lg shadow-lg hover:bg-slate-800 transition-colors"
      >
        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* --- OVERLAY OSCURO (Solo cuando está abierto en móvil) --- */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-30 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* --- SIDEBAR --- */}
      <aside className={`
        fixed top-0 left-0 z-40 h-full w-64 
        bg-white dark:bg-slate-900 text-gray-800 dark:text-white 
        shadow-2xl md:shadow-lg border-r border-gray-100 dark:border-slate-800
        transition-transform duration-300 ease-in-out
        ${isOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0
      `}>
        {/* Logo */}
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-blue-600 dark:text-blue-400">SaaS Logístico</h1>
            <p className="text-xs text-gray-500 dark:text-slate-400">Gestión de Almacén</p>
          </div>
          {/* Botón cerrar dentro del menú (opcional para móvil) */}
          <button onClick={() => setIsOpen(false)} className="md:hidden text-gray-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navegación */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => {
            const isActive = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={() => setIsOpen(false)} // Cerrar menú al hacer clic en móvil
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${isActive
                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-semibold shadow-sm'
                    : 'text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white'
                  }`}
              >
                <item.icon className={`w-5 h-5 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`} />
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}

          {/* --- GESTIÓN DE EQUIPO: Solo visible para ADMIN_EMPRESA --- */}
          {user?.role === 'ADMIN_EMPRESA' && (
            <Link
              href="/team"
              onClick={() => setIsOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${pathname === '/team'
                  ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-semibold'
                  : 'text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white'
                }`}
            >
              <Users className={`w-5 h-5 ${pathname === '/team' ? 'text-blue-600' : 'text-gray-400'}`} />
              <span className="font-medium">Gestión de Equipo</span>
            </Link>
          )}

        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 dark:border-slate-800">
          <button
            onClick={logout} // <--- Conectamos la función de logout
            className="flex items-center gap-3 text-gray-500 hover:text-red-500 dark:text-slate-400 dark:hover:text-red-400 transition-colors w-full px-4 py-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/10"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Cerrar Sesión</span>
          </button>
        </div>
      </aside>
    </>
  );
}