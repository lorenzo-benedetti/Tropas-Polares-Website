import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/db';
import { Container, Badge } from '@/components/ui';
import { Trophy, Users, Sword, Calendar, ArrowLeft, Crown } from 'lucide-react';
import Link from 'next/link';
import type { Metadata } from 'next';

interface PageProps {
  params: { slug: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const campaign = await getCampaign(params.slug);
  if (!campaign) return { title: 'Campanha não encontrada' };
  return { title: `${campaign.title} | Tropas Polares`, description: campaign.description.slice(0, 160) };
}

async function getCampaign(slug: string) {
  try {
    return await prisma.campaign.findUnique({
      where: { slug },
      include: {
        leader: { select: { id: true, name: true } },
        players: {
          include: { member: { select: { id: true, name: true } } },
          orderBy: { points: 'desc' },
        },
        matches: {
          include: {
            player1: { select: { id: true, name: true } },
            player2: { select: { id: true, name: true } },
          },
          orderBy: { playedAt: 'desc' },
          take: 20,
        },
      },
    });
  } catch {
    return null;
  }
}

const statusConfig: Record<string, { label: string; color: string }> = {
  ACTIVE: { label: 'Em andamento', color: 'text-emerald-400 bg-emerald-400/10' },
  UPCOMING: { label: 'Em breve', color: 'text-amber-400 bg-amber-400/10' },
  FINISHED: { label: 'Finalizada', color: 'text-polar-400 bg-polar-400/10' },
};

export default async function CampaignDetailPage({ params }: PageProps) {
  const campaign = await getCampaign(params.slug);
  if (!campaign || !campaign.published) notFound();

  // Check if current member is logged in and registered
  let currentMemberId: string | null = null;
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('member_session')?.value;
    if (token) {
      const JWT_SECRET = new TextEncoder().encode(process.env.NEXTAUTH_SECRET || 'fallback-secret');
      const { payload } = await jwtVerify(token, JWT_SECRET);
      if (payload.type === 'member') currentMemberId = payload.id as string;
    }
  } catch {}

  const isRegistered = currentMemberId
    ? campaign.players.some((p) => p.member.id === currentMemberId)
    : false;

  const status = statusConfig[campaign.status] || { label: 'Desconhecido', color: 'text-polar-400 bg-polar-400/10' };

  return (
    <section className="py-16">
      <Container>
        <Link href="/campanhas" className="mb-6 inline-flex items-center gap-2 text-sm text-polar-400 hover:text-cyan-400">
          <ArrowLeft className="h-4 w-4" /> Voltar para Campanhas
        </Link>

        {/* Hero */}
        <div className="rounded-2xl border border-navy-800 bg-gradient-to-br from-purple-900/20 to-cyan-900/10 p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${status.color}`}>{status.label}</span>
            <span className="text-xs text-polar-500">{campaign.type === 'CAMPAIGN' ? 'Campanha' : 'Liga'}</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white lg:text-4xl">{campaign.title}</h1>
          <p className="mt-2 text-lg text-cyan-400/80">{campaign.game}</p>
          <p className="mt-4 text-base text-polar-300 leading-relaxed">{campaign.description}</p>

          <div className="mt-6 flex flex-wrap gap-4 text-sm text-polar-400">
            <span className="flex items-center gap-1"><Users className="h-4 w-4 text-cyan-400" /> {campaign.players.length} jogadores</span>
            <span className="flex items-center gap-1"><Sword className="h-4 w-4 text-cyan-400" /> {campaign.matches.length} partidas</span>
            <span className="flex items-center gap-1"><Crown className="h-4 w-4 text-cyan-400" /> Líder: {campaign.leader.name}</span>
            {campaign.duration && <span className="flex items-center gap-1"><Calendar className="h-4 w-4 text-cyan-400" /> {campaign.duration}</span>}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Leaderboard */}
          <div className="lg:col-span-2">
            <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold text-white">
              <Trophy className="h-5 w-5 text-amber-400" /> Classificação
            </h2>

            {campaign.players.length === 0 ? (
              <div className="rounded-xl border border-navy-800 bg-navy-900/30 p-8 text-center text-polar-400">
                Nenhum jogador registrado ainda
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-navy-800">
                <table className="w-full text-left">
                  <thead className="bg-navy-900/80">
                    <tr>
                      <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">#</th>
                      <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Jogador</th>
                      <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Facção</th>
                      <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400 text-center">V</th>
                      <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400 text-center">E</th>
                      <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400 text-center">D</th>
                      <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400 text-center">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-800">
                    {campaign.players.map((player, i) => (
                      <tr key={player.id} className={`bg-navy-900/30 ${i < 3 ? 'bg-navy-900/50' : ''}`}>
                        <td className="px-4 py-3 text-sm font-bold text-polar-300">
                          {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-white">{player.member.name}</td>
                        <td className="px-4 py-3 text-sm text-polar-400">{player.faction || '—'}</td>
                        <td className="px-4 py-3 text-sm text-center text-emerald-400">{player.wins}</td>
                        <td className="px-4 py-3 text-sm text-center text-polar-400">{player.draws}</td>
                        <td className="px-4 py-3 text-sm text-center text-red-400">{player.losses}</td>
                        <td className="px-4 py-3 text-sm text-center font-bold text-cyan-400">{player.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Match history */}
            {campaign.matches.length > 0 && (
              <div className="mt-8">
                <h2 className="mb-4 font-display text-lg font-bold text-white">Últimas Partidas</h2>
                <div className="space-y-2">
                  {campaign.matches.map((match) => (
                    <div key={match.id} className={`flex items-center justify-between rounded-lg border px-4 py-3 ${match.confirmed ? 'border-navy-800 bg-navy-900/30' : 'border-amber-500/20 bg-amber-500/5'}`}>
                      <div className="flex items-center gap-3">
                        <span className={`text-sm font-medium ${match.winnerId === match.player1.id ? 'text-emerald-400' : match.winnerId ? 'text-red-400' : 'text-polar-300'}`}>
                          {match.player1.name}
                        </span>
                        <span className="text-xs text-polar-500">
                          {match.player1Score ?? ''} × {match.player2Score ?? ''}
                        </span>
                        <span className={`text-sm font-medium ${match.winnerId === match.player2.id ? 'text-emerald-400' : match.winnerId ? 'text-red-400' : 'text-polar-300'}`}>
                          {match.player2.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {!match.confirmed && (
                          <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-xs text-amber-400">Pendente</span>
                        )}
                        <span className="text-xs text-polar-500">
                          {new Date(match.playedAt).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Rules */}
            {campaign.rules && (
              <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-5">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-cyan-400">Regras</h3>
                <p className="text-sm text-polar-300 leading-relaxed whitespace-pre-line">{campaign.rules}</p>
              </div>
            )}

            {/* Lore */}
            {campaign.lore && (
              <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-5">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-cyan-400">História</h3>
                <p className="text-sm text-polar-300 leading-relaxed whitespace-pre-line">{campaign.lore}</p>
              </div>
            )}

            {/* Info */}
            <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-5">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-cyan-400">Informações</h3>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-polar-500">Jogo</dt>
                  <dd className="text-white">{campaign.game}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-polar-500">Tipo</dt>
                  <dd className="text-white">{campaign.type === 'CAMPAIGN' ? 'Campanha' : 'Liga'}</dd>
                </div>
                {campaign.duration && (
                  <div className="flex justify-between">
                    <dt className="text-polar-500">Duração</dt>
                    <dd className="text-white">{campaign.duration}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-polar-500">Líder</dt>
                  <dd className="text-white">{campaign.leader.name}</dd>
                </div>
              </dl>
            </div>

            {/* CTA for registration */}
            {campaign.status !== 'FINISHED' && (
              <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-5 text-center">
                {isRegistered ? (
                  <>
                    <p className="text-sm text-emerald-400 font-medium">✓ Você está participando!</p>
                    <p className="mt-1 text-xs text-polar-500">Registre partidas pela sua área de membro</p>
                    <Link href="/membros" className="mt-3 inline-block rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-cyan-400">
                      Minha Área
                    </Link>
                  </>
                ) : currentMemberId ? (
                  <>
                    <p className="text-sm text-polar-300">Registre-se nesta campanha</p>
                    <p className="mt-1 text-xs text-polar-500">Vá para sua área de membro para se registrar</p>
                    <Link href="/membros" className="mt-3 inline-block rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-cyan-400">
                      Registrar-se
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-polar-300">Quer participar?</p>
                    <p className="mt-1 text-xs text-polar-500">Faça login na área de membros para se registrar</p>
                    <Link href="/membros/login" className="mt-3 inline-block rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-cyan-400">
                      Fazer Login
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
