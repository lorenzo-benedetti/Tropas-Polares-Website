'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Pencil, UserMinus, UserPlus, X } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { callApi, errorMessage, inputClass } from './api';

interface Player {
  id: string;
  memberId: string;
  faction: string | null;
  approved: boolean;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  joinedAt: string;
  member: { id: string; name: string; email: string; active: boolean };
}

/**
 * Mestre/admin: inscritos (pendentes e aprovados).
 * Recusar e retirar pedem motivo, que vai por e-mail ao jogador.
 * `members` (só admin): permite incluir um membro direto.
 */
export function CampaignPlayersManager({ campaignId, members }: { campaignId: string; members?: { id: string; name: string }[] }) {
  const [players, setPlayers] = useState<Player[] | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [addId, setAddId] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await callApi<{ players: Player[] }>(`/api/campaigns/${campaignId}/players`, 'GET');
      setPlayers(data.players);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [campaignId]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (memberId: string, action: string, extra: Record<string, unknown> = {}) => {
    setError('');
    setMsg('');
    try {
      const data = await callApi(`/api/campaigns/${campaignId}/players`, 'PATCH', { memberId, action, ...extra });
      setMsg(data.message || 'Pronto.');
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const askReason = (p: Player, action: 'reject' | 'remove') => {
    const reason = prompt(
      `${action === 'reject' ? 'Recusar a inscrição' : 'Retirar'} de ${p.member.name}.\nMotivo (vai por e-mail ao jogador):`,
    );
    if (reason && reason.trim().length >= 3) void act(p.memberId, action, { reason });
    else if (reason !== null) alert('Informe um motivo com pelo menos 3 letras.');
  };

  const editFaction = (p: Player) => {
    const faction = prompt(`Facção/exército de ${p.member.name}:`, p.faction ?? '');
    if (faction !== null) void act(p.memberId, 'faction', { faction });
  };

  if (!players) return error ? <p className="text-sm text-red-400">{error}</p> : <p className="text-sm text-polar-400">Carregando...</p>;

  const pending = players.filter((p) => !p.approved);
  const approved = players.filter((p) => p.approved);
  const available = (members ?? []).filter((m) => !players.some((p) => p.memberId === m.id));

  return (
    <div className="space-y-6">
      {error && <p className="text-sm text-red-400">{error}</p>}
      {msg && <p className="text-sm text-emerald-400">{msg}</p>}

      <section>
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-amber-400">Aguardando aprovação ({pending.length})</h3>
        {pending.length === 0 ? (
          <p className="text-sm text-polar-500">Nenhuma inscrição pendente.</p>
        ) : (
          <ul className="space-y-2">
            {pending.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-white">{p.member.name}</p>
                  <p className="text-xs text-polar-500">{p.member.email}{p.faction ? ` · ${p.faction}` : ''}</p>
                </div>
                <Button type="button" size="sm" leftIcon={<Check size={14} />} onClick={() => void act(p.memberId, 'approve')}>Aprovar</Button>
                <Button type="button" size="sm" variant="ghost" leftIcon={<X size={14} />} onClick={() => askReason(p, 'reject')}>Recusar</Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-polar-400">Inscritos aprovados ({approved.length}) · lista pública</h3>
        {approved.length === 0 ? (
          <p className="text-sm text-polar-500">Ninguém aprovado ainda.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-navy-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-navy-900/80 text-xs uppercase text-polar-400">
                <tr>
                  <th className="px-3 py-2">Jogador</th>
                  <th className="px-3 py-2">Facção</th>
                  <th className="px-3 py-2 text-center">V/E/D</th>
                  <th className="px-3 py-2 text-center">Pts</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-800">
                {approved.map((p) => (
                  <tr key={p.id} className="bg-navy-900/30">
                    <td className="px-3 py-2">
                      <p className="text-white">{p.member.name}</p>
                      <p className="text-xs text-polar-500">{p.member.email}</p>
                      {!p.member.active && <Badge variant="error">membro inativo</Badge>}
                    </td>
                    <td className="px-3 py-2 text-polar-300">{p.faction || '—'}</td>
                    <td className="px-3 py-2 text-center text-polar-300">{p.wins}/{p.draws}/{p.losses}</td>
                    <td className="px-3 py-2 text-center text-cyan-400">{p.points}</td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => editFaction(p)} className="text-polar-400 hover:text-cyan-400" title="Alterar facção"><Pencil size={14} /></button>
                        <button type="button" onClick={() => askReason(p, 'remove')} className="text-polar-400 hover:text-red-400" title="Retirar da campanha"><UserMinus size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {members && (
        <section className="flex flex-wrap items-end gap-2 rounded-lg border border-navy-800 p-4">
          <label className="min-w-[220px] flex-1 text-sm text-polar-200">
            Incluir membro (admin)
            <select value={addId} onChange={(e) => setAddId(e.target.value)} className={`mt-1 ${inputClass}`}>
              <option value="">Escolha...</option>
              {available.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
          <Button type="button" size="sm" leftIcon={<UserPlus size={14} />} disabled={!addId} onClick={() => { void act(addId, 'add'); setAddId(''); }}>
            Incluir
          </Button>
        </section>
      )}
    </div>
  );
}
