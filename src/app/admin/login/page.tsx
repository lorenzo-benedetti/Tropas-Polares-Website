'use client';

import { useEffect, useState } from 'react';
import { signIn, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Snowflake, LogIn } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { GoogleSignInButton } from '@/components/features/google-signin-button';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [noPermission, setNoPermission] = useState(false);

  useEffect(() => {
    // Conta Google logada, mas sem acesso de administrador
    if (new URLSearchParams(window.location.search).get('erro') === 'sem-permissao') {
      setNoPermission(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const result = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (result?.error) {
        setError('Email ou senha inválidos');
      } else {
        router.push('/admin');
        router.refresh();
      }
    } catch {
      setError('Erro ao fazer login. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-polar p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/30">
            <Snowflake className="h-8 w-8 text-cyan-400" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            Painel Admin
          </h1>
          <p className="mt-1 text-sm text-polar-400">
            Tropas Polares - Área da Diretoria
          </p>
        </div>

        {noPermission && (
          <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
            Esta conta Google não tem acesso de administrador.{' '}
            <button
              type="button"
              onClick={() => void signOut({ callbackUrl: '/admin/login' })}
              className="underline underline-offset-2 hover:text-white"
            >
              Trocar de conta
            </button>
          </div>
        )}

        {/* Login com Google (administradores autorizados) */}
        <div className="mb-4 rounded-xl border border-navy-800 bg-navy-900/80 p-6 backdrop-blur-sm">
          <GoogleSignInButton callbackUrl="/admin" label="Entrar com Google" />
          <p className="mt-3 text-center text-xs text-polar-500">
            Para administradores cadastrados com e-mail Google
          </p>
        </div>

        <p className="mb-4 text-center text-xs uppercase tracking-wide text-polar-600">ou com e-mail e senha</p>

        {/* Login Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-navy-800 bg-navy-900/80 p-6 backdrop-blur-sm"
        >
          {error && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <Input
              id="email"
              type="email"
              label="Email"
              placeholder="admin@tropaspolares.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <Input
              id="password"
              type="password"
              label="Senha"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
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

        <p className="mt-6 text-center text-xs text-polar-600">
          Acesso restrito à diretoria da associação
        </p>
      </div>
    </div>
  );
}
