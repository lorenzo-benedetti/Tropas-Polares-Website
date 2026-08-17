import Link from 'next/link';
import { ArrowRight, Users, Calendar, Palette, Sword, MapPin, Clock } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Container, SectionTitle, Button } from '@/components/ui';
import { EventCard } from '@/components/features/event-card';
import { PostCard } from '@/components/features/post-card';
import { SnowParticles } from '@/components/features/snow-particles';
import { Counter } from '@/components/features/counter';
import { InstagramFeed } from '@/components/features/instagram-feed';
import { SITE_CONFIG } from '@/lib/constants';

async function getHomeData() {
  try {
    const now = new Date();
    const [events, posts] = await Promise.all([
      prisma.event.findMany({
        where: { published: true, date: { gte: now } },
        orderBy: { date: 'asc' },
        take: 3,
        include: { _count: { select: { registrations: true } } },
      }),
      prisma.post.findMany({
        where: { published: true },
        orderBy: { createdAt: 'desc' },
        take: 3,
        include: { author: { select: { name: true } } },
      }),
    ]);
    return { events, posts };
  } catch {
    return { events: [], posts: [] };
  }
}

export default async function Home() {
  const { events, posts } = await getHomeData();

  return (
    <>
      {/* Hero Section */}
      <section className="relative flex min-h-[92vh] items-center justify-center overflow-hidden">
        {/* Background layers */}
        <div className="absolute inset-0 bg-gradient-polar" />
        <div className="absolute inset-0 bg-gradient-glow" />
        <SnowParticles />

        {/* Content */}
        <Container className="relative z-10 text-center">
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

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row animate-slide-up">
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
            />
            <FeatureCard
              icon={<Sword className="h-7 w-7 text-cyan-400" />}
              title="Wargames"
              description="Torneios e partidas casuais de Warhammer, Bolt Action e mais"
            />
            <FeatureCard
              icon={<Calendar className="h-7 w-7 text-cyan-400" />}
              title="Eventos"
              description="Encontros semanais e eventos especiais durante o ano"
            />
            <FeatureCard
              icon={<Users className="h-7 w-7 text-cyan-400" />}
              title="Comunidade"
              description="Pessoas incríveis que compartilham a mesma paixão"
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
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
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
            <StatItem value={50} suffix="+" label="Eventos Realizados" />
            <StatItem value={5} suffix="+" label="Anos de História" />
            <StatItem value={50} suffix="+" label="Encontros por Ano" />
          </div>
        </Container>
      </section>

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

      {/* Instagram */}
      <section className="border-t border-navy-800 py-20">
        <Container>
          <SectionTitle
            title="Nosso Instagram"
            subtitle="Acompanhe nossas atividades"
          />
          <InstagramFeed />
        </Container>
      </section>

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

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6 text-center transition-all duration-300 hover:border-cyan-500/30 hover:shadow-polar hover:-translate-y-1">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10">
        {icon}
      </div>
      <h3 className="mt-4 text-base font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm text-polar-400">{description}</p>
    </div>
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
