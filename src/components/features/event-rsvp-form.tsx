'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { CheckCircle, Clock, Send } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { GoogleSignInButton } from '@/components/features/google-signin-button';

type WindowState = 'disabled' | 'upcoming' | 'open' | 'closed';
type Status = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'WAITLIST' | 'CANCELLED' | 'REMOVED';

interface EventRsvpFormProps {
  eventSlug: string;
  windowState: WindowState;
  opensAtLabel?: string | null;
  isFull: boolean;
  waitlistEnabled: boolean;
  membersOnly: boolean;
  isPaid: boolean;
  price: number | null;
  feeNote: string | null;
  googleEnabled: boolean;
}

interface Me {
  loggedIn: boolean;
  isMember?: boolean;
  name?: string;
  email?: string;
  registrations: { id: string; status: Status }[];
}

const STATUS_TEXT: Partial<Record<Status, { title: string; text: string }>> = {
  CONFIRMED: { title: 'Inscrição confirmada!', text: 'Você está inscrito neste evento.' },
  PENDING: { title: 'Inscrição enviada!', text: 'Aguardando a confirmação da organização.' },
  WAITLIST: { title: 'Você está na lista de espera', text: 'Avisaremos por e-mail se abrir uma vaga.' },
  REMOVED: { title: 'Inscrição retirada', text: 'Sua inscrição foi retirada pela organização. Fale com a diretoria.' },
  REJECTED: { title: 'Inscrição recusada', text: 'Sua inscrição foi recusada pela organização. Fale com a diretoria.' },
};

export function EventRsvpForm(props: EventRsvpFormProps) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const res = await fetch(`/api/events/${props.eventSlug}/register`, { cache: 'no-store' });
    const data = (await res.json().catch(() => ({ loggedIn: false, registrations: [] }))) as Me;
    setMe(data);
    if (data.name) setName((n) => n || data.name || '');
  }, [props.eventSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/events/${props.eventSlug}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Erro ao realizar inscrição');
      setMessage(data.message || '');
      await load();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao realizar inscrição');
    } finally {
      setIsLoading(false);
    }
  };

  const cancel = async () => {
    if (!confirm('Cancelar sua inscrição neste evento?')) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/events/${props.eventSlug}/register`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Erro ao cancelar');
      setMessage('');
      await load();
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao cancelar');
    } finally {
      setIsLoading(false);
    }
  };

  const feeBox = props.isPaid && (
    <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
      Evento com taxa{props.price ? <>: <strong>R$ {props.price.toFixed(2).replace('.', ',')}</strong></> : null}.
      <span className="mt-1 block text-xs text-amber-400/80">
        {props.feeNote || 'O pagamento não é feito pelo site. A organização informa como pagar.'}
      </span>
    </div>
  );

  if (props.windowState === 'disabled') {
    return <p className="text-center text-sm text-polar-400">Este evento não recebe inscrições pelo site.</p>;
  }
  if (props.windowState === 'upcoming') {
    return (
      <div className="text-center">
        <Clock className="mx-auto h-10 w-10 text-cyan-400" />
        <p className="mt-3 font-medium text-white">Inscrições em breve</p>
        {props.opensAtLabel && <p className="mt-1 text-sm text-polar-400">Abrem em {props.opensAtLabel}</p>}
      </div>
    );
  }
  if (props.windowState === 'closed') {
    return <p className="text-center text-sm text-polar-400">As inscrições deste evento foram encerradas.</p>;
  }

  if (!me) return <p className="text-center text-sm text-polar-400">Carregando...</p>;

  if (!me.loggedIn) {
    return (
      <div>
        <h3 className="mb-2 text-lg font-semibold text-white">Inscrever-se</h3>
        {feeBox}
        <p className="mb-4 text-sm text-polar-400">
          {props.membersOnly
            ? 'Evento exclusivo para membros. Entre com o e-mail Google cadastrado pela diretoria.'
            : 'Entre com sua conta Google para se inscrever.'}
        </p>
        {props.googleEnabled ? (
          <GoogleSignInButton callbackUrl={`/eventos/${props.eventSlug}`} />
        ) : (
          <p className="text-xs text-amber-300">O login com Google ainda não está configurado.</p>
        )}
      </div>
    );
  }

  const current = me.registrations.find((r) => r.status !== 'CANCELLED');
  if (current && STATUS_TEXT[current.status]) {
    const info = STATUS_TEXT[current.status]!;
    const canCancel = ['CONFIRMED', 'PENDING', 'WAITLIST'].includes(current.status);
    return (
      <div className="py-2 text-center">
        <CheckCircle className={`mx-auto h-12 w-12 ${current.status === 'CONFIRMED' ? 'text-emerald-400' : 'text-cyan-400'}`} />
        <h3 className="mt-3 text-lg font-semibold text-white">{info.title}</h3>
        <p className="mt-2 text-sm text-polar-400">{message || info.text}</p>
        {props.isPaid && current.status !== 'REMOVED' && (
          <p className="mt-2 text-xs text-amber-300">{props.feeNote || 'A taxa não é paga pelo site.'}</p>
        )}
        {canCancel && (
          <button type="button" onClick={() => void cancel()} disabled={isLoading} className="mt-4 text-xs text-polar-500 underline hover:text-red-400">
            Cancelar minha inscrição
          </button>
        )}
      </div>
    );
  }

  if (props.membersOnly && !me.isMember) {
    return (
      <div className="text-center text-sm">
        <p className="font-medium text-white">Evento exclusivo para membros</p>
        <p className="mt-2 text-polar-400">
          A conta <strong className="break-all">{me.email}</strong> não está cadastrada como membro.
        </p>
        <button type="button" onClick={() => void signOut({ callbackUrl: `/eventos/${props.eventSlug}` })} className="mt-3 text-cyan-400 underline">
          Trocar de conta
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit}>
      <h3 className="mb-2 text-lg font-semibold text-white">Inscrever-se</h3>
      {feeBox}
      {props.isFull && (
        <div className="mb-4 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-200">
          {props.waitlistEnabled
            ? 'Vagas esgotadas: sua inscrição entra na lista de espera.'
            : 'Vagas esgotadas.'}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">{error}</div>
      )}
      <p className="mb-3 break-all text-xs text-polar-500">Conta: {me.email}</p>
      <div className="space-y-3">
        <Input id="rsvp-name" label="Nome completo *" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input id="rsvp-phone" type="tel" label="Celular (WhatsApp) *" placeholder="(41) 99999-9999" value={phone} onChange={(e) => setPhone(e.target.value)} required />
      </div>
      <Button
        type="submit"
        className="mt-4 w-full"
        isLoading={isLoading}
        disabled={props.isFull && !props.waitlistEnabled}
        leftIcon={!isLoading ? <Send size={16} /> : undefined}
      >
        {props.isFull ? 'Entrar na lista de espera' : 'Confirmar inscrição'}
      </Button>
      <p className="mt-3 text-center text-xs text-polar-600">Seus dados são usados apenas para a organização do evento.</p>
    </form>
  );
}
