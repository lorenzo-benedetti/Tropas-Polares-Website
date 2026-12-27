'use client';

import { useEffect, useState } from 'react';
import { signOut } from 'next-auth/react';
import { Snowflake, ShieldCheck } from 'lucide-react';
import { GoogleSignInButton } from '@/components/features/google-signin-button';

export default function AdminLoginPage() {
  const [noPermission, setNoPermission] = useState(false);

  useEffect(() => {
    // Conta Google logada, mas sem acesso de administrador
    if (new URLSearchParams(window.location.search).get('erro') === 'sem-permissao') {
      setNoPermission(true);
    }
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-polar p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/30">
            <Snowflake className="h-8 w-8 text-cyan-400" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">Painel Admin</h1>
          <p className="mt-1 text-sm text-polar-400">Tropas Polares - Área da Diretoria</p>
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

        <div className="rounded-xl border border-navy-800 bg-navy-900/80 p-6 backdrop-blur-sm">
          <GoogleSignInButton callbackUrl="/admin" label="Entrar com Google" />
          <div className="mt-4 flex items-start gap-2 text-xs text-polar-400">
            <ShieldCheck size={14} className="mt-0.5 shrink-0 text-cyan-400" />
            <p>
              Depois do Google, será pedido o código do seu app autenticador (verificação em 2 etapas).
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-polar-600">Acesso restrito à diretoria da associação</p>
      </div>
    </div>
  );
}
