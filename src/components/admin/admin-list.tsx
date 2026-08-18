'use client';

import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui';
import { Trash2, Shield, ShieldAlert } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: Date;
}

interface AdminListProps {
  admins: Admin[];
  isChiefAdmin: boolean;
  currentUserEmail: string;
}

export function AdminList({ admins, isChiefAdmin, currentUserEmail }: AdminListProps) {
  const router = useRouter();

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Tem certeza que deseja remover ${name} como administrador? Esta ação não pode ser desfeita.`)) return;

    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'Erro ao remover administrador');
        return;
      }
      router.refresh();
    } catch {
      alert('Erro ao remover administrador');
    }
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Administradores do Sistema</h2>
        {!isChiefAdmin && (
          <p className="text-xs text-polar-500">Apenas o admin principal pode remover outros administradores</p>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-navy-800">
        <table className="w-full text-left">
          <thead className="bg-navy-900/80">
            <tr>
              <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Nome</th>
              <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Email</th>
              <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Cargo</th>
              <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Desde</th>
              {isChiefAdmin && (
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Ações</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-800">
            {admins.map((admin) => {
              const isChief = admin.email === 'admin@tropaspolares.com.br';
              const isSelf = admin.email === currentUserEmail;

              return (
                <tr key={admin.id} className="bg-navy-900/30 hover:bg-navy-900/60">
                  <td className="px-4 py-3 text-sm font-medium text-white">
                    <div className="flex items-center gap-2">
                      {isChief ? (
                        <ShieldAlert size={14} className="text-amber-400" />
                      ) : (
                        <Shield size={14} className="text-cyan-400" />
                      )}
                      {admin.name}
                      {isSelf && <span className="text-xs text-polar-500">(você)</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-polar-300">{admin.email}</td>
                  <td className="px-4 py-3">
                    {isChief ? (
                      <Badge variant="warning">Admin Chefe</Badge>
                    ) : (
                      <Badge variant="info">{admin.role}</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-polar-400">{formatDate(admin.createdAt)}</td>
                  {isChiefAdmin && (
                    <td className="px-4 py-3">
                      {!isChief && !isSelf && (
                        <button
                          onClick={() => handleDelete(admin.id, admin.name)}
                          className="rounded-lg p-2 text-polar-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
                          title="Remover administrador"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
