import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, BarChart3 } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Container, SectionTitle } from '@/components/ui';
import { PUBLIC_CAMPAIGN_WHERE } from '@/lib/campaigns';
import { canonicalGame } from '@/lib/games';
import { formatWinrate } from '@/lib/campaign-standings';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Ranking e Winrate | Tropas Polares',
  description: 'Winrate dos jogadores da Tropas Polares por jogo, somando todas as campanhas e ligas.',
};

const DEFAULT_GAME = 'Warhammer 40K';
const selectClass = 'h-10 rounded-lg border border-navy-700 bg-navy-900 px-3 text-sm text-white focus:border-cyan-500 focus:outline-none';

interface Row {
  id: string;
  name: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  campaigns: Set<string>;
}

/** Winrate por jogo, somando as partidas confirmadas de todas as campanhas e ligas publicadas. */
export default async function RankingPage({ searchParams }: { searchParams: { jogo?: string; min?: string } }) {
  const matches = await prisma.campaignMatch
    .findMany({
      where: { confirmed: true, campaign: PUBLIC_CAMPAIGN_WHERE },
      select: {
        campaignId: true,
        player1Id: true,
        player2Id: true,
        winnerId: true,
        player1: { select: { name: true } },
        player2: { select: { name: true } },
        campaign: { select: { game: true } },
      },
    })
    .catch(() => []);

  const games = Array.from(new Set(matches.map((m) => canonicalGame(m.campaign.game)))).sort();
  const requested = searchParams.jogo?.trim();
  const game = requested && games.includes(requested) ? requested : games.includes(DEFAULT_GAME) ? DEFAULT_GAME : games[0] ?? DEFAULT_GAME;
  const min = Math.max(1, Math.min(50, parseInt(searchParams.min ?? '3', 10) || 3));

  const rows = new Map<string, Row>();
  const add = (id: string, name: string, campaignId: string, outcome: 'w' | 'd' | 'l') => {
    const r = rows.get(id) ?? { id, name, played: 0, wins: 0, draws: 0, losses: 0, campaigns: new Set<string>() };
    r.played++;
    if (outcome === 'w') r.wins++;
    else if (outcome === 'd') r.draws++;
    else r.losses++;
    r.campaigns.add(campaignId);
    rows.set(id, r);
  };
  for (const m of matches) {
    if (canonicalGame(m.campaign.game) !== game) continue;
    const o1 = !m.winnerId ? 'd' : m.winnerId === m.player1Id ? 'w' : 'l';
    const o2 = !m.winnerId ? 'd' : m.winnerId === m.player2Id ? 'w' : 'l';
    add(m.player1Id, m.player1.name, m.campaignId, o1);
    add(m.player2Id, m.player2.name, m.campaignId, o2);
  }

  const all = Array.from(rows.values()).map((r) => ({ ...r, winrate: r.played ? r.wins / r.played : 0 }));
  const ranked = all
    .filter((r) => r.played >= min)
    .sort((a, b) => b.winrate - a.winrate || b.played - a.played || a.name.localeCompare(b.name, 'pt-BR'));
  const others = all.filter((r) => r.played < min).sort((a, b) => b.played - a.played);

  return (
    <section className="py-16">
      <Container>
        <Link href="/campanhas" className="mb-6 inline-flex items-center gap-2 text-sm text-polar-400 hover:text-cyan-400">
          <ArrowLeft className="h-4 w-4" /> Campanhas & Ligas
        </Link>
        <SectionTitle title="Ranking / Winrate" subtitle="Partidas confirmadas de todas as campanhas e ligas do clube" />

        <form action="/campanhas/ranking" className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-navy-800 bg-navy-900/50 p-4">
          <label className="text-sm text-polar-300">
            Jogo
            <select name="jogo" defaultValue={game} className={`ml-2 ${selectClass}`}>
              {(games.length ? games : [DEFAULT_GAME]).map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </label>
          <label className="text-sm text-polar-300">
            Mínimo de partidas
            <select name="min" defaultValue={String(min)} className={`ml-2 ${selectClass}`}>
              {[1, 3, 5, 10].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <button type="submit" className="h-10 rounded-lg bg-cyan-500 px-4 text-sm font-semibold text-navy-950 hover:bg-cyan-400">Ver</button>
          <p className="w-full text-xs text-polar-500">Winrate = vitórias ÷ partidas jogadas (empates contam como partida).</p>
        </form>

        {ranked.length === 0 ? (
          <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-12 text-center">
            <BarChart3 className="mx-auto h-12 w-12 text-polar-600" />
            <p className="mt-4 text-polar-300">Ainda não há jogadores com {min}+ partidas confirmadas em {game}.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-navy-800">
            <table className="w-full text-left">
              <thead className="bg-navy-900/80 text-xs font-medium uppercase text-polar-400">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Jogador</th>
                  <th className="px-3 py-3 text-center">Win%</th>
                  <th className="px-3 py-3 text-center">J</th>
                  <th className="px-3 py-3 text-center">V</th>
                  <th className="px-3 py-3 text-center">E</th>
                  <th className="px-3 py-3 text-center">D</th>
                  <th className="px-3 py-3 text-center">Campanhas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-800">
                {ranked.map((r, i) => (
                  <tr key={r.id} className={i < 3 ? 'bg-navy-900/50' : 'bg-navy-900/30'}>
                    <td className="px-4 py-3 text-sm font-bold text-polar-300">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</td>
                    <td className="px-4 py-3 text-sm font-medium text-white">{r.name}</td>
                    <td className="px-3 py-3 text-center text-sm font-bold text-cyan-400">{formatWinrate(r.winrate)}</td>
                    <td className="px-3 py-3 text-center text-sm text-polar-300">{r.played}</td>
                    <td className="px-3 py-3 text-center text-sm text-emerald-400">{r.wins}</td>
                    <td className="px-3 py-3 text-center text-sm text-polar-400">{r.draws}</td>
                    <td className="px-3 py-3 text-center text-sm text-red-400">{r.losses}</td>
                    <td className="px-3 py-3 text-center text-sm text-polar-400">{r.campaigns.size}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {others.length > 0 && (
          <p className="mt-4 text-xs text-polar-500">
            Com menos de {min} partida(s): {others.map((r) => `${r.name} (${r.played})`).join(', ')}.
          </p>
        )}
      </Container>
    </section>
  );
}
