import { prisma } from '@/lib/db';
import { Container, SectionTitle, Badge } from '@/components/ui';
import { Trophy, Users, Sword, Calendar } from 'lucide-react';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Campanhas & Ligas | Tropas Polares',
  description: 'Campanhas e ligas de wargames ativas na Tropas Polares. Participe!',
};

async function getCampaigns() {
  try {
    return await prisma.campaign.findMany({
      where: { published: true },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      include: {
        leader: { select: { name: true } },
        _count: { select: { players: true, matches: true } },
      },
    });
  } catch {
    return [];
  }
}

const statusConfig: Record<string, { label: string; variant: 'success' | 'warning' | 'info' }> = {
  ACTIVE: { label: 'Em andamento', variant: 'success' },
  UPCOMING: { label: 'Em breve', variant: 'warning' },
  FINISHED: { label: 'Finalizada', variant: 'info' },
};

export default async function CampanhasPage() {
  const campaigns = await getCampaigns();

  const active = campaigns.filter((c) => c.status === 'ACTIVE');
  const upcoming = campaigns.filter((c) => c.status === 'UPCOMING');
  const finished = campaigns.filter((c) => c.status === 'FINISHED');

  return (
    <section className="py-16">
      <Container>
        <SectionTitle
          title="Campanhas & Ligas"
          subtitle="Participe de competições e narrativas que duram semanas"
        />

        {campaigns.length === 0 ? (
          <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-12 text-center">
            <Trophy className="mx-auto h-12 w-12 text-polar-600" />
            <p className="mt-4 text-lg text-polar-300">Nenhuma campanha ativa no momento</p>
            <p className="mt-2 text-sm text-polar-500">Em breve teremos novas competições!</p>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Active campaigns */}
            {active.length > 0 && (
              <div>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-emerald-400">
                  <Sword className="h-5 w-5" /> Em Andamento
                </h2>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {active.map((c) => <CampaignCard key={c.id} campaign={c} />)}
                </div>
              </div>
            )}

            {/* Upcoming */}
            {upcoming.length > 0 && (
              <div>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-amber-400">
                  <Calendar className="h-5 w-5" /> Em Breve
                </h2>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {upcoming.map((c) => <CampaignCard key={c.id} campaign={c} />)}
                </div>
              </div>
            )}

            {/* Finished */}
            {finished.length > 0 && (
              <div>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-polar-400">
                  <Trophy className="h-5 w-5" /> Finalizadas
                </h2>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 opacity-80">
                  {finished.map((c) => <CampaignCard key={c.id} campaign={c} />)}
                </div>
              </div>
            )}
          </div>
        )}
      </Container>
    </section>
  );
}

function CampaignCard({ campaign }: { campaign: any }) {
  const status = statusConfig[campaign.status] || { label: 'Desconhecido', variant: 'info' as const };

  return (
    <Link href={`/campanhas/${campaign.slug}`} className="group block">
      <div className="rounded-xl border border-navy-800 bg-navy-900/50 overflow-hidden transition-all hover:border-cyan-500/30 hover:shadow-polar hover:-translate-y-1">
        {/* Cover */}
        <div className="h-36 bg-gradient-to-br from-purple-900/30 to-cyan-900/20 relative">
          {campaign.coverImage ? (
            <div className="h-full w-full bg-cover bg-center" style={{ backgroundImage: `url(${campaign.coverImage})` }} />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Trophy className="h-12 w-12 text-white/10" />
            </div>
          )}
          <div className="absolute top-3 left-3">
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <div className="absolute top-3 right-3">
            <span className="rounded-full bg-navy-950/70 px-2 py-0.5 text-xs text-polar-300 backdrop-blur-sm">
              {campaign.type === 'CAMPAIGN' ? 'Campanha' : 'Liga'}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-5">
          <h3 className="font-display text-lg font-bold text-white group-hover:text-cyan-400 transition-colors">
            {campaign.title}
          </h3>
          <p className="mt-1 text-sm text-cyan-400/80">{campaign.game}</p>
          <p className="mt-2 text-sm text-polar-400 line-clamp-2">{campaign.description.slice(0, 120)}</p>

          <div className="mt-4 flex items-center justify-between text-xs text-polar-500">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {campaign._count.players} jogadores</span>
              <span>{campaign._count.matches} partidas</span>
            </div>
            <span>Líder: {campaign.leader.name.split(' ')[0]}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
