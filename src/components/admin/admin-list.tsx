'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button } from '@/components/ui';
import { Trash2, Shield, ShieldAlert, Plus, X, KeyRound } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: Date;
  totpEnabledAt?: Date | null;
  /** É membro ativo? (sem isso, não tem acesso ao painel) */
  isMember?: boolean;
}

interface EligibleMember {
  id: string;
  name: string;
  email: string;
}

interface AdminListProps {
  admins: Admin[];
  isChiefAdmin: boolean;
  currentUserEmail: string;
  /** E-mails de administradores chefes (protegidos contra remoção) */
  chiefEmails?: string[];
  /** Membros ativos que ainda não são administradores */
  eligibleMembers?: EligibleMember[];
}

export function AdminList({
  admins,
  isChiefAdmin,
  currentUserEmail,
  chiefEmails = [],
  eligibleMembers = [],
}: AdminListProps) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [memberId, setMemberId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberId) {
      setError('Escolha um membro.');
      return;
    }
    setIsLoading(true);
    setError('');

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId, role: 'ADMIN' }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao criar administrador');

      setMemberId('');
      setShowForm(false);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset2fa = async (id: string, name: string) => {
    if (!confirm(`Redefinir o 2FA de ${name}? No próximo login ele precisará cadastrar o app autenticador de novo.`)) return;
    const res = await fetch(`/api/admin/users/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset2fa' }),
    });
    const data = await res.json().catch(() => ({}));
    alert(data.message || data.error || (res.ok ? '2FA redefinido' : 'Erro ao redefinir 2FA'));
    router.refresh();
  };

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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Administradores do Sistema</h2>
          <p className="text-xs text-polar-400">
            Membros da presidência e diretoria com permissão de acesso ao painel
          </p>
        </div>
        {!showForm && (
          <Button onClick={() => setShowForm(true)} leftIcon={<Plus size={16} />} size="sm">
            Novo Administrador / Presidência
          </Button>
        )}
      </div>

      {/* Add Admin Form */}
      {showForm && (
        <form onSubmit={handleCreate} className="mb-6 rounded-xl border border-cyan-500/30 bg-navy-900/70 p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4 border-b border-navy-800 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Cadastrar Novo Administrador / Membro da Presidência</h3>
              <p className="text-xs text-polar-400">
                Ele entra no painel com esta conta Google e, no primeiro acesso, cadastra o app autenticador (2FA).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1 text-polar-400 hover:bg-white/5 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {error}
            </div>
          )}

          {eligibleMembers.length === 0 ? (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
              Nenhum membro ativo disponível. Para ser administrador, a pessoa precisa primeiro ser cadastrada como
              membro (em &quot;Membros do Clube&quot;, abaixo).
            </p>
          ) : (
            <div>
              <label htmlFor="admin-member" className="mb-1.5 block text-sm font-medium text-polar-200">
                Membro *
              </label>
              <select
                id="admin-member"
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                required
                className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="">Escolha um membro ativo...</option>
                {eligibleMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.email})
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-polar-500">
                Para ser administrador, precisa ser membro. Se deixar de ser membro ativo, perde o acesso ao painel.
              </p>
            </div>
          )}

          <div className="mt-4 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowForm(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" isLoading={isLoading} size="sm">
              Confirmar Cadastro
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-navy-800">
        <table className="w-full text-left">
          <thead className="bg-navy-900/80">
            <tr>
              <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Nome</th>
              <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Email</th>
              <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Cargo</th>
              <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">2FA</th>
              <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Desde</th>
              {isChiefAdmin && (
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Ações</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-800">
            {admins.map((admin) => {
              const isChief = chiefEmails.includes(admin.email.trim().toLowerCase());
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
                    <div className="flex flex-wrap gap-1">
                      {isChief ? (
                        <Badge variant="warning">Admin Chefe</Badge>
                      ) : (
                        <Badge variant="info">{admin.role}</Badge>
                      )}
                      {!isChief && admin.isMember === false && (
                        <Badge variant="error">Não é membro · sem acesso</Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {admin.totpEnabledAt ? (
                      <Badge variant="success">Ativo</Badge>
                    ) : (
                      <Badge variant="warning">Pendente</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-polar-400">{formatDate(admin.createdAt)}</td>
                  {isChiefAdmin && (
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                      {admin.totpEnabledAt && (
                        <button
                          onClick={() => handleReset2fa(admin.id, admin.name)}
                          className="rounded-lg p-2 text-polar-400 transition-colors hover:bg-amber-500/10 hover:text-amber-400"
                          title="Redefinir 2FA (celular perdido ou trocado)"
                        >
                          <KeyRound size={15} />
                        </button>
                      )}
                      {!isChief && !isSelf && (
                        <button
                          onClick={() => handleDelete(admin.id, admin.name)}
                          className="rounded-lg p-2 text-polar-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
                          title="Remover administrador"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                      </div>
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
