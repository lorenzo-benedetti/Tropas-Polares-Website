'use client';

import { useState } from 'react';
import { Snowflake, Mail } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import Link from 'next/link';

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setMessage('');

    try {
      const res = await fetch('/api/member/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMessage(data.message || 'Verifique seu email para o link de recuperação.');
    } catch (err: any) {
      setError(err.message || 'Erro ao processar solicitação');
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
          <h1 className="mt-4 font-display text-2xl font-bold text-white">Esqueci minha senha</h1>
          <p className="mt-1 text-sm text-polar-400">Informe seu email para receber o link de recuperação</p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-xl border border-navy-800 bg-navy-900/80 p-6">
          {message && (
            <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
              {message}
            </div>
          )}
          {error && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <Input
            id="reset-email"
            type="email"
            label="Email"
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Button type="submit" className="mt-4 w-full" isLoading={isLoading} leftIcon={!isLoading ? <Mail size={16} /> : undefined}>
            Enviar link de recuperação
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-polar-400">
          <Link href="/membros/login" className="text-cyan-400 hover:underline">Voltar para login</Link>
        </p>
      </div>
    </section>
  );
}
