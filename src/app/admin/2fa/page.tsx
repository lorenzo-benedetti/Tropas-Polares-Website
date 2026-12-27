'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { ShieldCheck, Smartphone } from 'lucide-react';
import { SessionProvider } from '@/components/providers/session-provider';
import { Button, Input } from '@/components/ui';

type Status =
  | { step: 'loading' }
  | { step: 'error'; message: string }
  | { step: 'setup-intro' }
  | { step: 'setup'; secret: string; qrDataUrl: string }
  | { step: 'verify' };

const ERROR_MESSAGES: Record<string, string> = {
  invalid: 'Código incorreto. Confira o app e tente de novo.',
  locked: 'Muitas tentativas erradas. Aguarde 15 minutos e tente novamente.',
  'not-configured': 'O app autenticador ainda não foi configurado.',
};

function TwoFactor() {
  const router = useRouter();
  const { data: session, update } = useSession();
  const [status, setStatus] = useState<Status>({ step: 'loading' });
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/admin/2fa')
      .then(async (res) => {
        if (!res.ok) throw new Error('Sessão de administrador não encontrada.');
        const data = (await res.json()) as { enabled: boolean; lockedUntil: string | null };
        if (data.lockedUntil) setError(ERROR_MESSAGES.locked ?? '');
        setStatus(data.enabled ? { step: 'verify' } : { step: 'setup-intro' });
      })
      .catch((err: Error) => setStatus({ step: 'error', message: err.message }));
  }, []);

  const startSetup = async () => {
    setError('');
    const res = await fetch('/api/admin/2fa', { method: 'POST' });
    const data = (await res.json().catch(() => ({}))) as {
      secret?: string;
      qrDataUrl?: string;
      error?: string;
    };
    if (!res.ok || !data.secret || !data.qrDataUrl) {
      setError(data.error || 'Não foi possível iniciar a configuração.');
      return;
    }
    setStatus({ step: 'setup', secret: data.secret, qrDataUrl: data.qrDataUrl });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      // O código é conferido no servidor (callback jwt do NextAuth)
      const updated = await update({ totpCode: code.replace(/\s+/g, '') });
      if (updated?.user?.mfa) {
        router.replace('/admin');
        router.refresh();
        return;
      }
      setError(ERROR_MESSAGES[updated?.user?.mfaError ?? 'invalid'] ?? ERROR_MESSAGES.invalid ?? '');
      setCode('');
    } finally {
      setSubmitting(false);
    }
  };

  const codeForm = (
    <form onSubmit={submit} className="space-y-4">
      <Input
        id="totp-code"
        label="Código de 6 dígitos do app"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9 ]{6,7}"
        maxLength={7}
        placeholder="000000"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        required
        autoFocus
        className="text-center font-mono text-xl tracking-[0.4em]"
      />
      {error && (
        <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">
          {error}
        </div>
      )}
      <Button type="submit" className="w-full" isLoading={submitting}>
        Confirmar
      </Button>
    </form>
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-polar p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10">
            <ShieldCheck className="h-8 w-8 text-cyan-400" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">Verificação em 2 etapas</h1>
          {session?.user?.email && (
            <p className="mt-1 text-sm text-polar-400">{session.user.email}</p>
          )}
        </div>

        <div className="rounded-xl border border-navy-800 bg-navy-900/80 p-6 backdrop-blur-sm">
          {status.step === 'loading' && <p className="text-center text-sm text-polar-400">Carregando...</p>}

          {status.step === 'error' && <p className="text-center text-sm text-red-400">{status.message}</p>}

          {status.step === 'setup-intro' && (
            <div className="space-y-4 text-sm text-polar-300">
              <p>
                Para proteger o painel, todo administrador usa um <strong className="text-white">app autenticador</strong>{' '}
                no celular, além do login Google.
              </p>
              <ol className="list-decimal space-y-1 pl-5 text-polar-400">
                <li>
                  Instale o <strong className="text-polar-200">Google Authenticator</strong> (ou Microsoft Authenticator).
                </li>
                <li>Clique abaixo e escaneie o QR Code com o app.</li>
                <li>Digite o código de 6 dígitos que aparecer.</li>
              </ol>
              {error && <p className="text-sm text-red-400">{error}</p>}
              <Button type="button" className="w-full" leftIcon={<Smartphone size={16} />} onClick={startSetup}>
                Configurar app autenticador
              </Button>
            </div>
          )}

          {status.step === 'setup' && (
            <div className="space-y-5">
              <div className="text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={status.qrDataUrl}
                  alt="QR Code para o app autenticador"
                  width={220}
                  height={220}
                  className="mx-auto rounded-lg bg-white p-2"
                />
                <p className="mt-3 text-xs text-polar-400">Não consegue escanear? Digite esta chave no app:</p>
                <p className="mt-1 select-all break-all font-mono text-sm text-cyan-300">{status.secret}</p>
              </div>
              {codeForm}
            </div>
          )}

          {status.step === 'verify' && (
            <div className="space-y-4">
              <p className="text-sm text-polar-300">Abra o app autenticador e digite o código de <strong className="text-white">Tropas Polares Admin</strong>.</p>
              {codeForm}
              <p className="text-xs text-polar-500">
                Trocou de celular ou perdeu o app? Peça a um administrador principal para redefinir o seu 2FA.
              </p>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-polar-500">
          <button
            type="button"
            onClick={() => void signOut({ callbackUrl: '/admin/login' })}
            className="text-cyan-400 hover:underline"
          >
            Sair e trocar de conta
          </button>
        </p>
      </div>
    </div>
  );
}

export default function AdminTwoFactorPage() {
  return (
    <SessionProvider>
      <TwoFactor />
    </SessionProvider>
  );
}
