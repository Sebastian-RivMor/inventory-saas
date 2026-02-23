"use client";

import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { AuthProvider, useAuth } from "@/providers/AuthContext";
import GlobalSearch from '@/components/GlobalSearch';
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// --- COMPONENTE DE CONTENIDO PROTEGIDO ---
function AppContent({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    // Redirigir al login si no hay sesión activa y no estamos ya en la página de login
    if (!loading && !user && pathname !== '/login') {
      router.push('/login');
    }
  }, [user, loading, pathname, router]);

  // 1. Si estamos en el login, no mostramos el Sidebar ni el buscador
  if (pathname === '/login') {
    return <>{children}</>;
  }

  // 2. Pantalla de carga opcional mientras se verifica la sesión
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-zinc-900">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent mx-auto"></div>
          <p className="mt-4 text-gray-500">Cargando sistema...</p>
        </div>
      </div>
    );
  }

  // 3. Si hay usuario, mostramos el layout completo con Sidebar
  return (
    <div className="flex min-h-screen">
      <GlobalSearch />
      {/* El Sidebar solo se renderiza si hay un usuario autenticado */}
      {user && <Sidebar />}

      <main className={`flex-1 min-w-0 overflow-x-hidden transition-all duration-300 ${user ? 'ml-0 md:ml-64' : 'ml-0'}`}>
        {children}
      </main>
    </div>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gray-50 dark:bg-zinc-900 text-gray-900 dark:text-gray-100`}>
        <AuthProvider>
          <ThemeProvider>
            <AppContent>
              {children}
            </AppContent>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}