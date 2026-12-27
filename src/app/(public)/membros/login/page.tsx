'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { Snowflake } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui';
import { GoogleSignInButton } from '@/components/features/google-signin-button';

type State =
  | { status: 'checking' }
  | { status: 'anonymous' }
  | { status: 'not-member'; email: string };

export default function MembrosLoginPage() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: 'checking' });
  const [loginError, setLoginError] = useState(false);

  useEffect(() => {
    // Erro devolvido pelo NextAuth (ex.: conta Google recusada)
    if (new URLSearchParams(window.location.search).get('error')) setLoginError(true);

    fetch('/api/member/session')
      .then(async (res) => {
        if (res.ok) {
          router.push('/membros');
          return;
        }
        if (res.status === 403) {
          const data = (await res.json().catch(() => ({}))) as { email?: string };
          setState({ status: 'not-member', email: data.email ?? '' });
          return;
        }
        setState({ status: 'anonymous' });
      })
      .catch(() => setState({ status: 'anonymous' }));
  }, [router]);

  return (
    <section className="flex min-h-[70vh] items-center justify-center py-16 px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/30">
            <Snowflake className="h-8 w-8 text-cyan-400" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">Área do Membro</h1>
          <p className="mt-1 text-sm text-polar-400">Entre com a sua conta Google</p>
        </div>

        <div className="rounded-xl border border-navy-800 bg-navy-900/80 p-6">
          {loginError && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              Não foi possível entrar com o Google. Tente novamente.
            </div>
          )}

          {state.status === 'checking' && (
            <p className="text-center text-sm text-polar-400">Verificando sessão...</p>
          )}

          {state.status === 'anonymous' && (
            <>
              <GoogleSignInButton callbackUrl="/membros" />
              <p className="mt-4 text-center text-xs text-polar-500">
                Use o e-mail Google que a diretoria cadastrou para você.
              </p>
            </>
          )}

          {state.status === 'not-member' && (
            <div className="space-y-4 text-center">
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
                A conta <strong className="break-all">{state.email}</strong> ainda não está cadastrada
                como membro. Peça à diretoria para cadastrar este e-mail, ou entre com outra conta.
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => void signOut({ callbackUrl: '/membros/login' })}
              >
                Trocar de conta
              </Button>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-polar-500">
          O cadastro de membros é feito pela diretoria.{' '}
          <Link href="/contato" className="text-cyan-400 hover:underline">
            Entre em contato
          </Link>{' '}
          para se tornar membro.
        </p>
      </div>
    </section>
  );
}
