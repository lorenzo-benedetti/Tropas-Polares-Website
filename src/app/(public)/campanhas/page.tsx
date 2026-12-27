import Link from 'next/link';
import type { Metadata } from 'next';
import type { Prisma } from '@prisma/client';
import { BarChart3, Calendar, Search, Sword, Trophy, Users } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Badge, Container, SectionTitle } from '@/components/ui';
import { PUBLIC_CAMPAIGN_WHERE } from '@/lib/campaigns';
import { canonicalGame } from '@/lib/games';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Campanhas & Ligas | Tropas Polares',
  description: 'Campanhas narrativas e ligas de wargames da Tropas Polares. Classificação, rodadas e winrate dos jogadores.',
};

interface SearchParams {
  q?: string;
  jogo?: string;
  tipo?: string;
  situacao?: string;
}

const STATUS: Record<string, { label: string; variant: 'success' | 'warning' | 'info' }> = {
  ACTIVE: { label: 'Em andamento', variant: 'success' },
  UPCOMING: { label: 'Inscrições / em breve', variant: 'warning' },
  FINISHED: { label: 'Encerrada', variant: 'info' },
};

const selectClass = 'h-10 rounded-lg border border-navy-700 bg-navy-900 px-3 text-sm text-white focus:border-cyan-500 focus:outline-none';

export default async function CampanhasPage({ searchParams }: { searchParams: SearchParams }) {
  const q = searchParams.q?.trim().slice(0, 80) || '';
  const tipo = searchParams.tipo === 'CAMPAIGN' || searchParams.tipo === 'LEAGUE' ? searchParams.tipo : '';
  const situacao = ['ACTIVE', 'UPCOMING', 'FINISHED'].includes(searchParams.situacao ?? '') ? (searchParams.situacao as 'ACTIVE' | 'UPCOMING' | 'FINISHED') : '';
  const jogo = searchParams.jogo?.trim() || '';

  const where: Prisma.CampaignWhereInput = {
    ...PUBLIC_CAMPAIGN_WHERE,
    ...(tipo ? { type: tipo } : {}),
    ...(situacao ? { status: situacao } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
            { leader: { name: { contains: q, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [all, gamesRaw] = await Promise.all([
    prisma.campaign
      .findMany({
        where,
        orderBy: [{ status: 'asc' }, { startDate: 'desc' }, { createdAt: 'desc' }],
        include: {
          leader: { select: { name: true } },
          rounds: { where: { closedAt: null }, orderBy: { number: 'desc' }, take: 1, select: { number: true } },
          _count: { select: { players: { where: { approved: true } }, matches: { where: { confirmed: true } } } },
        },
      })
      .catch(() => []),
    prisma.campaign.findMany({ where: PUBLIC_CAMPAIGN_WHERE, select: { game: true }, distinct: ['game'] }).catch(() => []),
  ]);

  const games = Array.from(new Set(gamesRaw.map((g) => canonicalGame(g.game)))).sort();
  const campaigns = jogo ? all.filter((c) => canonicalGame(c.game) === jogo) : all;
  const filtered = Boolean(q || tipo || situacao || jogo);

  const groups = [
    { key: 'ACTIVE', title: 'Em andamento', icon: Sword, color: 'text-emerald-400' },
    { key: 'UPCOMING', title: 'Inscrições abertas / em breve', icon: Calendar, color: 'text-amber-400' },
    { key: 'FINISHED', title: 'Encerradas', icon: Trophy, color: 'text-polar-400' },
  ] as const;

  return (
    <section className="py-16">
      <Container>
        <SectionTitle title="Campanhas & Ligas" subtitle="Narrativas e competições que duram semanas. Inscrição exclusiva para membros." />

        <div className="mb-8 flex flex-col gap-3 rounded-xl border border-navy-800 bg-navy-900/50 p-4 lg:flex-row lg:items-center">
          <form className="flex flex-1 flex-wrap items-center gap-2" action="/campanhas">
            <div className="relative min-w-[200px] flex-1">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-polar-500" />
              <input
                name="q"
                defaultValue={q}
                placeholder="Buscar por nome ou mestre..."
                className="h-10 w-full rounded-lg border border-navy-700 bg-navy-900 pl-8 pr-3 text-sm text-white placeholder-polar-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <select name="jogo" defaultValue={jogo} className={selectClass} aria-label="Jogo">
              <option value="">Todos os jogos</option>
              {games.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            <select name="tipo" defaultValue={tipo} className={selectClass} aria-label="Tipo">
              <option value="">Campanhas e ligas</option>
              <option value="CAMPAIGN">Campanhas</option>
              <option value="LEAGUE">Ligas</option>
            </select>
            <select name="situacao" defaultValue={situacao} className={selectClass} aria-label="Situação">
              <option value="">Qualquer situação</option>
              <option value="ACTIVE">Em andamento</option>
              <option value="UPCOMING">Em breve</option>
              <option value="FINISHED">Encerradas</option>
            </select>
            <button type="submit" className="h-10 rounded-lg bg-cyan-500 px-4 text-sm font-semibold text-navy-950 hover:bg-cyan-400">Filtrar</button>
            {filtered && <Link href="/campanhas" className="text-sm text-polar-400 hover:text-cyan-400">Limpar</Link>}
          </form>
          <Link href="/campanhas/ranking" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-cyan-500/50 px-4 text-sm font-medium text-cyan-400 hover:bg-cyan-500/10">
            <BarChart3 size={16} /> Ranking / Winrate
          </Link>
        </div>

        {campaigns.length === 0 ? (
          <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-12 text-center">
            <Trophy className="mx-auto h-12 w-12 text-polar-600" />
            <p className="mt-4 text-lg text-polar-300">{filtered ? 'Nenhuma campanha encontrada com esses filtros' : 'Nenhuma campanha no momento'}</p>
            <p className="mt-2 text-sm text-polar-500">
              Membros podem propor campanhas e ligas na <Link href="/membros" className="text-cyan-400 hover:underline">Área do Membro</Link>.
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {groups.map((g) => {
              const list = campaigns.filter((c) => c.status === g.key);
              if (list.length === 0) return null;
              return (
                <div key={g.key}>
                  <h2 className={`mb-4 flex items-center gap-2 text-lg font-semibold ${g.color}`}>
                    <g.icon className="h-5 w-5" /> {g.title}
                  </h2>
                  <div className={`grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 ${g.key === 'FINISHED' ? 'opacity-80' : ''}`}>
                    {list.map((c) => <CampaignCard key={c.id} campaign={c} />)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
}

interface CardData {
  slug: string;
  title: string;
  type: string;
  game: string;
  status: string;
  description: string;
  coverImage: string | null;
  registrationOpen: boolean;
  leader: { name: string };
  rounds: { number: number }[];
  _count: { players: number; matches: number };
}

function CampaignCard({ campaign }: { campaign: CardData }) {
  const status = STATUS[campaign.status] ?? { label: campaign.status, variant: 'info' as const };
  const round = campaign.rounds[0]?.number;
  return (
    <Link href={`/campanhas/${campaign.slug}`} className="group block">
      <div className="overflow-hidden rounded-xl border border-navy-800 bg-navy-900/50 transition-all hover:-translate-y-1 hover:border-cyan-500/30 hover:shadow-polar">
        <div className="relative h-36 bg-gradient-to-br from-purple-900/30 to-cyan-900/20">
          {campaign.coverImage ? (
            <div className="h-full w-full bg-cover bg-center" style={{ backgroundImage: `url(${JSON.stringify(campaign.coverImage)})` }} />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Trophy className="h-12 w-12 text-white/10" />
            </div>
          )}
          <div className="absolute left-3 top-3 flex gap-2">
            <Badge variant={status.variant}>{status.label}</Badge>
            {campaign.status !== 'FINISHED' && campaign.registrationOpen && <Badge variant="info">Inscrições abertas</Badge>}
          </div>
          <span className="absolute right-3 top-3 rounded-full bg-navy-950/70 px-2 py-0.5 text-xs text-polar-300 backdrop-blur-sm">
            {campaign.type === 'CAMPAIGN' ? 'Campanha' : 'Liga'}
          </span>
        </div>
        <div className="p-5">
          <h3 className="font-display text-lg font-bold text-white transition-colors group-hover:text-cyan-400">{campaign.title}</h3>
          <p className="mt-1 text-sm text-cyan-400/80">{campaign.game}{round ? ` · Rodada ${round}` : ''}</p>
          <p className="mt-2 line-clamp-2 text-sm text-polar-400">{campaign.description}</p>
          <div className="mt-4 flex items-center justify-between text-xs text-polar-500">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {campaign._count.players}</span>
              <span>{campaign._count.matches} partidas</span>
            </div>
            <span>Mestre: {campaign.leader.name.split(' ')[0]}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
