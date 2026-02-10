"use client";
import { useAuth } from '@/providers/AuthContext';
import { useEffect, useState } from 'react';
import api from '@/services/api';
import { Shield, User as UserIcon } from 'lucide-react';

export default function TeamPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    if (currentUser?.role === 'ADMIN_EMPRESA') {
      api.get('/users').then(res => setUsers(res.data));
    }
  }, [currentUser]);

  const updateRole = async (userId: string, newRole: string) => {
    try {
      await api.patch(`/users/${userId}/role`, { role: newRole });
      alert("Rol actualizado");
      // Recargar lista
    } catch (e) { alert("Error al actualizar"); }
  };

  if (currentUser?.role !== 'ADMIN_EMPRESA') return <p>Acceso Denegado</p>;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Gestión de Equipo</h1>
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border">
        {users.map(u => (
          <div key={u.id} className="p-4 border-b flex justify-between items-center">
            <div className="flex items-center gap-3">
              <UserIcon className="text-gray-400" />
              <div>
                <p className="font-bold">{u.email}</p>
                <p className="text-sm text-gray-500">{u.role}</p>
              </div>
            </div>
            <select 
              defaultValue={u.role}
              onChange={(e) => updateRole(u.id, e.target.value)}
              className="p-2 border rounded-lg bg-gray-50"
            >
              <option value="OPERADOR">Operador</option>
              <option value="JEFE_ALMACEN">Jefe de Almacén</option>
              <option value="AUDITOR">Auditor</option>
              <option value="ADMIN_EMPRESA">Administrador</option>
            </select>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-gray-400">Nota: Para agregar nuevos usuarios, contacte a soporte.</p>
    </div>
  );
}