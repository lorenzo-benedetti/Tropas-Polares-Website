'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Snowflake, Lock } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import Link from 'next/link';

export default function ResetSenhaPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[70vh] items-center justify-center"><p className="text-polar-400">Carregando...</p></div>}>
      <ResetSenhaForm />
    </Suspense>
  );
}

function ResetSenhaForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (newPassword !== confirmPassword) {
      setError('As senhas não coincidem');
      return;
    }

    if (!token) {
      setError('Link inválido. Solicite um novo link de recuperação.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/member/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage(data.message || 'Senha redefinida! Faça login com a nova senha.');
    } catch (err: any) {
      setError(err.message || 'Erro ao redefinir senha');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="flex min-h-[70vh] items-center justify-center py-16 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/30">
            <Snowflake className="h-8 w-8 text-cyan-400" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">Redefinir Senha</h1>
          <p className="mt-1 text-sm text-polar-400">Crie uma nova senha para sua conta</p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-xl border border-navy-800 bg-navy-900/80 p-6">
          {message && (
            <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
              {message}
              <Link href="/membros/login" className="ml-2 underline">Ir para login</Link>
            </div>
          )}
          {error && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">{error}</div>
          )}

          <div className="space-y-4">
            <Input
              id="new-pass"
              type="password"
              label="Nova senha"
              placeholder="Mínimo 6 caracteres"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <Input
              id="confirm-pass"
              type="password"
              label="Confirmar nova senha"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <Button type="submit" className="mt-4 w-full" isLoading={isLoading} leftIcon={!isLoading ? <Lock size={16} /> : undefined}>
            Redefinir Senha
          </Button>
        </form>
      </div>
    </section>
  );
}
