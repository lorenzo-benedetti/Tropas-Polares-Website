'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Snowflake, LogIn } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import Link from 'next/link';

export default function MembrosLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    fetch('/api/member/session')
      .then(res => { if (res.ok) router.push('/membros'); })
      .catch(() => {});
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const res = await fetch('/api/members/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erro ao fazer login');
      }

      // Store token and member info in sessionStorage
      sessionStorage.setItem('member_token', data.token);
      sessionStorage.setItem('member_info', JSON.stringify(data.member));

      router.push('/membros');
    } catch (err: any) {
      setError(err.message || 'Erro ao fazer login');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="flex min-h-[70vh] items-center justify-center py-16 px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/30">
            <Snowflake className="h-8 w-8 text-cyan-400" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            Área do Membro
          </h1>
          <p className="mt-1 text-sm text-polar-400">
            Acesse com suas credenciais
          </p>
        </div>

        {/* Login Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-navy-800 bg-navy-900/80 p-6"
        >
          {error && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <Input
              id="member-email"
              type="email"
              label="Email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              id="member-password"
              type="password"
              label="Senha"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <Button
            type="submit"
            className="mt-6 w-full"
            isLoading={isLoading}
            leftIcon={!isLoading ? <LogIn size={16} /> : undefined}
          >
            Entrar
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-polar-500">
          <Link href="/membros/esqueci-senha" className="text-cyan-400 hover:underline">
            Esqueci minha senha
          </Link>
          {' • '}
          O cadastro é feito pela diretoria.{' '}
          <Link href="/contato" className="text-cyan-400 hover:underline">
            Entre em contato
          </Link>{' '}
          para se tornar membro.
        </p>
      </div>
    </section>
  );
}
