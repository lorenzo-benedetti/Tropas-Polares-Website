'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { CheckCircle, Clock, Send, Copy, Check } from 'lucide-react';
import { Badge, Button, Input, Textarea } from '@/components/ui';
import { GoogleSignInButton } from '@/components/features/google-signin-button';
import { ImageAnswerInput } from '@/components/features/image-answer-input';
import { cn } from '@/lib/utils';

type WindowState = 'disabled' | 'upcoming' | 'open' | 'closed';
type Status = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'WAITLIST' | 'CANCELLED' | 'REMOVED';
type FieldType = 'RADIO' | 'CHECKBOXES' | 'SELECT' | 'SHORT_TEXT' | 'LONG_TEXT' | 'NUMBER' | 'ACCEPT' | 'IMAGES';
type Answer = string | string[] | boolean;

export interface PanelTrack {
  id: string;
  title: string;
  description: string | null;
  membersOnly: boolean;
  isFull: boolean;
  requiresApproval: boolean;
  generateCode: boolean;
  /** Período próprio da modalidade (dentro do período do evento) */
  windowState: WindowState;
  opensAtLabel: string | null;
  /** Taxa que vale para esta modalidade (dela ou do evento). null = sem taxa */
  fee: { amount: number | null; note: string | null } | null;
}

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function FeeLine({ fee, compact }: { fee: { amount: number | null; note: string | null }; compact?: boolean }) {
  return (
    <div className={cn('rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-300', compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm')}>
      Taxa{fee.amount !== null ? <>: <strong>{brl(fee.amount)}</strong></> : null}
      {fee.note ? <>. {fee.note}</> : null}
      <span className="mt-0.5 block text-[11px] text-amber-400/80">O pagamento não é feito pelo site.</span>
    </div>
  );
}

export interface PanelField {
  id: string;
  label: string;
  type: FieldType;
  options: string[];
  required: boolean;
  helpText: string | null;
  /** Modalidades em que a pergunta aparece. Vazio = todas. */
  trackIds: string[];
}

interface Props {
  eventSlug: string;
  layout: 'compact' | 'full';
  windowState: WindowState;
  opensAtLabel?: string | null;
  waitlistEnabled: boolean;
  eventMembersOnly: boolean;

  googleEnabled: boolean;
  tracks: PanelTrack[];
  fields: PanelField[];
}

interface Me {
  loggedIn: boolean;
  isMember?: boolean;
  name?: string;
  email?: string;
  registrations: { id: string; trackId: string; status: Status; validationCode: string | null }[];
}

const STATUS_TEXT: Partial<Record<Status, { title: string; text: string; tone: string }>> = {
  CONFIRMED: { title: 'Inscrição confirmada', text: 'Você está inscrito.', tone: 'text-emerald-400' },
  PENDING: { title: 'Inscrição enviada', text: 'Aguardando a confirmação da organização.', tone: 'text-amber-300' },
  WAITLIST: { title: 'Lista de espera', text: 'Avisaremos por e-mail se abrir uma vaga.', tone: 'text-cyan-300' },
  REMOVED: { title: 'Inscrição retirada', text: 'Retirada pela organização. Fale com a diretoria.', tone: 'text-red-400' },
  REJECTED: { title: 'Inscrição recusada', text: 'Recusada pela organização. Fale com a diretoria.', tone: 'text-red-400' },
};

const inputBase =
  'w-full rounded-lg border border-navy-700 bg-navy-900/50 px-4 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50';

export function EventRegistrationPanel(props: Props) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [openTrack, setOpenTrack] = useState<string | null>(props.tracks.length === 1 ? props.tracks[0]?.id ?? null : null);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState<{ trackId: string; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/events/${props.eventSlug}/register`, { cache: 'no-store' });
    const data = (await res.json().catch(() => ({ loggedIn: false, registrations: [] }))) as Me;
    setMe(data);
    if (data.name) setName((n) => n || data.name || '');
  }, [props.eventSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  const fieldsFor = (trackId: string) =>
    props.fields.filter((f) => f.trackIds.length === 0 || f.trackIds.includes(trackId) || trackId === 'default');

  const submit = async (e: FormEvent, track: PanelTrack) => {
    e.preventDefault();
    setError('');
    // Checagem local de obrigatórios (o servidor confere de novo)
    for (const f of fieldsFor(track.id)) {
      const v = answers[f.id];
      const empty = v === undefined || v === false || v === '' || (Array.isArray(v) && v.length === 0);
      if (f.required && empty) {
        setError(f.type === 'ACCEPT' ? `Marque: "${f.label}"` : `Preencha: "${f.label}"`);
        return;
      }
    }
    setBusy(true);
    try {
      const own = Object.fromEntries(fieldsFor(track.id).filter((f) => answers[f.id] !== undefined).map((f) => [f.id, answers[f.id]]));
      const res = await fetch(`/api/events/${props.eventSlug}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, trackId: track.id === 'default' ? undefined : track.id, answers: own }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Erro ao realizar inscrição');
      setMessage({ trackId: track.id, text: data.message || '' });
      setOpenTrack(null);
      await load();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao realizar inscrição');
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (trackId: string) => {
    if (!confirm('Cancelar sua inscrição?')) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/events/${props.eventSlug}/register`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackId: trackId === 'default' ? undefined : trackId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Erro ao cancelar');
      setMessage(null);
      await load();
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao cancelar');
    } finally {
      setBusy(false);
    }
  };

  /* ------------------------------- estados gerais ------------------------------- */

  // Taxa: com uma só modalidade, aviso no topo; com várias, cada card mostra a sua
  const singleFee = props.tracks.length === 1 ? props.tracks[0]?.fee ?? null : null;
  const feeBox = singleFee && (
    <div className="mb-4">
      <FeeLine fee={singleFee} />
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

  const allMembersOnly = props.eventMembersOnly || props.tracks.every((t) => t.membersOnly);

  if (!me.loggedIn) {
    return (
      <div>
        {props.layout === 'compact' && <h3 className="mb-2 text-lg font-semibold text-white">Inscrever-se</h3>}
        {feeBox}
        {props.tracks.length > 1 && (
          <ul className="mb-4 space-y-2">
            {props.tracks.map((t) => (
              <li key={t.id} className="rounded-lg border border-navy-800 bg-navy-900/40 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-white">{t.title}</span>
                  {t.membersOnly && <Badge variant="info">Só membros</Badge>}
                  {t.windowState === 'upcoming' && <Badge variant="warning">Abre em {t.opensAtLabel ?? 'breve'}</Badge>}
                </div>
                {t.description && <p className="mt-1 whitespace-pre-line text-xs text-polar-400">{t.description}</p>}
                {t.fee && <div className="mt-2"><FeeLine fee={t.fee} compact /></div>}
              </li>
            ))}
          </ul>
        )}
        <p className="mb-4 text-sm text-polar-400">
          {allMembersOnly
            ? 'Inscrição exclusiva para membros. Entre com o e-mail Google cadastrado pela diretoria.'
            : 'Entre com sua conta Google para se inscrever.'}
        </p>
        <div className={props.layout === 'full' ? 'max-w-xs' : undefined}>
          {props.googleEnabled ? (
            <GoogleSignInButton callbackUrl={`/eventos/${props.eventSlug}${props.layout === 'full' ? '#inscricao' : ''}`} />
          ) : (
            <p className="text-xs text-amber-300">O login com Google ainda não está configurado.</p>
          )}
        </div>
      </div>
    );
  }

  /* ---------------------------------- logado ---------------------------------- */

  return (
    <div className="space-y-4">
      {props.layout === 'compact' && <h3 className="text-lg font-semibold text-white">Inscrição</h3>}
      {feeBox}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-polar-500">
        <span className="break-all">
          Conta: {me.email} · {me.isMember ? 'Membro' : 'Visitante'}
        </span>
        <button type="button" onClick={() => void signOut({ callbackUrl: `/eventos/${props.eventSlug}` })} className="text-cyan-400 underline">
          Trocar de conta
        </button>
      </div>

      {props.tracks.map((track) => {
        const reg = me.registrations.find(
          (r) => (r.trackId === track.id || track.id === 'default') && r.status !== 'CANCELLED',
        );
        const info = reg ? STATUS_TEXT[reg.status] : undefined;
        const blocked = (props.eventMembersOnly || track.membersOnly) && !me.isMember;
        const isOpen = openTrack === track.id && !reg;
        const showHeader = props.tracks.length > 1 || props.layout === 'full';

        return (
          <div
            key={track.id}
            className={cn(
              showHeader && 'rounded-xl border p-4',
              showHeader && (reg ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-navy-800 bg-navy-900/40'),
            )}
          >
            {showHeader && (
              <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-white">{track.title}</p>
                  {track.description && <p className="mt-1 whitespace-pre-line text-sm text-polar-400">{track.description}</p>}
                  {props.tracks.length > 1 && track.fee && (
                    <div className="mt-2">
                      <FeeLine fee={track.fee} compact />
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  {track.membersOnly && <Badge variant="info">Só membros</Badge>}
                  {track.isFull && <Badge variant="error">{props.waitlistEnabled ? 'Lotado · espera' : 'Lotado'}</Badge>}
                </div>
              </div>
            )}

            {reg && info && (
              <div className="py-1">
                <p className={cn('flex items-center gap-2 font-medium', info.tone)}>
                  <CheckCircle size={18} /> {info.title}
                </p>
                <p className="mt-1 text-sm text-polar-400">
                  {message?.trackId === track.id && message.text ? message.text : info.text}
                </p>
                {reg.validationCode && reg.status !== 'REMOVED' && <CodeBox code={reg.validationCode} />}
                {['CONFIRMED', 'PENDING', 'WAITLIST'].includes(reg.status) && (
                  <button type="button" disabled={busy} onClick={() => void cancel(track.id)} className="mt-3 text-xs text-polar-500 underline hover:text-red-400">
                    Cancelar esta inscrição
                  </button>
                )}
              </div>
            )}

            {!reg && blocked && (
              <p className="text-sm text-amber-300">
                Exclusivo para membros. A conta {me.email} não está cadastrada como membro.
              </p>
            )}

            {!reg && !blocked && track.windowState === 'upcoming' && (
              <p className="flex items-center gap-2 text-sm text-amber-300">
                <Clock size={14} /> Inscrições desta modalidade abrem em {track.opensAtLabel ?? 'breve'}.
              </p>
            )}
            {!reg && !blocked && track.windowState === 'closed' && (
              <p className="text-sm text-polar-400">As inscrições desta modalidade foram encerradas.</p>
            )}

            {!reg && !blocked && !isOpen && track.windowState === 'open' && (
              <Button type="button" size="sm" disabled={track.isFull && !props.waitlistEnabled} onClick={() => { setOpenTrack(track.id); setError(''); }}>
                {track.isFull ? 'Entrar na lista de espera' : props.tracks.length > 1 ? 'Inscrever nesta modalidade' : 'Inscrever-se'}
              </Button>
            )}

            {isOpen && !blocked && track.windowState === 'open' && (
              <form onSubmit={(e) => void submit(e, track)} className="mt-2 space-y-3">
                {track.isFull && (
                  <p className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-200">
                    Vagas esgotadas: sua inscrição entra na lista de espera.
                  </p>
                )}
                <div className={cn('grid gap-3', props.layout === 'full' && 'sm:grid-cols-2')}>
                  <Input id={`name-${track.id}`} label="Nome completo *" value={name} onChange={(e) => setName(e.target.value)} required />
                  <Input id={`phone-${track.id}`} type="tel" label="Celular (WhatsApp) *" placeholder="(41) 99999-9999" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                </div>
                {fieldsFor(track.id).map((f) => (
                  <FieldInput key={f.id} field={f} value={answers[f.id]} onChange={(v) => setAnswers((a) => ({ ...a, [f.id]: v }))} uploadUrl={`/api/events/${props.eventSlug}/register/upload`} />
                ))}
                {error && <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">{error}</div>}
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" isLoading={busy} leftIcon={!busy ? <Send size={16} /> : undefined} className={props.layout === 'compact' ? 'w-full' : undefined}>
                    {track.isFull ? 'Entrar na lista de espera' : 'Confirmar inscrição'}
                  </Button>
                  {props.tracks.length > 1 && (
                    <button type="button" onClick={() => setOpenTrack(null)} className="text-xs text-polar-500 hover:text-white">Cancelar</button>
                  )}
                </div>
                {track.generateCode && <p className="text-xs text-polar-500">Após a inscrição você recebe um código de 6 dígitos.</p>}
              </form>
            )}
          </div>
        );
      })}
    </div>
  );
}

function CodeBox({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-3 inline-flex items-center gap-2">
      <span className="text-xs text-polar-400">Seu código:</span>
      <span className="rounded-md border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 font-mono text-lg font-bold tracking-[0.3em] text-cyan-300">{code}</span>
      <button
        type="button"
        onClick={() => { void navigator.clipboard?.writeText(code).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); }}
        className="rounded p-1.5 text-polar-400 hover:text-white"
        aria-label="Copiar código"
      >
        {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
      </button>
    </div>
  );
}

function FieldInput({ field, value, onChange, uploadUrl }: { field: PanelField; value: Answer | undefined; onChange: (v: Answer) => void; uploadUrl: string }) {
  const label = `${field.label}${field.required && field.type !== 'ACCEPT' ? ' *' : ''}`;
  const help = field.helpText ? <p className="mt-1 text-xs text-polar-500">{field.helpText}</p> : null;

  switch (field.type) {
    case 'SHORT_TEXT':
      return <Input id={`f-${field.id}`} label={label} maxLength={200} value={typeof value === 'string' ? value : ''} onChange={(e) => onChange(e.target.value)} helperText={field.helpText ?? undefined} />;
    case 'LONG_TEXT':
      return <Textarea id={`f-${field.id}`} label={label} maxLength={3000} value={typeof value === 'string' ? value : ''} onChange={(e) => onChange(e.target.value)} helperText={field.helpText ?? undefined} />;
    case 'NUMBER':
      return <Input id={`f-${field.id}`} label={label} inputMode="decimal" value={typeof value === 'string' ? value : ''} onChange={(e) => onChange(e.target.value)} helperText={field.helpText ?? undefined} />;
    case 'SELECT':
      return (
        <div>
          <label htmlFor={`f-${field.id}`} className="mb-1.5 block text-sm font-medium text-polar-200">{label}</label>
          <select id={`f-${field.id}`} value={typeof value === 'string' ? value : ''} onChange={(e) => onChange(e.target.value)} className={inputBase}>
            <option value="">Selecione...</option>
            {field.options.map((o) => <option key={o} value={o} className="bg-navy-900">{o}</option>)}
          </select>
          {help}
        </div>
      );
    case 'RADIO':
      return (
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-polar-200">{label}</legend>
          <div className="flex flex-wrap gap-2">
            {field.options.map((o) => (
              <label key={o} className={cn('cursor-pointer rounded-full border px-3 py-1.5 text-sm transition-colors', value === o ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200' : 'border-navy-700 text-polar-300 hover:border-navy-600')}>
                <input type="radio" name={`f-${field.id}`} value={o} checked={value === o} onChange={() => onChange(o)} className="sr-only" />
                {o}
              </label>
            ))}
          </div>
          {help}
        </fieldset>
      );
    case 'CHECKBOXES': {
      const selected = Array.isArray(value) ? value : [];
      return (
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-polar-200">{label}</legend>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {field.options.map((o) => (
              <label key={o} className="flex cursor-pointer items-start gap-2 text-sm text-polar-200">
                <input type="checkbox" checked={selected.includes(o)} onChange={(e) => onChange(e.target.checked ? [...selected, o] : selected.filter((x) => x !== o))} className="mt-0.5 h-4 w-4 accent-cyan-500" />
                {o}
              </label>
            ))}
          </div>
          {help}
        </fieldset>
      );
    }
    case 'IMAGES':
      return (
        <ImageAnswerInput
          id={`f-${field.id}`}
          label={label}
          helpText={field.helpText}
          value={Array.isArray(value) ? value : []}
          onChange={onChange}
          uploadUrl={uploadUrl}
        />
      );
    case 'ACCEPT':
      return (
        <div>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-polar-200">
            <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 accent-cyan-500" />
            {field.label}
          </label>
          {help}
        </div>
      );
  }
}
