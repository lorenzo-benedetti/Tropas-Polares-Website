import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Container } from '@/components/ui';
import { ArrowLeft, Users, Ruler, Factory } from 'lucide-react';
import { WARGAMES_DATA, getWargameBySlug, getAllWargameSlugs } from '@/lib/data/wargames';
import type { Metadata } from 'next';

interface PageProps {
  params: { slug: string };
}

export async function generateStaticParams() {
  return getAllWargameSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const game = getWargameBySlug(params.slug);
  if (!game) return { title: 'Wargame não encontrado' };

  return {
    title: `${game.name} | Tropas Polares`,
    description: game.description,
  };
}

export default function WargameDetailPage({ params }: PageProps) {
  const game = getWargameBySlug(params.slug);

  if (!game) {
    notFound();
  }

  // Find adjacent games for navigation
  const currentIndex = WARGAMES_DATA.findIndex((w) => w.slug === params.slug);
  const prevGame = currentIndex > 0 ? WARGAMES_DATA[currentIndex - 1] : null;
  const nextGame = currentIndex < WARGAMES_DATA.length - 1 ? WARGAMES_DATA[currentIndex + 1] : null;

  return (
    <section className="py-16">
      <Container>
        {/* Back link */}
        <Link
          href="/wargames"
          className="mb-8 inline-flex items-center gap-2 text-sm text-polar-400 transition-colors hover:text-cyan-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Wargames
        </Link>

        {/* Hero */}
        <div className={`rounded-2xl bg-gradient-to-br ${game.coverColor} border border-navy-800 p-8 lg:p-12`}>
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl font-bold text-white lg:text-4xl">
              {game.name}
            </h1>
            <p className="mt-4 text-lg text-polar-300 leading-relaxed">
              {game.description}
            </p>

            {/* Meta */}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-2 rounded-full bg-navy-950/50 px-3 py-1.5 text-sm text-polar-300">
                <Users className="h-4 w-4 text-cyan-400" />
                {game.players} jogadores
              </span>
              <span className="flex items-center gap-2 rounded-full bg-navy-950/50 px-3 py-1.5 text-sm text-polar-300">
                <Ruler className="h-4 w-4 text-cyan-400" />
                Escala {game.scale}
              </span>
              <span className="flex items-center gap-2 rounded-full bg-navy-950/50 px-3 py-1.5 text-sm text-polar-300">
                <Factory className="h-4 w-4 text-cyan-400" />
                {game.manufacturer}
              </span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-3">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-10">
            {/* Universe */}
            <div>
              <h2 className="mb-4 font-display text-xl font-bold text-white">
                O Universo
              </h2>
              <p className="text-base text-polar-300 leading-relaxed">
                {game.universe}
              </p>
            </div>

            {/* How to play */}
            <div>
              <h2 className="mb-4 font-display text-xl font-bold text-white">
                Como Jogar
              </h2>
              <p className="text-base text-polar-300 leading-relaxed">
                {game.howToPlay}
              </p>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Info card */}
            <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-cyan-400">
                Informações
              </h3>
              <dl className="space-y-3">
                <div>
                  <dt className="text-xs text-polar-500">Fabricante</dt>
                  <dd className="text-sm text-white">{game.manufacturer}</dd>
                </div>
                <div>
                  <dt className="text-xs text-polar-500">Escala</dt>
                  <dd className="text-sm text-white">{game.scale}</dd>
                </div>
                <div>
                  <dt className="text-xs text-polar-500">Jogadores</dt>
                  <dd className="text-sm text-white">{game.players} jogadores</dd>
                </div>
              </dl>
            </div>

            {/* CTA */}
            <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-6 text-center">
              <p className="text-sm text-polar-300">
                Quer jogar {game.shortName} conosco?
              </p>
              <Link
                href="/eventos"
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-navy-950 transition-all hover:bg-cyan-400"
              >
                Ver Próximos Eventos
              </Link>
            </div>
          </div>
        </div>

        {/* Navigation between games */}
        <div className="mt-16 flex items-center justify-between border-t border-navy-800 pt-8">
          {prevGame ? (
            <Link
              href={`/wargames/${prevGame.slug}`}
              className="flex items-center gap-2 text-sm text-polar-400 transition-colors hover:text-cyan-400"
            >
              <ArrowLeft className="h-4 w-4" />
              {prevGame.name}
            </Link>
          ) : (
            <div />
          )}
          {nextGame ? (
            <Link
              href={`/wargames/${nextGame.slug}`}
              className="flex items-center gap-2 text-sm text-polar-400 transition-colors hover:text-cyan-400"
            >
              {nextGame.name}
              <ArrowLeft className="h-4 w-4 rotate-180" />
            </Link>
          ) : (
            <div />
          )}
        </div>
      </Container>
    </section>
  );
}
