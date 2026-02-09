"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Package, ShoppingCart, Truck, Clock, DollarSign, Settings, LogOut } from 'lucide-react'; // Import DollarSign icon
import { ThemeSwitcher } from './ThemeSwitcher';
import { NotificationBell } from './NotificationBell'; // Import NotificationBell

const menuItems = [
  { name: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { name: 'Inventario', icon: Package, path: '/inventory' },
  { name: 'Compras / Entradas', icon: Truck, path: '/purchases' }, // Próximamente
  { name: 'Ventas / Salidas', icon: ShoppingCart, path: '/sales' }, // Próximamente
  { name: 'Historial Movs.', icon: Clock, path: '/movements' }, // New menu item
  { name: 'Valoración Inv.', icon: DollarSign, path: '/valuation-report' }, // New menu item
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-white dark:bg-slate-900 text-gray-800 dark:text-white min-h-screen flex flex-col fixed left-0 top-0 h-full shadow-lg">
      {/* Logo / Título */}
      <div className="p-6 border-b border-gray-200 dark:border-slate-800">
        <h1 className="text-xl font-bold text-blue-600 dark:text-blue-400">SaaS Logístico</h1>
        <p className="text-xs text-gray-500 dark:text-slate-400">Gestión de Almacén</p>
      </div>

      {/* Menú de Navegación */}
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item) => {
          const isActive = pathname === item.path;
          return (
            <Link 
              key={item.path} 
              href={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer del Menú */}
      <div className="p-4 border-t border-gray-200 dark:border-slate-800 flex items-center justify-between">
        <button className="flex items-center gap-3 text-gray-500 hover:text-red-500 dark:text-slate-400 dark:hover:text-red-400 transition-colors px-2 py-2 text-sm">
          <LogOut className="w-5 h-5" />
          <span>Cerrar Sesión</span>
        </button>
        <div className="flex gap-2"> {/* New flex container for ThemeSwitcher and NotificationBell */}
          <NotificationBell />
          <ThemeSwitcher />
        </div>
      </div>
    </aside>
  );
}