'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Download, RotateCcw, Search, UserMinus, X, ArrowUpCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { Badge, Button, Modal, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';

type Status = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'WAITLIST' | 'CANCELLED' | 'REMOVED';

interface Registration {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: Status;
  isMember: boolean;
  track: { id: string; title: string };
  answers: Record<string, unknown> | null;
  validationCode: string | null;
  feePaid: boolean;
  hasFee: boolean;
  removedReason: string | null;
  removedBy: string | null;
  removedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

interface ApiData {
  event: {
    id: string;
    title: string;
    maxParticipants: number | null;
    isPaid: boolean;
    waitlistEnabled: boolean;
    tracks: { id: string; title: string; capacity: number | null }[];
    formFields: { id: string; label: string; type?: string }[];
  };
  counts: Record<Status, number>;
  emailConfigured: boolean;
  registrations: Registration[];
}

const STATUS_INFO: Record<Status, { label: string; variant: 'success' | 'warning' | 'error' | 'info' | 'default' }> = {
  CONFIRMED: { label: 'Confirmado', variant: 'success' },
  PENDING: { label: 'Aguardando', variant: 'warning' },
  WAITLIST: { label: 'Lista de espera', variant: 'info' },
  REJECTED: { label: 'Recusado', variant: 'error' },
  REMOVED: { label: 'Retirado', variant: 'error' },
  CANCELLED: { label: 'Cancelou', variant: 'default' },
};

const FILTERS: { key: Status | ''; label: string }[] = [
  { key: '', label: 'Todos' },
  { key: 'CONFIRMED', label: 'Confirmados' },
  { key: 'PENDING', label: 'Aguardando' },
  { key: 'WAITLIST', label: 'Lista de espera' },
  { key: 'REMOVED', label: 'Retirados' },
  { key: 'REJECTED', label: 'Recusados' },
  { key: 'CANCELLED', label: 'Cancelaram' },
];

const fmt = (d: string) => new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

function answerText(value: unknown): string {
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
  return value === null || value === undefined ? '-' : String(value);
}

export function EventRegistrations({ eventId }: { eventId: string }) {
  const [data, setData] = useState<ApiData | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState<Status | ''>('');
  const [trackId, setTrackId] = useState('');
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  // Janela de motivo: retirar do evento ou recusar a inscrição (ambos avisam por e-mail)
  const [removing, setRemoving] = useState<Registration | null>(null);
  const [reasonMode, setReasonMode] = useState<'remove' | 'reject'>('remove');
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  const params = useMemo(() => {
    const p = new URLSearchParams();
    if (status) p.set('status', status);
    if (trackId) p.set('trackId', trackId);
    if (debounced) p.set('q', debounced);
    return p;
  }, [status, trackId, debounced]);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/events/${eventId}/registrations?${params.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao carregar inscrições');
      setData(json as ApiData);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar inscrições');
    }
  }, [eventId, params]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (reg: Registration, body: Record<string, unknown>, okMessage?: string) => {
    setBusyId(reg.id);
    setNotice('');
    try {
      const res = await fetch(`/api/admin/events/${eventId}/registrations/${reg.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Erro ao atualizar');
      if (body.action === 'remove' || body.action === 'reject') {
        const done = body.action === 'remove' ? 'retirado(a)' : 'recusado(a)';
        setNotice(
          json.emailSent
            ? `${reg.name} foi ${done} e avisado(a) por e-mail.`
            : json.emailNotConfigured
              ? `${reg.name} foi ${done}, mas o e-mail NÃO foi enviado: o envio de e-mail não está configurado no site.`
              : `${reg.name} foi ${done}, mas o e-mail NÃO foi enviado (${json.emailError || 'erro no envio'}).`,
        );
      } else if (okMessage) {
        setNotice(okMessage);
      }
      await load();
      return true;
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao atualizar');
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    if (reason.trim().length < 5) {
      alert('Informe o motivo (mín. 5 caracteres). Ele será enviado por e-mail à pessoa.');
      return;
    }
    const ok = await act(removing, { action: reasonMode, reason: reason.trim() });
    if (ok) {
      setRemoving(null);
      setReason('');
    }
  };

  if (error && !data) return <p className="text-red-400">{error}</p>;
  if (!data) return <p className="text-polar-400">Carregando inscrições...</p>;

  const { event, counts, registrations } = data;
  const active = counts.CONFIRMED + counts.PENDING;
  const csvHref = `/api/admin/events/${eventId}/registrations?${new URLSearchParams({ ...Object.fromEntries(params), format: 'csv' }).toString()}`;

  return (
    <div className="space-y-5">
      {/* Resumo */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SummaryCard label="Vagas ocupadas" value={event.maxParticipants ? `${active}/${event.maxParticipants}` : `${active}`} hint={event.maxParticipants ? undefined : 'ilimitado'} />
        <SummaryCard label="Confirmados" value={String(counts.CONFIRMED)} />
        <SummaryCard label="Aguardando" value={String(counts.PENDING)} />
        <SummaryCard label="Lista de espera" value={String(counts.WAITLIST)} hint={event.waitlistEnabled ? undefined : 'desativada'} />
      </div>

      {!data.emailConfigured && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-300">
          O envio de e-mail não está configurado (variáveis SMTP na Vercel). Avisos de retirada, recusa e vaga liberada
          não estão sendo enviados.
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">{notice}</div>
      )}

      {/* Filtros */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const n = f.key ? counts[f.key] : Object.values(counts).reduce((a, b) => a + b, 0);
            return (
              <button
                key={f.label}
                type="button"
                onClick={() => setStatus(f.key)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-all',
                  status === f.key
                    ? 'border-cyan-500/40 bg-cyan-500/20 text-cyan-300'
                    : 'border-navy-800 bg-navy-900 text-polar-400 hover:text-white',
                )}
              >
                {f.label} <span className="opacity-70">{n}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {event.tracks.length > 1 && (
            <select
              value={trackId}
              onChange={(e) => setTrackId(e.target.value)}
              className="h-9 rounded-lg border border-navy-700 bg-navy-900 px-3 text-sm text-white focus:border-cyan-500 focus:outline-none"
              aria-label="Filtrar por modalidade"
            >
              <option value="">Todas as modalidades</option>
              {event.tracks.map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          )}
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-polar-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar nome, e-mail, celular..."
              className="h-9 w-64 rounded-lg border border-navy-700 bg-navy-900 pl-8 pr-3 text-sm text-white placeholder-polar-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <a
            href={csvHref}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-cyan-500/50 px-3 text-sm font-medium text-cyan-400 hover:bg-cyan-500/10"
          >
            <Download size={14} /> Exportar CSV
          </a>
        </div>
      </div>

      {/* Lista */}
      {registrations.length === 0 ? (
        <div className="rounded-xl border border-navy-800 bg-navy-900 p-10 text-center text-polar-400">
          Nenhuma inscrição {status || debounced || trackId ? 'com esse filtro' : 'ainda'}.
        </div>
      ) : (
        <div className="divide-y divide-navy-800 overflow-hidden rounded-xl border border-navy-800 bg-navy-900/40">
          {registrations.map((reg, index) => {
            const info = STATUS_INFO[reg.status];
            const busy = busyId === reg.id;
            const hasDetails = event.formFields.length > 0 || reg.removedReason || reg.validationCode;
            const isOpen = expanded === reg.id;
            return (
              <div key={reg.id} className="p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span className="mt-0.5 w-6 shrink-0 text-right text-xs text-polar-600">{index + 1}</span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-white">{reg.name}</p>
                        <Badge variant={info.variant}>{info.label}</Badge>
                        {reg.isMember && <Badge variant="default">Membro</Badge>}
                        {event.tracks.length > 1 && <span className="text-xs text-cyan-400/80">{reg.track.title}</span>}
                      </div>
                      <p className="mt-0.5 break-all text-xs text-polar-400">
                        {reg.email}
                        {reg.phone && <> · {reg.phone}</>}
                      </p>
                      <p className="text-xs text-polar-600">Inscrito em {fmt(reg.createdAt)}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 md:justify-end">
                    {reg.hasFee && reg.status !== 'REMOVED' && (
                      <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-navy-700 px-2.5 py-1.5 text-xs text-polar-300">
                        <input
                          type="checkbox"
                          checked={reg.feePaid}
                          disabled={busy}
                          onChange={(e) =>
                            void act(reg, { action: 'fee', paid: e.target.checked })
                          }
                          className="h-3.5 w-3.5 accent-emerald-500"
                        />
                        Taxa paga
                      </label>
                    )}
                    {reg.status === 'PENDING' && (
                      <>
                        <ActionButton busy={busy} onClick={() => void act(reg, { action: 'confirm' })} icon={<Check size={14} />} label="Confirmar" tone="success" />
                        <ActionButton busy={busy} onClick={() => { setReasonMode('reject'); setRemoving(reg); setReason(''); }} icon={<X size={14} />} label="Recusar" tone="danger" />
                      </>
                    )}
                    {reg.status === 'WAITLIST' && (
                      <ActionButton busy={busy} onClick={() => void act(reg, { action: 'promote' })} icon={<ArrowUpCircle size={14} />} label="Liberar vaga" tone="success" />
                    )}
                    {['PENDING', 'CONFIRMED', 'WAITLIST'].includes(reg.status) && (
                      <ActionButton busy={busy} onClick={() => { setReasonMode('remove'); setRemoving(reg); setReason(''); }} icon={<UserMinus size={14} />} label="Retirar" tone="danger" />
                    )}
                    {['REMOVED', 'REJECTED', 'CANCELLED'].includes(reg.status) && (
                      <ActionButton busy={busy} onClick={() => void act(reg, { action: 'restore' }, `Inscrição de ${reg.name} reativada.`)} icon={<RotateCcw size={14} />} label="Reativar" />
                    )}
                    {hasDetails && (
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : reg.id)}
                        className="rounded-lg p-1.5 text-polar-400 hover:text-white"
                        aria-label={isOpen ? 'Esconder detalhes' : 'Ver detalhes'}
                      >
                        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    )}
                  </div>
                </div>

                {isOpen && (
                  <div className="ml-9 mt-3 space-y-1.5 rounded-lg border border-navy-800 bg-navy-950/50 p-3 text-xs">
                    {reg.validationCode && (
                      <p><span className="text-polar-500">Código:</span> <span className="font-mono text-cyan-300">{reg.validationCode}</span></p>
                    )}
                    {event.formFields.map((f) => {
                      const value = reg.answers?.[f.id];
                      if (f.type === 'IMAGES') {
                        const urls = Array.isArray(value) ? (value as string[]) : [];
                        return (
                          <div key={f.id}>
                            <span className="text-polar-500">{f.label}:</span>{' '}
                            {urls.length === 0 ? (
                              <span className="text-polar-200">-</span>
                            ) : (
                              <div className="mt-1 flex flex-wrap gap-2">
                                {urls.map((url, i) => (
                                  <a key={url} href={url} target="_blank" rel="noopener noreferrer" title={`Abrir foto ${i + 1}`} className="block overflow-hidden rounded-md border border-navy-700 hover:border-cyan-500">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={url} alt={`Foto ${i + 1}`} className="h-20 w-20 object-cover" loading="lazy" />
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      }
                      return (
                        <p key={f.id}>
                          <span className="text-polar-500">{f.label}:</span>{' '}
                          <span className="text-polar-200">{answerText(value)}</span>
                        </p>
                      );
                    })}
                    {reg.removedReason && (
                      <p className="text-red-300">
                        {reg.status === 'REJECTED' ? 'Recusado' : 'Retirado'} por {reg.removedBy} em {reg.removedAt ? fmt(reg.removedAt) : '-'}: {reg.removedReason}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Retirar / recusar com motivo */}
      <Modal
        isOpen={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title={reasonMode === 'remove' ? 'Retirar do evento' : 'Recusar inscrição'}
      >
        {removing && (
          <div className="space-y-4">
            <p className="text-sm text-polar-300">
              {reasonMode === 'remove' ? 'Retirar' : 'Recusar a inscrição de'}{' '}
              <strong className="text-white">{removing.name}</strong> ({removing.email})
              {reasonMode === 'remove' ? ' de ' : ' em '}
              <strong className="text-white">{event.title}</strong>?
            </p>
            <Textarea
              id="remove-reason"
              label="Motivo *"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                reasonMode === 'remove'
                  ? 'Ex.: inscrição duplicada; não compareceu ao check-in...'
                  : 'Ex.: não atende aos requisitos da modalidade...'
              }
              maxLength={500}
              helperText="A pessoa recebe este motivo por e-mail. Fica registrado na auditoria."
            />
            {!data.emailConfigured && (
              <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                O envio de e-mail não está configurado no site: a ação será feita, mas a pessoa não receberá o aviso.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setRemoving(null)}>Cancelar</Button>
              <Button type="button" variant="danger" isLoading={busyId === removing.id} onClick={() => void confirmRemove()}>
                {reasonMode === 'remove' ? 'Retirar e avisar' : 'Recusar e avisar'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function SummaryCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-4">
      <p className="text-xs text-polar-400">{label}</p>
      <p className="mt-1 text-2xl font-bold text-white">{value}</p>
      {hint && <p className="text-xs text-polar-600">{hint}</p>}
    </div>
  );
}

function ActionButton({
  onClick,
  icon,
  label,
  busy,
  tone,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  busy: boolean;
  tone?: 'success' | 'danger';
}) {
  return (
    <button
      type="button"
      disabled={busy}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50',
        tone === 'success' && 'border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10',
        tone === 'danger' && 'border-red-500/30 text-red-300 hover:bg-red-500/10',
        !tone && 'border-navy-700 text-polar-300 hover:bg-white/5',
      )}
    >
      {icon}
      {label}
    </button>
  );
}
