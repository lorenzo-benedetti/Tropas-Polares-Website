'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { CheckCircle2, Copy, Check, AlertTriangle, Info } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import { signOut } from 'next-auth/react';
import { GoogleSignInButton } from '@/components/features/google-signin-button';
import { cn } from '@/lib/utils';
import {
  ABERTO_CATEGORIES,
  GOLDEN_BRUSH_ID,
  PARADE_2027,
  PARADE_PATHS,
  TROFEU_CATEGORIES,
  type ParadeModalityValue,
  type ParadeWindowState,
} from '@/lib/parade';

interface SubmitResult {
  validationCode: string | null;
  isMember: boolean;
}

/** Quem está logado (conta Google). 
ull = visitante sem login. */
export interface Viewer {
  email: string;
  name: string;
  isMember: boolean;
}

interface AccessProps {
  windowState: ParadeWindowState;
  viewer: Viewer | null;
  /** false quando GOOGLE_CLIENT_ID/SECRET não estão configurados */
  googleEnabled: boolean;
}

type SubmitState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'error'; message: string }
  | { status: 'success'; result: SubmitResult };

/** Envia a inscrição para a API e controla estado de envio/erro/sucesso. */
function useParadeSubmit(modality: ParadeModalityValue) {
  const [state, setState] = useState<SubmitState>({ status: 'idle' });

  const submit = async (payload: Record<string, unknown>) => {
    setState({ status: 'submitting' });
    try {
      const res = await fetch('/api/parade/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, modality }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        validationCode?: string | null;
        isMember?: boolean;
      };
      if (!res.ok) {
        setState({ status: 'error', message: data.error || 'Erro ao enviar inscrição.' });
        return;
      }
      setState({
        status: 'success',
        result: { validationCode: data.validationCode ?? null, isMember: data.isMember ?? false },
      });
    } catch {
      setState({ status: 'error', message: 'Falha de conexão. Tente novamente.' });
    }
  };

  return { state, submit, reset: () => setState({ status: 'idle' }) };
}

/* ------------------------------ UI helpers ------------------------------ */

function CheckItem({
  name,
  checked,
  onChange,
  children,
  required,
  className,
}: {
  name: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  children: ReactNode;
  required?: boolean;
  className?: string;
}) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3 text-sm text-polar-200', className)}>
      <input
        type="checkbox"
        name={name}
        required={required}
        {...(checked !== undefined ? { checked } : {})}
        onChange={(e) => onChange?.(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-navy-700 bg-navy-900 accent-cyan-500"
      />
      <span>{children}</span>
    </label>
  );
}

function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Não preencha este campo
        <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

function ClosedNotice({ state, opensLabel }: { state: ParadeWindowState; opensLabel: string }) {
  if (state === 'open') return null;
  return (
    <div className="mb-4 flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
      <AlertTriangle size={18} className="mt-0.5 shrink-0" />
      <p>
        {state === 'upcoming'
          ? `As inscrições ainda não abriram. ${opensLabel}`
          : 'As inscrições do Tropas Parade 2027 foram encerradas.'}
      </p>
    </div>
  );
}

function FormError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
    >
      {message}
    </div>
  );
}

function ViewerBar({ viewer }: { viewer: Viewer }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-800 bg-navy-900/60 px-4 py-2.5 text-xs text-polar-300">
      <span>
        Inscrevendo como <strong className="text-white">{viewer.name}</strong> ({viewer.email}) ·{' '}
        <span className={viewer.isMember ? 'text-emerald-400' : 'text-polar-400'}>
          {viewer.isMember ? 'Membro' : 'Visitante'}
        </span>
      </span>
      <button
        type="button"
        onClick={() => void signOut({ callbackUrl: PARADE_PATHS.page })}
        className="text-cyan-400 underline underline-offset-2 hover:text-cyan-300"
      >
        Trocar de conta
      </button>
    </div>
  );
}

/**
 * Exige login com Google. Em modalidades exclusivas (memberOnly), exige também
 * que o e-mail esteja cadastrado como membro ativo.
 */
function AccessGate({
  viewer,
  googleEnabled,
  memberOnly,
  anchor,
  children,
}: {
  viewer: Viewer | null;
  googleEnabled: boolean;
  memberOnly: boolean;
  anchor: string;
  children: ReactNode;
}) {
  if (!viewer) {
    return (
      <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6 text-center sm:p-8">
        <p className="font-display text-lg font-bold text-white">Entre para se inscrever</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-polar-400">
          {memberOnly
            ? 'Esta inscrição é exclusiva para membros. Entre com o e-mail Google que a diretoria cadastrou para você.'
            : 'A inscrição exige uma conta Google. Você não precisa ser membro para participar do Parade Aberto.'}
        </p>
        <div className="mx-auto mt-5 max-w-xs">
          {googleEnabled ? (
            <GoogleSignInButton callbackUrl={`${PARADE_PATHS.page}#${anchor}`} />
          ) : (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
              O login com Google ainda não está configurado neste site.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (memberOnly && !viewer.isMember) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-6 text-center sm:p-8">
        <p className="font-display text-lg font-bold text-white">Inscrição exclusiva para membros</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-polar-300">
          A conta <strong className="break-all">{viewer.email}</strong> não está cadastrada como membro
          ativo. Peça à diretoria para cadastrar este e-mail ou entre com outra conta.
        </p>
        <div className="mx-auto mt-5 max-w-xs">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => void signOut({ callbackUrl: `${PARADE_PATHS.page}#${anchor}` })}
          >
            Trocar de conta
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <ViewerBar viewer={viewer} />
      {children}
    </>
  );
}

function FormShell({
  onSubmit,
  children,
}: {
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-5 sm:p-8">
      <form onSubmit={onSubmit} className="relative flex flex-col gap-5" noValidate={false}>
        <Honeypot />
        {children}
      </form>
    </div>
  );
}

function SuccessCard({
  title,
  validationCode,
  isMember,
  onReset,
}: {
  title: string;
  validationCode: string | null;
  isMember?: boolean;
  onReset: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!validationCode) return;
    try {
      await navigator.clipboard.writeText(validationCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard indisponível: o código segue visível na tela */
    }
  };

  return (
    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center sm:p-8">
      <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
      <h3 className="mt-4 font-display text-xl font-bold text-white">{title}</h3>
      <p className="mt-2 text-sm text-polar-300">Sua inscrição foi recebida com sucesso.</p>

      {validationCode && (
        <div className="mx-auto mt-6 max-w-md">
          <p className="text-xs font-medium uppercase tracking-wide text-polar-400">
            Seu código de validação
          </p>
          <div className="mt-2 flex items-center justify-center gap-3">
            <span
              className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-6 py-3 font-mono text-3xl font-bold tracking-[0.35em] text-cyan-300"
              aria-label={`Código ${validationCode.split('').join(' ')}`}
            >
              {validationCode}
            </span>
            <button
              type="button"
              onClick={copy}
              className="rounded-lg border border-navy-700 p-3 text-polar-300 transition-colors hover:border-cyan-500/40 hover:text-white"
              aria-label="Copiar código"
            >
              {copied ? <Check size={18} className="text-emerald-400" /> : <Copy size={18} />}
            </button>
          </div>
          <div className="mt-5 rounded-lg border border-navy-800 bg-navy-950/60 p-4 text-left text-sm text-polar-300">
            <p className="font-semibold text-white">Próximo passo (Art. 38)</p>
            <p className="mt-1">
              Anote o código em um papel e fotografe-o ao lado da peça. Envie por WhatsApp ou
              e-mail ao menos duas fotos: uma com a pintura em andamento e outra da peça pronta.
            </p>
            <p className="mt-2 font-semibold text-amber-300">Guarde este código: ele não será exibido novamente.</p>
            {!isMember && (
              <p className="mt-2 text-polar-400">
                Taxa de inscrição para não associados: R$ {PARADE_2027.abertoFee},00, válida para as
                duas categorias (Art. 37).
              </p>
            )}
          </div>
        </div>
      )}

      <div className="mt-6">
        <Button type="button" variant="outline" size="sm" onClick={onReset}>
          Fazer outra inscrição
        </Button>
      </div>
    </div>
  );
}

function RegulationLink() {
  return (
    <Link
      href={PARADE_PATHS.regulation}
      target="_blank"
      className="text-cyan-400 underline underline-offset-2 hover:text-cyan-300"
    >
      regulamento
    </Link>
  );
}

/* ---------------------------------- Mostra --------------------------------- */

export function MostraForm({ windowState, viewer, googleEnabled }: AccessProps) {
  const { state, submit, reset } = useParadeSubmit('MOSTRA');
  const disabled = windowState !== 'open' || state.status === 'submitting';

  if (state.status === 'success') {
    return <SuccessCard title="Inscrição na Mostra Tropas" validationCode={null} onReset={reset} />;
  }

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    void submit({
      name: fd.get('name'),

      whatsapp: fd.get('whatsapp'),
      pieceCount: fd.get('pieceCount'),
      memberConfirmed: fd.get('memberConfirmed') === 'on',
      _gotcha: fd.get('_gotcha'),
    });
  };

  return (
    <>
      <ClosedNotice state={windowState} opensLabel={`Período: ${PARADE_2027.membersWindowLabel}.`} />
      <AccessGate viewer={viewer} googleEnabled={googleEnabled} memberOnly={true} anchor="mostra">
      <FormShell onSubmit={onSubmit}>
        <Input id="mostra-name" name="name" label="Nome completo *" required defaultValue={viewer?.name ?? ''} placeholder="Seu nome completo" />
        
        <Input id="mostra-whatsapp" name="whatsapp" type="tel" label="WhatsApp *" required placeholder="(41) 99999-9999" />
        <Input
          id="mostra-pieces"
          name="pieceCount"
          type="number"
          min={1}
          max={PARADE_2027.mostraMaxPieces}
          label="Quantas peças você pretende expor? *"
          required
          placeholder={`1 a ${PARADE_2027.mostraMaxPieces}`}
          helperText="Usado apenas para planejar o espaço (Art. 11)."
        />
        <CheckItem name="memberConfirmed" required>
          Sou associado do Tropas Polares e as peças foram pintadas por mim.
        </CheckItem>
        {state.status === 'error' && <FormError message={state.message} />}
        <Button type="submit" size="lg" disabled={disabled} isLoading={state.status === 'submitting'}>
          Enviar inscrição na Mostra
        </Button>
      </FormShell>
      </AccessGate>
    </>
  );
}

/* --------------------------------- Troféus --------------------------------- */

export function TrofeusForm({ windowState, viewer, googleEnabled }: AccessProps) {
  const { state, submit, reset } = useParadeSubmit('TROFEUS');
  const [selected, setSelected] = useState<string[]>([]);
  const [categoryError, setCategoryError] = useState('');
  const disabled = windowState !== 'open' || state.status === 'submitting';
  const goldenSelected = selected.includes(GOLDEN_BRUSH_ID);

  if (state.status === 'success') {
    return <SuccessCard title="Inscrição nos Troféus Tropas" validationCode={null} onReset={reset} />;
  }

  const toggle = (id: string, checked: boolean) => {
    setCategoryError('');
    setSelected((prev) => (checked ? [...prev, id] : prev.filter((c) => c !== id)));
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (selected.length === 0) {
      setCategoryError('Selecione pelo menos uma categoria.');
      return;
    }
    const fd = new FormData(e.currentTarget);
    void submit({
      name: fd.get('name'),

      whatsapp: fd.get('whatsapp'),
      categories: selected,
      piecesDescription: fd.get('piecesDescription'),
      goldenBrushEligible: goldenSelected ? fd.get('goldenBrushEligible') === 'on' : undefined,
      memberConfirmed: fd.get('memberConfirmed') === 'on',
      acceptRegulation: fd.get('acceptRegulation') === 'on',
      authorshipConfirmed: fd.get('authorshipConfirmed') === 'on',
      _gotcha: fd.get('_gotcha'),
    });
  };

  return (
    <>
      <ClosedNotice state={windowState} opensLabel={`Período: ${PARADE_2027.membersWindowLabel}.`} />
      <AccessGate viewer={viewer} googleEnabled={googleEnabled} memberOnly={true} anchor="trofeus">
      <FormShell onSubmit={onSubmit}>
        <Input id="trofeus-name" name="name" label="Nome completo *" required defaultValue={viewer?.name ?? ''} placeholder="Seu nome completo" />
        
        <Input id="trofeus-whatsapp" name="whatsapp" type="tel" label="WhatsApp *" required placeholder="(41) 99999-9999" />

        <fieldset>
          <legend className="mb-2 block text-sm font-medium text-polar-200">Categorias *</legend>
          <div className="grid grid-cols-1 gap-2">
            {TROFEU_CATEGORIES.map((cat) => {
              const isOn = selected.includes(cat.id);
              return (
                <div
                  key={cat.id}
                  className={cn(
                    'rounded-lg border p-3 transition-colors',
                    isOn ? 'border-cyan-500/40 bg-cyan-500/5' : 'border-navy-800 bg-navy-950/40',
                    cat.id === GOLDEN_BRUSH_ID && 'border-amber-500/30',
                  )}
                >
                  <CheckItem name="categories" checked={isOn} onChange={(c) => toggle(cat.id, c)}>
                    <span className="font-medium text-white">{cat.label}</span>
                    <span className="mt-0.5 block text-xs text-polar-400">{cat.description}</span>
                    <span className="mt-0.5 block text-xs text-polar-500">
                      Base: {cat.base} · Altura: {cat.height}
                    </span>
                    {cat.special && (
                      <span className="mt-1.5 flex items-start gap-1.5 text-xs text-amber-300">
                        <Info size={13} className="mt-0.5 shrink-0" />
                        {cat.special}
                      </span>
                    )}
                  </CheckItem>
                </div>
              );
            })}
          </div>
          {categoryError && <p className="mt-2 text-xs text-red-400">{categoryError}</p>}
        </fieldset>

        {goldenSelected && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
            <CheckItem name="goldenBrushEligible" required>
              Confirmo que venci mais de uma categoria no Parade anterior e posso disputar o Pincel de Ouro (Art. 24).
            </CheckItem>
          </div>
        )}

        <Textarea
          id="trofeus-description"
          name="piecesDescription"
          label="Descreva cada peça inscrita, indicando a categoria *"
          required
          rows={4}
          minLength={10}
          placeholder="Melhor Miniatura: Capitão Space Marine / Melhor Exército: Orks, 45 modelos em 4 unidades"
          helperText="Até 2 peças por categoria; a mesma peça só pode ser inscrita em uma categoria (Art. 15)."
        />

        <CheckItem name="memberConfirmed" required>
          Sou associado do Tropas Polares e manterei a mensalidade em dia desde{' '}
          {PARADE_2027.dates.membershipDeadlineLabel} até a premiação (Art. 12).
        </CheckItem>
        <CheckItem name="acceptRegulation" required>
          Li e aceito o <RegulationLink /> do Tropas Parade 2027.
        </CheckItem>
        <CheckItem name="authorshipConfirmed" required>
          As peças foram pintadas por mim e nunca foram inscritas em um Parade anterior.
        </CheckItem>

        {state.status === 'error' && <FormError message={state.message} />}
        <Button type="submit" size="lg" disabled={disabled} isLoading={state.status === 'submitting'}>
          Enviar inscrição nos Troféus Tropas
        </Button>
      </FormShell>
      </AccessGate>
    </>
  );
}

/* ------------------------------- Parade Aberto ------------------------------ */

export function AbertoForm({ windowState, viewer, googleEnabled }: AccessProps) {
  const { state, submit, reset } = useParadeSubmit('ABERTO');
  const [selected, setSelected] = useState<string[]>([]);
  const [categoryError, setCategoryError] = useState('');
  const disabled = windowState !== 'open' || state.status === 'submitting';

  if (state.status === 'success') {
    return (
      <SuccessCard
        title="Inscrição no Parade Aberto"
        validationCode={state.result.validationCode}
        isMember={state.result.isMember}
        onReset={() => {
          setSelected([]);
          reset();
        }}
      />
    );
  }

  const toggle = (id: string, checked: boolean) => {
    setCategoryError('');
    setSelected((prev) => (checked ? [...prev, id] : prev.filter((c) => c !== id)));
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (selected.length === 0) {
      setCategoryError('Selecione pelo menos uma categoria.');
      return;
    }
    const fd = new FormData(e.currentTarget);
    void submit({
      name: fd.get('name'),

      whatsapp: fd.get('whatsapp'),
      city: fd.get('city'),
      portfolio: fd.get('portfolio') || undefined,
      categories: selected,
      acceptRegulation: fd.get('acceptRegulation') === 'on',
      authorshipConfirmed: fd.get('authorshipConfirmed') === 'on',
      _gotcha: fd.get('_gotcha'),
    });
  };

  return (
    <>
      <div className="mb-4 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-3 text-sm font-semibold text-cyan-300">
        Inscrições de {PARADE_2027.abertoWindowLabel}.
      </div>
      <ClosedNotice
        state={windowState}
        opensLabel={`O Parade Aberto recebe inscrições de ${PARADE_2027.abertoWindowLabel}.`}
      />
      <AccessGate viewer={viewer} googleEnabled={googleEnabled} memberOnly={false} anchor="aberto">
      <FormShell onSubmit={onSubmit}>
        <Input id="aberto-name" name="name" label="Nome completo *" required defaultValue={viewer?.name ?? ''} placeholder="Seu nome completo" />
        
        <Input id="aberto-whatsapp" name="whatsapp" type="tel" label="WhatsApp *" required placeholder="(41) 99999-9999" />
        <Input id="aberto-city" name="city" label="Cidade *" required placeholder="Sua cidade" />
        <Input id="aberto-portfolio" name="portfolio" label="Instagram ou portfólio" placeholder="@usuario ou https://..." />

        <p className="rounded-lg border border-navy-800 bg-navy-950/40 px-4 py-3 text-xs text-polar-300">
          {viewer?.isMember
            ? 'Você é membro: associados não pagam taxa de inscrição.'
            : `Taxa de R$ ${PARADE_2027.abertoFee},00 para não associados, válida para as duas categorias (Art. 37).`}
        </p>

        <fieldset>
          <legend className="mb-2 block text-sm font-medium text-polar-200">Categorias *</legend>
          <div className="flex flex-col gap-2">
            {ABERTO_CATEGORIES.map((cat) => {
              const isOn = selected.includes(cat.id);
              return (
                <div
                  key={cat.id}
                  className={cn(
                    'rounded-lg border p-3 transition-colors',
                    isOn ? 'border-cyan-500/40 bg-cyan-500/5' : 'border-navy-800 bg-navy-950/40',
                  )}
                >
                  <CheckItem name="categories" checked={isOn} onChange={(c) => toggle(cat.id, c)}>
                    <span className="font-medium text-white">{cat.label}</span>
                    <span className="mt-0.5 block text-xs text-polar-400">{cat.description}</span>
                  </CheckItem>
                </div>
              );
            })}
          </div>
          {categoryError && <p className="mt-2 text-xs text-red-400">{categoryError}</p>}
        </fieldset>

        <CheckItem name="acceptRegulation" required>
          Li e aceito o <RegulationLink /> do Tropas Parade 2027.
        </CheckItem>
        <CheckItem name="authorshipConfirmed" required>
          Declaro ser o autor da pintura. A peça não foi inscrita em Parade anterior nem premiada em outro
          concurso de pintura (Arts. 33 a 35 e 39).
        </CheckItem>

        {state.status === 'error' && <FormError message={state.message} />}
        <Button type="submit" size="lg" disabled={disabled} isLoading={state.status === 'submitting'}>
          Enviar inscrição no Parade Aberto
        </Button>
      </FormShell>
      </AccessGate>
    </>
  );
}
