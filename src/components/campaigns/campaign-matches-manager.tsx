'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { callApi, errorMessage, inputClass } from './api';

interface Match {
  id: string;
  player1Id: string;
  player2Id: string;
  winnerId: string | null;
  player1Score: number | null;
  player2Score: number | null;
  notes: string | null;
  confirmed: boolean;
  playedAt: string;
  roundId: string | null;
  player1: { id: string; name: string };
  player2: { id: string; name: string };
  round: { id: string; number: number } | null;
}

interface Player {
  memberId: string;
  approved: boolean;
  member: { name: string };
}

type Result = 'P1' | 'P2' | 'DRAW';

interface Draft {
  player1Id: string;
  player2Id: string;
  result: Result;
  player1Score: string;
  player2Score: string;
  notes: string;
  roundId: string;
  playedAt: string;
  confirmed: boolean;
}

const today = () => new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
const resultOf = (m: Match): Result => (!m.winnerId ? 'DRAW' : m.winnerId === m.player1Id ? 'P1' : 'P2');

/** Mestre/admin: histórico completo, confirmar, corrigir, apagar e registrar partidas. */
export function CampaignMatchesManager({ campaignId, rounds }: { campaignId: string; rounds: { id: string; number: number }[] }) {
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [filter, setFilter] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [m, p] = await Promise.all([
        callApi<{ matches: Match[] }>(`/api/campaigns/${campaignId}/matches?all=1`, 'GET'),
        callApi<{ players: Player[] }>(`/api/campaigns/${campaignId}/players`, 'GET'),
      ]);
      setMatches(m.matches);
      setPlayers(p.players.filter((x) => x.approved));
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [campaignId]);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (fn: () => Promise<{ message?: string }>) => {
    setBusy(true);
    setError('');
    setMsg('');
    try {
      const data = await fn();
      setMsg(data.message || 'Pronto.');
      await load();
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const newDraft = () => {
    setEditId(null);
    setDraft({ player1Id: '', player2Id: '', result: 'P1', player1Score: '', player2Score: '', notes: '', roundId: '', playedAt: today(), confirmed: true });
  };

  const startEdit = (m: Match) => {
    setEditId(m.id);
    setDraft({
      player1Id: m.player1Id,
      player2Id: m.player2Id,
      result: resultOf(m),
      player1Score: m.player1Score?.toString() ?? '',
      player2Score: m.player2Score?.toString() ?? '',
      notes: m.notes ?? '',
      roundId: m.roundId ?? '',
      playedAt: m.playedAt.slice(0, 10),
      confirmed: m.confirmed,
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const common = {
      result: draft.result,
      player1Score: draft.player1Score,
      player2Score: draft.player2Score,
      notes: draft.notes,
      roundId: draft.roundId || null,
    };
    const ok = editId
      ? await run(() => callApi(`/api/campaigns/${campaignId}/matches`, 'PATCH', { matchId: editId, action: 'edit', confirmed: draft.confirmed, ...common }))
      : await run(() =>
          callApi(`/api/campaigns/${campaignId}/matches`, 'POST', {
            player1Id: draft.player1Id,
            player2Id: draft.player2Id,
            playedAt: `${draft.playedAt}T12:00:00-03:00`,
            ...common,
            roundId: draft.roundId || undefined,
          }),
        );
    if (ok) {
      setDraft(null);
      setEditId(null);
    }
  };

  const remove = (m: Match) => {
    if (!confirm(`Apagar a partida ${m.player1.name} × ${m.player2.name}? A classificação é recalculada.`)) return;
    void run(() => callApi(`/api/campaigns/${campaignId}/matches?matchId=${encodeURIComponent(m.id)}`, 'DELETE'));
  };

  const visible = useMemo(
    () => (matches ?? []).filter((m) => !filter || m.player1Id === filter || m.player2Id === filter),
    [matches, filter],
  );

  if (!matches) return error ? <p className="text-sm text-red-400">{error}</p> : <p className="text-sm text-polar-400">Carregando...</p>;

  const name = (id: string) => players.find((p) => p.memberId === id)?.member.name ?? '';
  const p1Name = draft ? name(draft.player1Id) || 'Jogador 1' : '';
  const p2Name = draft ? name(draft.player2Id) || 'Jogador 2' : '';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm text-polar-200">
          Filtrar por jogador
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className={`mt-1 ${inputClass}`}>
            <option value="">Todos</option>
            {players.map((p) => <option key={p.memberId} value={p.memberId}>{p.member.name}</option>)}
          </select>
        </label>
        <Button type="button" size="sm" className="ml-auto" leftIcon={<Plus size={14} />} onClick={newDraft}>
          Registrar partida
        </Button>
      </div>

      {draft && (
        <form onSubmit={save} className="space-y-3 rounded-xl border border-cyan-500/30 bg-navy-900/60 p-5">
          <h3 className="font-semibold text-white">{editId ? 'Corrigir partida' : 'Nova partida (já confirmada)'}</h3>
          {!editId && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(['player1Id', 'player2Id'] as const).map((key, i) => (
                <label key={key} className="text-sm text-polar-200">
                  Jogador {i + 1}
                  <select value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} className={`mt-1 ${inputClass}`} required>
                    <option value="">Escolha...</option>
                    {players.map((p) => <option key={p.memberId} value={p.memberId}>{p.member.name}</option>)}
                  </select>
                </label>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-4 text-sm text-polar-200">
            {([['P1', `Vitória de ${p1Name}`], ['P2', `Vitória de ${p2Name}`], ['DRAW', 'Empate']] as const).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2">
                <input type="radio" name="result" checked={draft.result === value} onChange={() => setDraft({ ...draft, result: value })} className="accent-cyan-500" />
                {label}
              </label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <input type="number" min={0} value={draft.player1Score} onChange={(e) => setDraft({ ...draft, player1Score: e.target.value })} placeholder={`Placar ${p1Name}`} className={inputClass} />
            <input type="number" min={0} value={draft.player2Score} onChange={(e) => setDraft({ ...draft, player2Score: e.target.value })} placeholder={`Placar ${p2Name}`} className={inputClass} />
            <select value={draft.roundId} onChange={(e) => setDraft({ ...draft, roundId: e.target.value })} className={inputClass}>
              <option value="">{editId ? 'Sem rodada' : 'Rodada atual'}</option>
              {rounds.map((r) => <option key={r.id} value={r.id}>Rodada {r.number}</option>)}
            </select>
            {!editId && <input type="date" value={draft.playedAt} onChange={(e) => setDraft({ ...draft, playedAt: e.target.value })} className={inputClass} />}
          </div>
          <input value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Observações (missão, lista...)" className={inputClass} />
          {editId && (
            <label className="flex items-center gap-2 text-sm text-polar-300">
              <input type="checkbox" checked={draft.confirmed} onChange={(e) => setDraft({ ...draft, confirmed: e.target.checked })} className="h-4 w-4 accent-cyan-500" />
              Confirmada (conta na classificação)
            </label>
          )}
          <div className="flex gap-2">
            <Button type="submit" size="sm" isLoading={busy}>Salvar</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => { setDraft(null); setEditId(null); }}>Cancelar</Button>
          </div>
        </form>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}
      {msg && <p className="text-sm text-emerald-400">{msg}</p>}

      {visible.length === 0 ? (
        <p className="rounded-xl border border-navy-800 bg-navy-900/30 p-6 text-center text-sm text-polar-400">Nenhuma partida.</p>
      ) : (
        <ul className="space-y-2">
          {visible.map((m) => (
            <li key={m.id} className={`flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 text-sm ${m.confirmed ? 'border-navy-800 bg-navy-900/30' : 'border-amber-500/30 bg-amber-500/5'}`}>
              <div className="min-w-0 flex-1">
                <p className="text-white">
                  <span className={m.winnerId === m.player1Id ? 'font-semibold text-emerald-400' : ''}>{m.player1.name}</span>
                  <span className="mx-2 text-polar-500">{m.player1Score ?? ''} × {m.player2Score ?? ''}</span>
                  <span className={m.winnerId === m.player2Id ? 'font-semibold text-emerald-400' : ''}>{m.player2.name}</span>
                  {!m.winnerId && <span className="ml-2 text-xs text-polar-400">(empate)</span>}
                </p>
                <p className="text-xs text-polar-500">
                  {new Date(m.playedAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
                  {m.round ? ` · Rodada ${m.round.number}` : ''}
                  {m.notes ? ` · ${m.notes}` : ''}
                </p>
              </div>
              {!m.confirmed && <Badge variant="warning">Aguardando confirmação</Badge>}
              <div className="flex items-center gap-2">
                {!m.confirmed && (
                  <>
                    <button type="button" title="Confirmar" onClick={() => void run(() => callApi(`/api/campaigns/${campaignId}/matches`, 'PATCH', { matchId: m.id, action: 'confirm' }))} className="text-emerald-400 hover:text-emerald-300"><Check size={16} /></button>
                    <button type="button" title="Recusar" onClick={() => void run(() => callApi(`/api/campaigns/${campaignId}/matches`, 'PATCH', { matchId: m.id, action: 'reject' }))} className="text-red-400 hover:text-red-300"><X size={16} /></button>
                  </>
                )}
                <button type="button" title="Corrigir" onClick={() => startEdit(m)} className="text-polar-400 hover:text-cyan-400"><Pencil size={14} /></button>
                <button type="button" title="Apagar" onClick={() => remove(m)} className="text-polar-400 hover:text-red-400"><Trash2 size={14} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
