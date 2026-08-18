'use client';

import { useState, useEffect } from 'react';
import { Button, Input, Badge } from '@/components/ui';
import { Plus, Trash2, Edit2, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/components/ui';

interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export function AdminManager() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'ADMIN',
  });
  const { toast } = useToast();

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      
      if (data.success) {
        setAdmins(data.data);
      } else {
        toast('Erro ao carregar administradores', 'error');
      }
    } catch (error) {
      toast('Erro ao carregar administradores', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.name || !form.email || !form.password) {
      toast('Preencha todos os campos', 'error');
      return;
    }

    try {
      setIsLoading(true);
      
      if (editingId) {
        const res = await fetch(`/api/admin/users/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });

        if (!res.ok) throw new Error('Erro ao atualizar');
        toast('Administrador atualizado com sucesso', 'success');
      } else {
        const res = await fetch('/api/admin/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });

        if (!res.ok) throw new Error('Erro ao criar');
        toast('Administrador criado com sucesso', 'success');
      }

      setForm({ name: '', email: '', password: '', role: 'ADMIN' });
      setShowForm(false);
      setEditingId(null);
      loadAdmins();
    } catch (error: any) {
      toast(error.message || 'Erro ao salvar administrador', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja remover este administrador?')) return;

    try {
      setIsLoading(true);
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'DELETE',
      });

      if (!res.ok) throw new Error('Erro ao deletar');
      toast('Administrador removido com sucesso', 'success');
      loadAdmins();
    } catch (error: any) {
      toast(error.message || 'Erro ao remover administrador', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Gerenciar Administradores</h2>
        <Button
          onClick={() => {
            setShowForm(!showForm);
            setEditingId(null);
            setForm({ name: '', email: '', password: '', role: 'ADMIN' });
          }}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Novo Administrador
        </Button>
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-lg border border-navy-800 bg-navy-900/50 p-6 space-y-4">
          <Input
            label="Nome"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Nome completo"
            required
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="email@example.com"
            required
          />
          <div className="relative">
            <Input
              label="Senha"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Mínimo 6 caracteres"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-9 text-polar-400 hover:text-white"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex gap-2">
            <Button type="submit" disabled={isLoading}>
              {editingId ? 'Atualizar' : 'Criar'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setForm({ name: '', email: '', password: '', role: 'ADMIN' });
              }}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {/* List */}
      <div className="space-y-3">
        {admins.length === 0 ? (
          <div className="rounded-lg border border-navy-800 bg-navy-900/30 p-8 text-center text-polar-400">
            Nenhum administrador cadastrado
          </div>
        ) : (
          admins.map((admin) => (
            <div
              key={admin.id}
              className="flex items-center justify-between rounded-lg border border-navy-800 bg-navy-900/50 p-4"
            >
              <div>
                <h3 className="font-medium text-white">{admin.name}</h3>
                <p className="text-sm text-polar-400">{admin.email}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="info" size="sm">{admin.role}</Badge>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingId(admin.id);
                      setForm({
                        name: admin.name,
                        email: admin.email,
                        password: '',
                        role: admin.role,
                      });
                      setShowForm(true);
                    }}
                    className="rounded-lg p-2 hover:bg-navy-800 text-polar-400 hover:text-cyan-400"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(admin.id)}
                    className="rounded-lg p-2 hover:bg-red-500/10 text-polar-400 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
