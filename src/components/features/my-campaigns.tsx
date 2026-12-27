'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, ChevronRight, Crown, ExternalLink, Plus, Swords, X } from 'lucide-react';
import { Badge, Button, Input, Textarea } from '@/components/ui';
import { GAMES } from '@/lib/games';
import type { CampaignStage } from '@/lib/campaigns';
import { callApi, errorMessage, inputClass } from '@/components/campaigns/api';

interface Data {
  memberId: string;
  led: { id: string; title: string; slug: string; type: string; game: string; status: string; stage: CampaignStage; rejectionReason: string | null; pendingPlayers: number }[];
  plays: {
    campaignId: string;
    title: string;
    slug: string;
    game: string;
    status: string;
    approved: boolean;
    faction: string | null;
    wins: number;
    draws: number;
    losses: number;
    points: number;
    opponents: { id: string; name: string; faction: string | null }[];
  }[];
  pendingMatches: {
    id: string;
    campaignId: string;
    campaignTitle: string;
    opponent: string;
    winnerId: string | null;
    player1Id: string;
    player1Score: number | null;
    player2Score: number | null;
    notes: string | null;
    round: number | null;
  }[];
}

const STAGE: Record<CampaignStage, { label: string; variant: 'success' | 'warning' | 'info' | 'default' | 'error' }> = {
  PENDING: { label: 'Aguardando aprovação', variant: 'warning' },
  REJECTED: { label: 'Recusada', variant: 'error' },
  DRAFT: { label: 'Aprovada · monte a campanha', variant: 'warning' },
  AWAITING_PUBLICATION: { label: 'Aguardando publicação', variant: 'info' },
  PUBLISHED: { label: 'Publicada', variant: 'success' },
};
const STATUS: Record<string, string> = { UPCOMING: 'Em breve', ACTIVE: 'Em andamento', FINISHED: 'Encerrada' };

const EMPTY_PROPOSAL = { title: '', type: 'CAMPAIGN', game: 'Warhammer 40K', description: '', startDate: '', duration: '', leaderPlays: true };

/** Área do membro: campanhas que mestra, que joga, partidas a confirmar e proposta nova. */
export function MyCampaigns() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [proposing, setProposing] = useState(false);
  const [proposal, setProposal] = useState(EMPTY_PROPOSAL);
  const [busy, setBusy] = useState(false);
  const [reportFor, setReportFor] = useState<string | null>(null);
  const [report, setReport] = useState({ opponent: '', result: 'P1', myScore: '', oppScore: '', notes: '' });

  const load = useCallback(async () => {
    try {
      setData(await callApi<Data>('/api/member/campaigns', 'GET'));
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (fn: () => Promise<{ message?: string }>) => {
    setBusy(true);
    setError('');
    setMsg('');
    try {
      const res = await fn();
      setMsg(res.message || 'Pronto.');
      await load();
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const propose = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await run(() => callApi('/api/campaigns', 'POST', { ...proposal, startDate: proposal.startDate || null }));
    if (ok) {
      setProposal(EMPTY_PROPOSAL);
      setProposing(false);
    }
  };

  const submitReport = async (e: React.FormEvent, campaignId: string) => {
    e.preventDefault();
    if (!data) return;
    const ok = await run(() =>
      callApi(`/api/campaigns/${campaignId}/matches`, 'POST', {
        player1Id: data.memberId,
        player2Id: report.opponent,
        result: report.result,
        player1Score: report.myScore,
        player2Score: report.oppScore,
        notes: report.notes,
      }),
    );
    if (ok) {
      setReportFor(null);
      setReport({ opponent: '', result: 'P1', myScore: '', oppScore: '', notes: '' });
    }
  };

  if (!data) return error ? <p className="text-sm text-red-400">{error}</p> : <p className="text-sm text-polar-400">Carregando...</p>;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Minhas Campanhas</h2>
          <p className="mt-1 text-sm text-polar-400">
            Proponha uma campanha ou liga: a administração aprova, você monta e envia para publicação.{' '}
            <Link href="/campanhas" className="text-cyan-400 hover:underline">Ver todas as campanhas</Link>
          </p>
        </div>
        <Button type="button" size="sm" leftIcon={<Plus size={14} />} onClick={() => setProposing((v) => !v)}>
          {proposing ? 'Fechar' : 'Propor campanha'}
        </Button>
      </div>

      {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-400">{error}</p>}
      {msg && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-400">{msg}</p>}

      {proposing && (
        <form onSubmit={propose} className="space-y-4 rounded-xl border border-cyan-500/30 bg-navy-900/50 p-6">
          <h3 className="font-semibold text-white">Nova proposta</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Input id="p-title" label="Nome *" value={proposal.title} onChange={(e) => setProposal({ ...proposal, title: e.target.value })} required placeholder="Ex.: Cruzada de Pariah Nexus" />
            </div>
            <label className="text-sm font-medium text-polar-200">
              Tipo
              <select value={proposal.type} onChange={(e) => setProposal({ ...proposal, type: e.target.value })} className={`mt-1.5 ${inputClass}`}>
                <option value="CAMPAIGN">Campanha (narrativa)</option>
                <option value="LEAGUE">Liga (competitiva)</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="text-sm font-medium text-polar-200">
              Jogo *
              <input list="proposal-games" value={proposal.game} onChange={(e) => setProposal({ ...proposal, game: e.target.value })} className={`mt-1.5 ${inputClass}`} required />
              <datalist id="proposal-games">{GAMES.map((g) => <option key={g} value={g} />)}</datalist>
            </label>
            <Input id="p-start" type="date" label="Abertura prevista" value={proposal.startDate} onChange={(e) => setProposal({ ...proposal, startDate: e.target.value })} />
            <Input id="p-duration" label="Duração prevista" value={proposal.duration} onChange={(e) => setProposal({ ...proposal, duration: e.target.value })} placeholder="Ex.: 8 semanas" />
          </div>
          <Textarea id="p-desc" label="Conte a ideia *" value={proposal.description} onChange={(e) => setProposal({ ...proposal, description: e.target.value })} required className="min-h-[110px]" placeholder="Formato, quantas rodadas, para quem é..." />
          <label className="flex items-center gap-2 text-sm text-polar-300">
            <input type="checkbox" checked={proposal.leaderPlays} onChange={(e) => setProposal({ ...proposal, leaderPlays: e.target.checked })} className="h-4 w-4 accent-cyan-500" />
            Também vou jogar (entro na lista de inscritos)
          </label>
          <Button type="submit" isLoading={busy}>Enviar proposta</Button>
        </form>
      )}

      {data.pendingMatches.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-amber-400">Partidas para você confirmar</h3>
          <ul className="space-y-2">
            {data.pendingMatches.map((m) => {
              const result = !m.winnerId ? 'Empate' : m.winnerId === m.player1Id ? `Vitória de ${m.opponent}` : 'Sua vitória';
              return (
                <li key={m.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="text-white">
                      {m.opponent} × você {m.player1Score !== null ? `(${m.player1Score} × ${m.player2Score ?? ''})` : ''} · <strong>{result}</strong>
                    </p>
                    <p className="text-xs text-polar-500">{m.campaignTitle}{m.round ? ` · Rodada ${m.round}` : ''}{m.notes ? ` · ${m.notes}` : ''}</p>
                  </div>
                  <Button type="button" size="sm" isLoading={busy} leftIcon={<Check size={14} />} onClick={() => void run(() => callApi(`/api/campaigns/${m.campaignId}/matches`, 'PATCH', { matchId: m.id, action: 'confirm' }))}>
                    Confirmar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    isLoading={busy}
                    leftIcon={<X size={14} />}
                    onClick={() => {
                      const reason = prompt('Por que o resultado está errado? (fica na auditoria)');
                      if (reason !== null) void run(() => callApi(`/api/campaigns/${m.campaignId}/matches`, 'PATCH', { matchId: m.id, action: 'reject', reason }));
                    }}
                  >
                    Contestar
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-polar-400">Campanhas que mestro</h3>
        {data.led.length === 0 ? (
          <p className="rounded-xl border border-navy-800 bg-navy-900/30 p-6 text-center text-sm text-polar-400">Nenhuma ainda.</p>
        ) : (
          <ul className="space-y-2">
            {data.led.map((c) => (
              <li key={c.id}>
                <Link href={`/membros/campanhas/${c.id}`} className="flex items-center gap-3 rounded-xl border border-navy-800 bg-navy-900/50 p-4 transition-colors hover:border-cyan-500/30">
                  <Crown size={16} className="shrink-0 text-amber-400" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-white">{c.title}</p>
                      <Badge variant={STAGE[c.stage].variant}>{STAGE[c.stage].label}</Badge>
                      {c.stage === 'PUBLISHED' && <Badge variant="default">{STATUS[c.status]}</Badge>}
                      {c.pendingPlayers > 0 && <Badge variant="warning">{c.pendingPlayers} inscrição(ões) para aprovar</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-polar-400">{c.game} · {c.type === 'LEAGUE' ? 'Liga' : 'Campanha'}</p>
                    {c.stage === 'REJECTED' && c.rejectionReason && <p className="mt-1 text-xs text-red-300">Motivo: {c.rejectionReason}</p>}
                  </div>
                  <ChevronRight size={18} className="shrink-0 text-polar-500" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-polar-400">Campanhas que jogo</h3>
        {data.plays.length === 0 ? (
          <p className="rounded-xl border border-navy-800 bg-navy-900/30 p-6 text-center text-sm text-polar-400">
            Você ainda não está em nenhuma. <Link href="/campanhas" className="text-cyan-400 hover:underline">Encontre uma campanha</Link>.
          </p>
        ) : (
          <ul className="space-y-3">
            {data.plays.map((p) => (
              <li key={p.campaignId} className="rounded-xl border border-navy-800 bg-navy-900/50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-white">{p.title}</p>
                  <Badge variant={p.approved ? 'success' : 'warning'}>{p.approved ? STATUS[p.status] : 'Aguardando aprovação'}</Badge>
                  <Link href={`/campanhas/${p.slug}`} className="ml-auto inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300">
                    Página <ExternalLink size={12} />
                  </Link>
                </div>
                <p className="mt-1 text-xs text-polar-400">
                  {p.game}{p.faction ? ` · ${p.faction}` : ''} · <span className="text-emerald-400">{p.wins}V</span> {p.draws}E <span className="text-red-400">{p.losses}D</span> · {p.points} pts
                </p>
                {p.approved && p.status === 'ACTIVE' && (
                  reportFor === p.campaignId ? (
                    <form onSubmit={(e) => void submitReport(e, p.campaignId)} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-6">
                      <select value={report.opponent} onChange={(e) => setReport({ ...report, opponent: e.target.value })} className={`sm:col-span-2 ${inputClass}`} required>
                        <option value="">Oponente...</option>
                        {p.opponents.map((o) => <option key={o.id} value={o.id}>{o.name}{o.faction ? ` (${o.faction})` : ''}</option>)}
                      </select>
                      <select value={report.result} onChange={(e) => setReport({ ...report, result: e.target.value })} className={inputClass}>
                        <option value="P1">Venci</option>
                        <option value="P2">Perdi</option>
                        <option value="DRAW">Empate</option>
                      </select>
                      <input type="number" min={0} value={report.myScore} onChange={(e) => setReport({ ...report, myScore: e.target.value })} placeholder="Meu placar" className={inputClass} />
                      <input type="number" min={0} value={report.oppScore} onChange={(e) => setReport({ ...report, oppScore: e.target.value })} placeholder="Oponente" className={inputClass} />
                      <Button type="submit" size="sm" isLoading={busy}>Registrar</Button>
                      <input value={report.notes} onChange={(e) => setReport({ ...report, notes: e.target.value })} placeholder="Observações (opcional)" className={`sm:col-span-6 ${inputClass}`} />
                    </form>
                  ) : (
                    <button type="button" onClick={() => setReportFor(p.campaignId)} className="mt-3 inline-flex items-center gap-1 text-sm text-cyan-400 hover:text-cyan-300">
                      <Swords size={14} /> Registrar partida
                    </button>
                  )
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
