import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowLeft, Calendar, Clock, Crown, Megaphone, Settings, Sword, Trophy, Users } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Container } from '@/components/ui';
import { SimpleMarkdown } from '@/components/features/simple-markdown';
import { CampaignPlayerPanel } from '@/components/campaigns/campaign-player-panel';
import { CampaignMatchHistory } from '@/components/campaigns/campaign-match-history';
import { getGoogleIdentity } from '@/lib/identity';
import { computeStandings, formatWinrate, SCORING_MODES } from '@/lib/campaign-standings';
import { formatBrt } from '@/lib/event-registration';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: { slug: string };
}

async function getCampaign(slug: string) {
  return prisma.campaign
    .findUnique({
      where: { slug },
      include: {
        leader: { select: { id: true, name: true } },
        players: { where: { approved: true }, include: { member: { select: { id: true, name: true } } }, orderBy: { joinedAt: 'asc' } },
        matches: {
          where: { confirmed: true },
          include: { player1: { select: { name: true } }, player2: { select: { name: true } }, round: { select: { number: true } } },
          orderBy: [{ playedAt: 'desc' }, { createdAt: 'desc' }],
        },
        rounds: { orderBy: { number: 'asc' } },
        notices: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    })
    .catch(() => null);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const c = await prisma.campaign.findUnique({ where: { slug: params.slug }, select: { title: true, description: true, published: true } }).catch(() => null);
  if (!c?.published) return { title: 'Campanha não encontrada' };
  return { title: `${c.title} | Tropas Polares`, description: c.description.slice(0, 160) };
}

const STATUS = {
  ACTIVE: { label: 'Em andamento', color: 'text-emerald-400 bg-emerald-400/10' },
  UPCOMING: { label: 'Em breve', color: 'text-amber-400 bg-amber-400/10' },
  FINISHED: { label: 'Encerrada', color: 'text-polar-400 bg-polar-400/10' },
} as const;

const day = (d: Date | null) => (d ? d.toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : null);

export default async function CampaignDetailPage({ params }: PageProps) {
  const campaign = await getCampaign(params.slug);
  if (!campaign || !campaign.published || campaign.approvalStatus !== 'APPROVED') notFound();

  const identity = await getGoogleIdentity().catch(() => null);
  const memberId = identity?.member?.id ?? null;
  const myPlayer = memberId
    ? await prisma.campaignPlayer
        .findUnique({ where: { campaignId_memberId: { campaignId: campaign.id, memberId } }, select: { approved: true, faction: true } })
        .catch(() => null)
    : null;
  const isLeader = memberId === campaign.leaderId;
  const totalPlayers = campaign.maxPlayers ? await prisma.campaignPlayer.count({ where: { campaignId: campaign.id } }).catch(() => 0) : 0;

  const players = campaign.players.map((p) => ({ memberId: p.memberId, name: p.member.name, faction: p.faction }));
  const standings = computeStandings(players, campaign.matches, campaign);
  const mode = SCORING_MODES.find((s) => s.value === campaign.scoringMode) ?? SCORING_MODES[0]!;

  const openRound = [...campaign.rounds].reverse().find((r) => !r.closedAt) ?? null;
  const roundEnded = openRound?.endsAt ? openRound.endsAt.getTime() < Date.now() : false;
  const status = STATUS[campaign.status];

  const history = campaign.matches.map((m) => ({
    id: m.id,
    player1Id: m.player1Id,
    player2Id: m.player2Id,
    player1Name: m.player1.name,
    player2Name: m.player2.name,
    winnerId: m.winnerId,
    player1Score: m.player1Score,
    player2Score: m.player2Score,
    notes: m.notes,
    round: m.round?.number ?? null,
    playedAt: m.playedAt.toISOString(),
  }));

  const viewer = !identity
    ? ({ kind: 'anonymous' } as const)
    : !identity.member
      ? ({ kind: 'not-member' } as const)
      : ({ kind: 'member', memberId: identity.member.id, player: myPlayer, isLeader } as const);

  return (
    <section className="py-16">
      <Container>
        <Link href="/campanhas" className="mb-6 inline-flex items-center gap-2 text-sm text-polar-400 hover:text-cyan-400">
          <ArrowLeft className="h-4 w-4" /> Campanhas & Ligas
        </Link>

        {/* Hero */}
        <div
          className="relative overflow-hidden rounded-2xl border border-navy-800 bg-gradient-to-br from-purple-900/20 to-cyan-900/10 p-8 lg:p-10"
          style={campaign.coverImage ? { backgroundImage: `linear-gradient(rgba(2,6,23,.85), rgba(2,6,23,.92)), url(${JSON.stringify(campaign.coverImage)})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
        >
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${status.color}`}>{status.label}</span>
            <span className="text-xs text-polar-400">{campaign.type === 'CAMPAIGN' ? 'Campanha' : 'Liga'}</span>
            {isLeader && (
              <Link href={`/membros/campanhas/${campaign.id}`} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 px-3 py-1 text-xs text-cyan-400 hover:bg-cyan-500/10">
                <Settings size={12} /> Gerenciar (mestre)
              </Link>
            )}
          </div>
          <h1 className="font-display text-3xl font-bold text-white lg:text-4xl">{campaign.title}</h1>
          <p className="mt-2 text-lg text-cyan-400/80">{campaign.game}</p>
          <p className="mt-4 max-w-3xl whitespace-pre-line text-base leading-relaxed text-polar-300">{campaign.description}</p>
          <div className="mt-6 flex flex-wrap gap-4 text-sm text-polar-400">
            <span className="flex items-center gap-1"><Users className="h-4 w-4 text-cyan-400" /> {players.length}{campaign.maxPlayers ? `/${campaign.maxPlayers}` : ''} jogadores</span>
            <span className="flex items-center gap-1"><Sword className="h-4 w-4 text-cyan-400" /> {campaign.matches.length} partidas</span>
            <span className="flex items-center gap-1"><Crown className="h-4 w-4 text-cyan-400" /> Mestre: {campaign.leader.name}</span>
            {(campaign.startDate || campaign.endDate) && (
              <span className="flex items-center gap-1">
                <Calendar className="h-4 w-4 text-cyan-400" /> {day(campaign.startDate) ?? '?'} → {day(campaign.endDate) ?? '?'}
              </span>
            )}
          </div>
        </div>

        {/* Rodada atual */}
        {openRound && (
          <div className={`mt-6 rounded-xl border p-5 ${roundEnded ? 'border-amber-500/30 bg-amber-500/5' : 'border-cyan-500/30 bg-cyan-500/5'}`}>
            <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-cyan-400">
              <Clock size={14} /> Rodada {openRound.number}{openRound.title ? `: ${openRound.title}` : ''}
            </p>
            <p className="mt-1 text-sm text-polar-300">
              {roundEnded
                ? 'Rodada encerrada. Aguardando o mestre definir a próxima rodada.'
                : openRound.endsAt
                  ? `Termina em ${formatBrt(openRound.endsAt)}`
                  : 'Em andamento'}
            </p>
            {openRound.description && <SimpleMarkdown text={openRound.description} className="mt-3 text-sm text-polar-300" />}
          </div>
        )}

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-10 lg:col-span-2">
            {/* Classificação */}
            <div>
              <h2 className="mb-1 flex items-center gap-2 font-display text-xl font-bold text-white">
                <Trophy className="h-5 w-5 text-amber-400" /> Classificação
              </h2>
              <p className="mb-4 text-xs text-polar-500">
                Ordem por <strong className="text-polar-300">{mode.label.toLowerCase()}</strong>. {mode.help}
                {campaign.scoringMode === 'POINTS' && ` Vitória ${campaign.pointsWin}, empate ${campaign.pointsDraw}, derrota ${campaign.pointsLoss}.`}
              </p>
              {standings.length === 0 ? (
                <div className="rounded-xl border border-navy-800 bg-navy-900/30 p-8 text-center text-polar-400">Nenhum jogador aprovado ainda</div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-navy-800">
                  <table className="w-full text-left">
                    <thead className="bg-navy-900/80 text-xs font-medium uppercase text-polar-400">
                      <tr>
                        <th className="px-4 py-3">#</th>
                        <th className="px-4 py-3">Jogador</th>
                        <th className="px-4 py-3">Facção</th>
                        <th className="px-3 py-3 text-center">J</th>
                        <th className="px-3 py-3 text-center">V</th>
                        <th className="px-3 py-3 text-center">E</th>
                        <th className="px-3 py-3 text-center">D</th>
                        <th className="px-3 py-3 text-center">Win%</th>
                        <th className="px-3 py-3 text-center">Pts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-800">
                      {standings.map((row, i) => (
                        <tr key={row.memberId} className={`${row.memberId === memberId ? 'bg-cyan-500/5' : i < 3 ? 'bg-navy-900/50' : 'bg-navy-900/30'}`}>
                          <td className="px-4 py-3 text-sm font-bold text-polar-300">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</td>
                          <td className="px-4 py-3 text-sm font-medium text-white">{row.name}</td>
                          <td className="px-4 py-3 text-sm text-polar-400">{row.faction || '—'}</td>
                          <td className="px-3 py-3 text-center text-sm text-polar-300">{row.played}</td>
                          <td className="px-3 py-3 text-center text-sm text-emerald-400">{row.wins}</td>
                          <td className="px-3 py-3 text-center text-sm text-polar-400">{row.draws}</td>
                          <td className="px-3 py-3 text-center text-sm text-red-400">{row.losses}</td>
                          <td className={`px-3 py-3 text-center text-sm ${campaign.scoringMode === 'WINRATE' ? 'font-bold text-cyan-400' : 'text-polar-300'}`}>{row.played ? formatWinrate(row.winrate) : '—'}</td>
                          <td className={`px-3 py-3 text-center text-sm ${campaign.scoringMode === 'POINTS' ? 'font-bold text-cyan-400' : 'text-polar-300'}`}>{row.points}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Avisos */}
            {campaign.notices.length > 0 && (
              <div>
                <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-white"><Megaphone className="h-5 w-5 text-cyan-400" /> Avisos do mestre</h2>
                <ul className="space-y-3">
                  {campaign.notices.map((n) => (
                    <li key={n.id} className="rounded-xl border border-navy-800 bg-navy-900/40 p-4">
                      <p className="font-medium text-white">{n.title}</p>
                      <p className="text-xs text-polar-500">{n.createdAt.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })}</p>
                      <p className="mt-2 whitespace-pre-line text-sm text-polar-300">{n.body}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Histórico */}
            <div>
              <h2 className="mb-4 font-display text-lg font-bold text-white">Histórico de partidas</h2>
              <CampaignMatchHistory
                matches={history}
                players={players.map((p) => ({ id: p.memberId, name: p.name }))}
                rounds={campaign.rounds.map((r) => r.number)}
                viewerId={memberId}
              />
            </div>

            {campaign.lore && (
              <div>
                <h2 className="mb-4 font-display text-lg font-bold text-white">História</h2>
                <div className="rounded-xl border border-navy-800 bg-navy-900/40 p-5">
                  <SimpleMarkdown text={campaign.lore} className="text-sm leading-relaxed text-polar-300" />
                </div>
              </div>
            )}
            {campaign.rules && (
              <div>
                <h2 className="mb-4 font-display text-lg font-bold text-white">Regras</h2>
                <div className="rounded-xl border border-navy-800 bg-navy-900/40 p-5">
                  <SimpleMarkdown text={campaign.rules} className="text-sm leading-relaxed text-polar-300" />
                </div>
              </div>
            )}
          </div>

          {/* Lateral */}
          <div className="space-y-6">
            <CampaignPlayerPanel
              campaignId={campaign.id}
              status={campaign.status}
              registrationOpen={campaign.registrationOpen}
              full={Boolean(campaign.maxPlayers && totalPlayers >= campaign.maxPlayers)}
              viewer={viewer}
              opponents={players.filter((p) => p.memberId !== memberId).map((p) => ({ id: p.memberId, name: p.name }))}
            />

            <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-5">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-cyan-400">Inscritos ({players.length})</h3>
              {players.length === 0 ? (
                <p className="text-sm text-polar-500">Ninguém ainda.</p>
              ) : (
                <ul className="space-y-1.5 text-sm">
                  {players.map((p) => (
                    <li key={p.memberId} className="flex justify-between gap-2">
                      <span className="text-white">{p.name}{p.memberId === campaign.leaderId && <Crown className="ml-1 inline h-3 w-3 text-amber-400" />}</span>
                      <span className="truncate text-polar-500">{p.faction || ''}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {campaign.rounds.length > 0 && (
              <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-5">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-cyan-400">Rodadas</h3>
                <ol className="space-y-2 text-sm">
                  {campaign.rounds.map((r) => (
                    <li key={r.id} className="flex justify-between gap-2">
                      <span className={r.closedAt ? 'text-polar-400' : 'font-medium text-white'}>
                        {r.number}. {r.title || `Rodada ${r.number}`}
                      </span>
                      <span className="shrink-0 text-xs text-polar-500">
                        {r.endsAt ? r.endsAt.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : ''}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-5">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-cyan-400">Informações</h3>
              <dl className="space-y-2 text-sm">
                {[
                  ['Jogo', campaign.game],
                  ['Tipo', campaign.type === 'CAMPAIGN' ? 'Campanha' : 'Liga'],
                  ['Mestre', campaign.leader.name],
                  ['Abertura', day(campaign.startDate)],
                  ['Término', day(campaign.endDate)],
                  ['Duração', campaign.duration],
                  ['Pontuação', mode.label],
                ]
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3">
                      <dt className="text-polar-500">{k}</dt>
                      <dd className="text-right text-white">{v}</dd>
                    </div>
                  ))}
              </dl>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
