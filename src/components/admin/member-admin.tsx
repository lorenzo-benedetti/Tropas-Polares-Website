'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, Badge } from '@/components/ui';
import { Plus, X, UserCheck, UserX, Trash2, ShieldCheck } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface Member {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  active: boolean;
  joinedAt: Date;
}

interface MemberAdminProps {
  initialMembers: Member[];
}

export function MemberAdmin({ initialMembers }: MemberAdminProps) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const res = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, phone: phone || undefined }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setShowForm(false);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleActive = async (id: string, active: boolean) => {
    await fetch(`/api/members/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !active }),
    });
    router.refresh();
  };

  const changeRole = async (id: string, role: string) => {
    await fetch(`/api/members/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    router.refresh();
  };

  const deleteMember = async (id: string) => {
    if (!confirm('Tem certeza que deseja remover este membro?')) return;
    await fetch(`/api/members/${id}`, { method: 'DELETE' });
    router.refresh();
  };

  const promoteMember = async (id: string, name: string) => {
    if (!confirm(`Promover ${name} a administrador? Ele terá acesso ao painel admin.`)) return;

    try {
      const res = await fetch(`/api/members/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'promote' }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Erro ao promover membro');
        return;
      }

      alert(`${name} promovido a administrador!\nSenha temporária: ${data.tempPassword}\n\nAnote essa senha — ela não será exibida novamente.`);
      router.refresh();
    } catch {
      alert('Erro ao promover membro');
    }
  };

  return (
    <div>
      {/* Add member form */}
      <div className="mb-6">
        {!showForm ? (
          <Button onClick={() => setShowForm(true)} leftIcon={<Plus size={16} />}>
            Cadastrar Membro
          </Button>
        ) : (
          <form onSubmit={handleCreate} className="rounded-xl border border-navy-800 bg-navy-900/50 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-white">Novo Membro</h3>
              <button onClick={() => setShowForm(false)} className="text-polar-400 hover:text-white">
                <X size={16} />
              </button>
            </div>

            {error && (
              <div className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                id="member-name"
                placeholder="Nome completo *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                id="member-email"
                type="email"
                placeholder="Email *"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                id="member-password"
                type="text"
                placeholder="Senha inicial *"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Input
                id="member-phone"
                placeholder="Telefone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="mt-3">
              <Button type="submit" isLoading={isLoading} size="sm">
                Cadastrar
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* Members list */}
      {initialMembers.length === 0 ? (
        <div className="rounded-xl border border-navy-800 bg-navy-900 p-12 text-center">
          <p className="text-polar-400">Nenhum membro cadastrado ainda.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-navy-800">
          <table className="w-full text-left">
            <thead className="bg-navy-900/80">
              <tr>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Nome</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Email</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Telefone</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Cargo</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Status</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Desde</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {initialMembers.map((member) => (
                <tr key={member.id} className="bg-navy-900/30 hover:bg-navy-900/60">
                  <td className="px-4 py-3 text-sm font-medium text-white">{member.name}</td>
                  <td className="px-4 py-3 text-sm text-polar-300">{member.email}</td>
                  <td className="px-4 py-3 text-sm text-polar-300">{member.phone || '—'}</td>
                  <td className="px-4 py-3">
                    <select
                      value={member.role}
                      onChange={(e) => changeRole(member.id, e.target.value)}
                      className="rounded border border-navy-700 bg-navy-900 px-2 py-1 text-xs text-white focus:border-cyan-500 focus:outline-none"
                    >
                      <option value="MEMBRO">Membro</option>
                      <option value="COMISSAO_EVENTOS">Comissão Eventos</option>
                      <option value="LIDER_CAMPANHA">Líder Campanha</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    {member.active ? (
                      <Badge variant="success">Ativo</Badge>
                    ) : (
                      <Badge variant="error">Inativo</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-polar-400">{formatDate(member.joinedAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => promoteMember(member.id, member.name)}
                        className="rounded-lg p-2 text-polar-400 transition-colors hover:bg-cyan-500/10 hover:text-cyan-400"
                        title="Promover a Administrador"
                      >
                        <ShieldCheck size={15} />
                      </button>
                      <button
                        onClick={() => toggleActive(member.id, member.active)}
                        className="rounded-lg p-2 text-polar-400 transition-colors hover:bg-white/5 hover:text-white"
                        title={member.active ? 'Desativar' : 'Ativar'}
                      >
                        {member.active ? <UserX size={15} /> : <UserCheck size={15} />}
                      </button>
                      <button
                        onClick={() => deleteMember(member.id)}
                        className="rounded-lg p-2 text-polar-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
                        title="Remover"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
