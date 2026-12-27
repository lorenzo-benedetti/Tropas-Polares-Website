import Link from 'next/link';
import { ArrowRight, Users, Calendar, Palette, Sword, MapPin, Clock } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Container, SectionTitle, Button } from '@/components/ui';
import { EventCard } from '@/components/features/event-card';
import { groupSeries } from '@/lib/event-series';
import { startOfTodayBrt } from '@/lib/utils';
import { PostCard } from '@/components/features/post-card';
import { SnowParticles } from '@/components/features/snow-particles';
import { Counter } from '@/components/features/counter';
import { HighlightCta, type HighlightCtaProps } from '@/components/features/highlight-cta';
import { formatBrt, registrationWindow } from '@/lib/event-registration';
import { formatDate } from '@/lib/utils';
import { HighlightAlbums, type HighlightAlbum } from '@/components/features/highlight-albums';
import { HERO_BACKDROP_URL } from '@/lib/constants';
import { WargameShowcase } from '@/components/features/wargame-showcase';

async function getHomeData() {
  try {
    const [events, posts, campaigns] = await Promise.all([
      prisma.event.findMany({
        where: { published: true, date: { gte: startOfTodayBrt() } },
        orderBy: { date: 'asc' },
        // Busca mais e agrupa: evento recorrente aparece uma vez (próxima data)
        take: 40,
        include: { _count: { select: { registrations: { where: { status: { in: ['PENDING', 'CONFIRMED'] } } } } } },
      }),
      prisma.post.findMany({
        where: { published: true, featured: true },
        orderBy: { createdAt: 'desc' },
        take: 3,
        include: { author: { select: { name: true } } },
      }),
      prisma.campaign.findMany({
        where: { published: true, approvalStatus: 'APPROVED', status: { in: ['ACTIVE', 'UPCOMING'] } },
        orderBy: { createdAt: 'desc' },
        take: 3,
        include: { leader: { select: { name: true } }, _count: { select: { players: { where: { approved: true } } } } },
      }),
    ]);
    return { events: groupSeries(events).slice(0, 3), posts, campaigns };
  } catch {
    return { events: [], posts: [], campaigns: [] };
  }
}

/**
 * Banner do evento marcado como "destaque na Home" no painel.
 * Some sozinho se o evento passou, foi cancelado ou as inscrições encerraram.
 */
async function getHighlight(): Promise<HighlightCtaProps | null> {
  try {
    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);
    const event = await prisma.event.findFirst({
      where: { highlightOnHome: true, published: true, cancelledAt: null, date: { gte: startOfToday } },
      orderBy: { date: 'asc' },
    });
    if (!event) return null;

    const state = registrationWindow(event);
    if (state === 'closed') return null;

    const base = `${formatDate(event.date)} · ${event.location}`;
    if (state === 'open') {
      return { href: `/eventos/${event.slug}`, title: `${event.title} — Inscrições Abertas`, subtitle: base, label: 'Inscrever-se agora' };
    }
    if (state === 'upcoming' && event.registrationOpensAt) {
      return {
        href: `/eventos/${event.slug}`,
        title: event.title,
        subtitle: `Inscrições a partir de ${formatBrt(event.registrationOpensAt)} · ${formatDate(event.date)}`,
        label: 'Saiba mais',
      };
    }
    // Evento sem inscrições pelo site: banner informativo
    return { href: `/eventos/${event.slug}`, title: event.title, subtitle: base, label: 'Saiba mais' };
  } catch {
    return null;
  }
}

/**
 * "Momentos Recentes": os 3 últimos eventos já realizados (série recorrente conta uma vez).
 * Foto: uma imagem da Galeria ligada ao evento; senão a capa do evento; senão placeholder.
 */
async function getRecentMoments(): Promise<HighlightAlbum[]> {
  try {
    const past = await prisma.event.findMany({
      where: { published: true, cancelledAt: null, date: { lt: startOfTodayBrt() } },
      orderBy: { date: 'desc' },
      take: 40,
      select: { id: true, title: true, slug: true, date: true, recurrence: true, recurrenceDay: true, coverImage: true, description: true },
    });
    const groups = groupSeries(past).slice(0, 3);
    if (groups.length === 0) return [];

    const ids = groups.flatMap((g) => g.items.map((e) => e.id));
    const photos = await prisma.galleryImage.findMany({
      where: { eventId: { in: ids } },
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
      select: { eventId: true, url: true },
    });

    return groups.map((g) => {
      const e = g.first;
      const photo = g.items.map((i) => photos.find((p) => p.eventId === i.id)?.url).find(Boolean);
      return {
        key: g.key,
        title: e.title,
        subtitle: g.label ? `${g.label} · última em ${formatDate(e.date)}` : formatDate(e.date),
        description: e.description.length > 160 ? `${e.description.slice(0, 157)}...` : e.description,
        image: photo ?? e.coverImage ?? null,
        href: `/eventos/${e.slug}`,
      };
    });
  } catch {
    return [];
  }
}

export default async function Home() {
  const [{ events, posts, campaigns }, highlight, moments] = await Promise.all([getHomeData(), getHighlight(), getRecentMoments()]);

  return (
    <>
      {/* Hero Section */}
      <section className="relative flex min-h-[92vh] items-center justify-center overflow-hidden">
        {/* Background layers */}
        <div className="absolute inset-0 bg-gradient-polar" />
        {/* Backdrop: imagem opcional (HERO_BACKDROP_URL em constants.ts); sem imagem, usa placeholder */}
        {HERO_BACKDROP_URL ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${JSON.stringify(HERO_BACKDROP_URL)})` }}
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_20%_20%,rgba(6,182,212,0.18),transparent_45%),radial-gradient(circle_at_80%_70%,rgba(37,99,235,0.18),transparent_50%)]"
          />
        )}
        {/* Overlay navy: garante leitura do texto e contraste das partículas */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-navy-950/80 via-navy-950/60 to-navy-950"
        />
        <div className="absolute inset-0 bg-gradient-glow" />
        <SnowParticles />

        {/* Content */}
        <Container className="relative z-10 py-16 text-center">
          <div className="animate-fade-in">
            <h1 className="font-display text-5xl font-bold tracking-tight text-white sm:text-6xl md:text-7xl lg:text-8xl">
              <span className="text-gradient">TROPAS</span>
              <br />
              <span className="text-gradient">POLARES</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-polar-300 sm:text-xl">
              Associação Curitibana de Tabletop Games & Miniaturismo
            </p>
            <p className="mx-auto mt-2 max-w-xl text-sm text-polar-500">
              Pintura de miniaturas • Wargames • Jogos de tabuleiro • Comunidade
            </p>
          </div>

          {highlight && <HighlightCta {...highlight} />}

          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row animate-slide-up">
            <Link href="/contato">
              <Button size="lg" rightIcon={<ArrowRight size={18} />}>
                Junte-se a nós
              </Button>
            </Link>
            <Link href="/eventos">
              <Button variant="outline" size="lg">
                Ver Próximos Eventos
              </Button>
            </Link>
          </div>

          {/* Quick info */}
          <div className="mt-14 flex flex-wrap items-center justify-center gap-6 text-sm text-polar-400">
            <div className="flex items-center gap-2">
              <MapPin size={14} className="text-cyan-500" />
              <span>R. Mal. Deodoro, 2413 - Curitiba</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock size={14} className="text-cyan-500" />
              <span>Confira nossos eventos</span>
            </div>
            <div className="flex items-center gap-2">
              <Users size={14} className="text-cyan-500" />
              <span>Comunidade ativa</span>
            </div>
          </div>
        </Container>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-float">
          <div className="h-8 w-5 rounded-full border-2 border-polar-500/50 p-1">
            <div className="h-2 w-1.5 mx-auto rounded-full bg-cyan-400 animate-bounce" />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 border-b border-navy-800">
        <Container>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={<Palette className="h-7 w-7 text-cyan-400" />}
              title="Pintura"
              description="Técnicas, materiais e workshops para todos os níveis"
              href="/pintura"
            />
            <FeatureCard
              icon={<Sword className="h-7 w-7 text-cyan-400" />}
              title="Wargames"
              description="Torneios e partidas casuais de Warhammer, Bolt Action e mais"
              href="/wargames"
            />
            <FeatureCard
              icon={<Calendar className="h-7 w-7 text-cyan-400" />}
              title="Eventos"
              description="Encontros semanais e eventos especiais durante o ano"
              href="/eventos"
            />
            <FeatureCard
              icon={<Users className="h-7 w-7 text-cyan-400" />}
              title="Comunidade"
              description="Pessoas incríveis que compartilham a mesma paixão"
              href="/quem-somos"
            />
          </div>
        </Container>
      </section>

      {/* Upcoming Events */}
      {events.length > 0 && (
        <section className="py-20">
          <Container>
            <div className="flex items-end justify-between mb-10">
              <SectionTitle
                title="Próximos Eventos"
                subtitle="Não perca nossos encontros"
                align="left"
                className="mb-0"
              />
              <Link href="/eventos" className="hidden sm:block">
                <Button variant="ghost" rightIcon={<ArrowRight size={16} />}>
                  Ver todos
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((g) => (
                <EventCard key={g.key} event={g.first} recurrenceLabel={g.label} moreDates={g.items.length - 1} />
              ))}
            </div>
            <div className="mt-6 text-center sm:hidden">
              <Link href="/eventos">
                <Button variant="outline" rightIcon={<ArrowRight size={16} />}>
                  Ver todos os eventos
                </Button>
              </Link>
            </div>
          </Container>
        </section>
      )}

      {/* Stats */}
      <section className="border-y border-navy-800 bg-navy-900/30 py-16">
        <Container>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <StatItem value={70} suffix="+" label="Membros" />
            <StatItem value={500} suffix="+" label="Eventos Realizados" />
            <StatItem value={15} suffix="+" label="Anos de História" />
            <StatItem value={50} suffix="+" label="Encontros por Ano" />
          </div>
        </Container>
      </section>

      {/* Wargames Showcase */}
      <section className="py-20">
        <Container>
          <SectionTitle
            title="Nossos Wargames"
            subtitle="Conheça os universos que jogamos"
          />
          <WargameShowcase />
        </Container>
      </section>

      {/* Active Campaigns */}
      {campaigns.length > 0 && (
        <section className="py-20 border-t border-navy-800">
          <Container>
            <div className="flex items-end justify-between mb-10">
              <SectionTitle
                title="Campanhas & Ligas"
                subtitle="Competições e narrativas em andamento"
                align="left"
                className="mb-0"
              />
              <Link href="/campanhas" className="hidden sm:block">
                <Button variant="ghost" rightIcon={<ArrowRight size={16} />}>
                  Ver todas
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {campaigns.map((campaign: any) => (
                <Link key={campaign.id} href={`/campanhas/${campaign.slug}`} className="group block">
                  <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-5 transition-all hover:border-cyan-500/30 hover:shadow-polar hover:-translate-y-1">
                    <div className="flex items-center justify-between mb-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${campaign.status === 'ACTIVE' ? 'bg-emerald-400/10 text-emerald-400' : 'bg-amber-400/10 text-amber-400'}`}>
                        {campaign.status === 'ACTIVE' ? 'Em andamento' : 'Em breve'}
                      </span>
                      <span className="text-xs text-polar-500">{campaign.type === 'CAMPAIGN' ? 'Campanha' : 'Liga'}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-white group-hover:text-cyan-400 transition-colors">
                      {campaign.title}
                    </h3>
                    <p className="mt-1 text-sm text-cyan-400/70">{campaign.game}</p>
                    <div className="mt-3 flex items-center gap-3 text-xs text-polar-500">
                      <span>{campaign._count.players} jogadores</span>
                      <span>Mestre: {campaign.leader.name.split(' ')[0]}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* Latest News */}
      {posts.length > 0 && (
        <section className="py-20">
          <Container>
            <div className="flex items-end justify-between mb-10">
              <SectionTitle
                title="Últimas Notícias"
                subtitle="Fique por dentro das novidades"
                align="left"
                className="mb-0"
              />
              <Link href="/noticias" className="hidden sm:block">
                <Button variant="ghost" rightIcon={<ArrowRight size={16} />}>
                  Ver todas
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* Momentos Recentes: ultimos eventos realizados (do banco). Sem eventos passados, a secao some. */}
      {moments.length > 0 && (
      <section className="border-t border-navy-800 py-20">
        <Container>
          <div className="flex items-end justify-between mb-10">
            <SectionTitle
              title="Momentos Recentes"
              subtitle="Destaques dos nossos últimos eventos"
              align="left"
              className="mb-0"
            />
            <Link href="/galeria" className="hidden sm:block">
              <Button variant="ghost" rightIcon={<ArrowRight size={16} />}>
                Ver galeria
              </Button>
            </Link>
          </div>
          <HighlightAlbums albums={moments} />
        </Container>
      </section>
      )}

      {/* Final CTA */}
      <section className="relative overflow-hidden py-20">
        <div className="absolute inset-0 bg-gradient-polar" />
        <div className="absolute inset-0 bg-gradient-glow opacity-50" />
        <Container className="relative z-10 text-center">
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Quer fazer parte?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-polar-300">
            Junte-se à nossa comunidade de apaixonados por miniaturas e tabletop games. Venha conhecer!
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/contato">
              <Button size="lg" rightIcon={<ArrowRight size={18} />}>
                Quero participar
              </Button>
            </Link>
            <Link href="/quem-somos">
              <Button variant="outline" size="lg">
                Saiba mais
              </Button>
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}

function FeatureCard({ icon, title, description, href }: { icon: React.ReactNode; title: string; description: string; href: string }) {
  return (
    <Link href={href} className="rounded-xl border border-navy-800 bg-navy-900/50 p-6 text-center transition-all duration-300 hover:border-cyan-500/30 hover:shadow-polar hover:-translate-y-1 block">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10">
        {icon}
      </div>
      <h3 className="mt-4 text-base font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm text-polar-400">{description}</p>
    </Link>
  );
}

function StatItem({ value, suffix, label }: { value: number; suffix: string; label: string }) {
  return (
    <div className="text-center">
      <p className="font-display text-3xl font-bold text-white sm:text-4xl">
        <Counter end={value} suffix={suffix} />
      </p>
      <p className="mt-1 text-sm text-polar-400">{label}</p>
    </div>
  );
}
