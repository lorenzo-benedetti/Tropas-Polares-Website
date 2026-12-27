'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Flag, Pencil, Play, SkipForward } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { fromLocalInput, toLocalInput } from '@/lib/datetime-brt';
import { callApi, errorMessage, inputClass } from './api';

export interface RoundView {
  id: string;
  number: number;
  title: string | null;
  description: string | null;
  startsAt: string;
  endsAt: string | null;
  closedAt: string | null;
}

interface Props {
  campaignId: string;
  status: 'UPCOMING' | 'ACTIVE' | 'FINISHED';
  published: boolean;
  isAdmin: boolean;
  rounds: RoundView[];
}

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }) : '—';

/** Mestre/admin: abrir rodadas, adiar término, encerrar a campanha. */
export function CampaignRoundsManager({ campaignId, status, published, isAdmin, rounds }: Props) {
  const router = useRouter();
  const open = [...rounds].reverse().find((r) => !r.closedAt) ?? null;
  const nextNumber = (rounds[rounds.length - 1]?.number ?? 0) + 1;
  const ended = open?.endsAt ? new Date(open.endsAt).getTime() < Date.now() : false;

  const [endsAt, setEndsAt] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [notify, setNotify] = useState(true);
  const [editing, setEditing] = useState<RoundView | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const run = async (fn: () => Promise<{ message?: string }>) => {
    setBusy(true);
    setError('');
    setMsg('');
    try {
      const data = await fn();
      setMsg(data.message || 'Pronto.');
      router.refresh();
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const openNext = async (e: React.FormEvent) => {
    e.preventDefault();
    const iso = fromLocalInput(endsAt);
    if (!iso) return setError('Escolha a data e hora de término.');
    const confirmText = open
      ? `Encerrar a rodada ${open.number} e abrir a rodada ${nextNumber}?`
      : `Abrir a rodada ${nextNumber}? A campanha fica "Em andamento".`;
    if (!confirm(confirmText)) return;
    const ok = await run(() => callApi(`/api/campaigns/${campaignId}/rounds`, 'POST', { action: 'next', endsAt: iso, title, description, notify }));
    if (ok) {
      setEndsAt('');
      setTitle('');
      setDescription('');
    }
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const iso = editing.endsAt;
    if (!iso) return setError('Escolha a data de término.');
    const ok = await run(() =>
      callApi(`/api/campaigns/${campaignId}/rounds`, 'PATCH', {
        roundId: editing.id,
        endsAt: iso,
        title: editing.title ?? '',
        description: editing.description ?? '',
      }),
    );
    if (ok) setEditing(null);
  };

  const finish = () => {
    if (!confirm('Encerrar a campanha? A rodada atual fecha, as inscrições fecham e a classificação fica final.')) return;
    void run(() => callApi(`/api/campaigns/${campaignId}/rounds`, 'POST', { action: 'finish', notify }));
  };

  const locked = !published && !isAdmin;
  const finished = status === 'FINISHED';

  return (
    <div className="space-y-6">
      {locked && (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
          As rodadas começam depois que a administração publicar a campanha.
        </p>
      )}

      {open && (
        <div className={`rounded-xl border p-5 ${ended ? 'border-amber-500/40 bg-amber-500/5' : 'border-cyan-500/30 bg-cyan-500/5'}`}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-white">Rodada {open.number}{open.title ? `: ${open.title}` : ''}</h3>
            <Badge variant={ended ? 'warning' : 'success'}>{ended ? 'Terminou: defina a próxima' : 'Em andamento'}</Badge>
          </div>
          <p className="mt-1 text-sm text-polar-400">Início {fmt(open.startsAt)} · Término {fmt(open.endsAt)}</p>
          {ended && (
            <p className="mt-2 text-sm text-amber-300">
              A campanha está aguardando você. Abra a próxima rodada com a nova data ou encerre a campanha.
            </p>
          )}
        </div>
      )}

      {!finished && !locked && (
        <form onSubmit={openNext} className="space-y-3 rounded-xl border border-navy-800 bg-navy-900/50 p-5">
          <h3 className="flex items-center gap-2 font-semibold text-white">
            {open ? <SkipForward size={16} /> : <Play size={16} />}
            {open ? `Avançar para a rodada ${nextNumber}` : `Abrir a rodada ${nextNumber}`}
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-sm text-polar-200">
              Término da rodada * (horário de Brasília)
              <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={`mt-1 ${inputClass}`} required />
            </label>
            <label className="text-sm text-polar-200">
              Nome da rodada (opcional)
              <input value={title} onChange={(e) => setTitle(e.target.value)} className={`mt-1 ${inputClass}`} placeholder="Ex.: A Queda de Cadia" />
            </label>
          </div>
          <label className="block text-sm text-polar-200">
            Definição da rodada (missão, regras especiais, pontos de lista...)
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} className={`mt-1 min-h-[100px] ${inputClass}`} />
          </label>
          <label className="flex items-center gap-2 text-sm text-polar-300">
            <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-4 w-4 accent-cyan-500" />
            Avisar os jogadores por e-mail
          </label>
          <Button type="submit" size="sm" isLoading={busy}>
            {open ? `Encerrar rodada ${open.number} e abrir a ${nextNumber}` : `Abrir rodada ${nextNumber}`}
          </Button>
        </form>
      )}

      {editing && (
        <form onSubmit={saveEdit} className="space-y-3 rounded-xl border border-cyan-500/30 bg-navy-900/60 p-5">
          <h3 className="font-semibold text-white">Ajustar rodada {editing.number}</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-sm text-polar-200">
              Término (Brasília)
              <input
                type="datetime-local"
                value={toLocalInput(editing.endsAt)}
                onChange={(e) => setEditing({ ...editing, endsAt: fromLocalInput(e.target.value) })}
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <label className="text-sm text-polar-200">
              Nome
              <input value={editing.title ?? ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className={`mt-1 ${inputClass}`} />
            </label>
          </div>
          <textarea value={editing.description ?? ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className={`min-h-[100px] ${inputClass}`} />
          <div className="flex gap-2">
            <Button type="submit" size="sm" isLoading={busy}>Salvar</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancelar</Button>
          </div>
        </form>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}
      {msg && <p className="text-sm text-emerald-400">{msg}</p>}

      <section>
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-polar-400">Histórico de rodadas</h3>
        {rounds.length === 0 ? (
          <p className="rounded-xl border border-navy-800 bg-navy-900/30 p-6 text-center text-sm text-polar-400">Nenhuma rodada ainda.</p>
        ) : (
          <ol className="divide-y divide-navy-800 overflow-hidden rounded-xl border border-navy-800">
            {[...rounds].reverse().map((r) => (
              <li key={r.id} className="flex flex-wrap items-start gap-3 bg-navy-900/30 p-4 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-white">
                    Rodada {r.number}{r.title ? `: ${r.title}` : ''}{' '}
                    {!r.closedAt && <Badge variant="success">atual</Badge>}
                  </p>
                  <p className="text-xs text-polar-500">
                    {fmt(r.startsAt)} → {fmt(r.endsAt)}{r.closedAt ? ` · encerrada ${fmt(r.closedAt)}` : ''}
                  </p>
                  {r.description && <p className="mt-1 whitespace-pre-line text-polar-300">{r.description}</p>}
                </div>
                <button type="button" onClick={() => setEditing(r)} className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300">
                  <Pencil size={12} /> Ajustar
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      {!finished && !locked && (
        <div className="flex flex-wrap gap-2 border-t border-navy-800 pt-4">
          {status !== 'ACTIVE' && rounds.length === 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              isLoading={busy}
              onClick={() => void run(() => callApi(`/api/campaigns/${campaignId}/rounds`, 'POST', { action: 'activate' }))}
            >
              Iniciar sem rodadas (liga corrida)
            </Button>
          )}
          <Button type="button" size="sm" variant="danger" isLoading={busy} leftIcon={<Flag size={14} />} onClick={finish}>
            Encerrar campanha
          </Button>
        </div>
      )}
    </div>
  );
}
