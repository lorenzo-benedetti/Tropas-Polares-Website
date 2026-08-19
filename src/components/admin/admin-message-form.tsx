'use client';

import { useState, useEffect } from 'react';
import { Button, Input, Textarea } from '@/components/ui';
import { Send } from 'lucide-react';
import { useToast } from '@/components/ui';

interface Member {
  id: string;
  name: string;
  email: string;
}

export function AdminMessageForm() {
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({
    toMemberId: '',
    subject: '',
    message: '',
  });
  const { toast } = useToast();

  useEffect(() => {
    loadMembers();
  }, []);

  const loadMembers = async () => {
    try {
      const res = await fetch('/api/members');
      const data = await res.json();
      setMembers(data.members || []);
    } catch (error) {
      console.error('Error loading members:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.toMemberId || !form.message) {
      toast('Selecione um membro e escreva uma mensagem', 'error');
      return;
    }

    try {
      setIsLoading(true);
      const res = await fetch('/api/admin/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erro ao enviar mensagem');
      }

      toast('Mensagem enviada com sucesso', 'success');
      setForm({ toMemberId: '', subject: '', message: '' });
    } catch (error: any) {
      toast(error.message || 'Erro ao enviar mensagem', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-navy-800 bg-navy-900/50 p-6">
      <h3 className="font-semibold text-white">Enviar Mensagem para Membro</h3>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-polar-200">
          Destinatário *
        </label>
        <select
          value={form.toMemberId}
          onChange={(e) => setForm({ ...form, toMemberId: e.target.value })}
          required
          className="w-full rounded-lg border border-navy-700 bg-navy-900/50 px-3 py-2 text-white focus:border-cyan-500 focus:outline-none"
        >
          <option value="">-- Selecione --</option>
          <option value="ALL">📢 Enviar para TODOS os membros</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name} ({member.email})
            </option>
          ))}
        </select>
      </div>

      <Input
        label="Assunto (opcional)"
        value={form.subject}
        onChange={(e) => setForm({ ...form, subject: e.target.value })}
        placeholder="Assunto da mensagem"
      />

      <Textarea
        label="Mensagem *"
        value={form.message}
        onChange={(e) => setForm({ ...form, message: e.target.value })}
        placeholder="Digite sua mensagem aqui..."
        required
        className="min-h-[120px]"
      />

      <Button type="submit" disabled={isLoading} className="flex items-center gap-2">
        <Send className="h-4 w-4" />
        Enviar Mensagem
      </Button>
    </form>
  );
}
