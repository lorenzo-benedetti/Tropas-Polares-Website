'use client';

import { useMemo, useState } from 'react';
import { inputClass } from './api';

export interface HistoryMatch {
  id: string;
  player1Id: string;
  player2Id: string;
  player1Name: string;
  player2Name: string;
  winnerId: string | null;
  player1Score: number | null;
  player2Score: number | null;
  notes: string | null;
  round: number | null;
  playedAt: string;
}

/** Histórico público de partidas confirmadas, com filtro por jogador e rodada. */
export function CampaignMatchHistory({
  matches,
  players,
  rounds,
  viewerId,
}: {
  matches: HistoryMatch[];
  players: { id: string; name: string }[];
  rounds: number[];
  viewerId?: string | null;
}) {
  const [player, setPlayer] = useState('');
  const [round, setRound] = useState('');

  const visible = useMemo(
    () =>
      matches.filter(
        (m) => (!player || m.player1Id === player || m.player2Id === player) && (!round || String(m.round ?? '') === round),
      ),
    [matches, player, round],
  );

  const record = useMemo(() => {
    if (!player) return null;
    let w = 0;
    let d = 0;
    let l = 0;
    for (const m of visible) {
      if (!m.winnerId) d++;
      else if (m.winnerId === player) w++;
      else l++;
    }
    return { w, d, l };
  }, [visible, player]);

  const isPlayer = viewerId ? players.some((p) => p.id === viewerId) : false;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select value={player} onChange={(e) => setPlayer(e.target.value)} className={`max-w-[220px] ${inputClass}`} aria-label="Jogador">
          <option value="">Todos os jogadores</option>
          {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {rounds.length > 0 && (
          <select value={round} onChange={(e) => setRound(e.target.value)} className={`max-w-[160px] ${inputClass}`} aria-label="Rodada">
            <option value="">Todas as rodadas</option>
            {rounds.map((r) => <option key={r} value={String(r)}>Rodada {r}</option>)}
          </select>
        )}
        {isPlayer && viewerId !== player && (
          <button type="button" onClick={() => setPlayer(viewerId!)} className="text-sm text-cyan-400 hover:underline">Minhas partidas</button>
        )}
        {record && (
          <span className="ml-auto text-sm text-polar-300">
            <span className="text-emerald-400">{record.w}V</span> · {record.d}E · <span className="text-red-400">{record.l}D</span>
          </span>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-navy-800 bg-navy-900/30 p-6 text-center text-sm text-polar-400">Nenhuma partida confirmada.</p>
      ) : (
        <ul className="space-y-2">
          {visible.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-800 bg-navy-900/30 px-4 py-3">
              <div className="text-sm">
                <span className={m.winnerId === m.player1Id ? 'font-semibold text-emerald-400' : m.winnerId ? 'text-polar-300' : 'text-polar-200'}>{m.player1Name}</span>
                <span className="mx-2 text-xs text-polar-500">{m.player1Score ?? ''} × {m.player2Score ?? ''}</span>
                <span className={m.winnerId === m.player2Id ? 'font-semibold text-emerald-400' : m.winnerId ? 'text-polar-300' : 'text-polar-200'}>{m.player2Name}</span>
                {!m.winnerId && <span className="ml-2 text-xs text-polar-400">empate</span>}
                {m.notes && <p className="mt-0.5 text-xs text-polar-500">{m.notes}</p>}
              </div>
              <span className="text-xs text-polar-500">
                {m.round ? `Rodada ${m.round} · ` : ''}
                {new Date(m.playedAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
