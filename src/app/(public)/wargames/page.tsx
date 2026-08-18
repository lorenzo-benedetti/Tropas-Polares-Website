import { prisma } from '@/lib/db';
import { Container, SectionTitle } from '@/components/ui';
import { Users, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WARGAMES_DATA } from '@/lib/data/wargames';

export const metadata: Metadata = {
  title: 'Wargames | Tropas Polares',
  description: 'Conheça os wargames que jogamos na Tropas Polares. Universos, regras e comunidade.',
};

async function getWargamePosts() {
  try {
    const posts = await prisma.post.findMany({
      where: { published: true, category: 'WARGAMES' },
      orderBy: { createdAt: 'desc' },
      include: { author: { select: { name: true } } },
    });
    return posts;
  } catch {
    return [];
  }
}

export default async function WargamesPage() {
  const posts = await getWargamePosts();

  return (
    <section className="py-16">
      <Container>
        <SectionTitle
          title="Wargames"
          subtitle="Conheça os universos e jogos que nos reúnem todos os sábados"
        />

        <div className="mx-auto mb-12 max-w-3xl text-center">
          <p className="text-base text-polar-300 leading-relaxed">
            Na Tropas Polares jogamos diversos sistemas de wargame com miniaturas.
            Cada jogo tem seu próprio universo, regras e comunidade. Clique em um
            jogo para saber mais sobre ele!
          </p>
        </div>

        {/* Dynamic posts from admin */}
        {posts.length > 0 && (
          <div className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/noticias/${post.slug}`}
                className="group flex flex-col rounded-xl border border-navy-800 bg-navy-900/50 overflow-hidden transition-all duration-300 hover:border-cyan-500/30 hover:shadow-polar hover:-translate-y-1"
              >
                <div className="h-40 bg-gradient-to-br from-emerald-900/30 to-cyan-900/20 relative overflow-hidden">
                  {post.coverImage ? (
                    <div
                      className="h-full w-full bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
                      style={{ backgroundImage: `url(${post.coverImage})` }}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="font-display text-2xl font-bold text-white/10">WARGAME</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-lg font-bold text-white group-hover:text-cyan-400 transition-colors">
                    {post.title}
                  </h3>
                  <p className="mt-2 text-sm text-polar-400 leading-relaxed line-clamp-3">
                    {post.excerpt || post.content.replace(/<[^>]*>/g, '').slice(0, 150)}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <span className="text-xs text-polar-500">Por {post.author.name}</span>
                    <span className="flex items-center gap-1 text-xs text-cyan-400 opacity-0 transition-opacity group-hover:opacity-100">
                      Ler mais <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Static game catalog (always visible) */}
        <div className="mb-8">
          <h2 className="mb-6 font-display text-xl font-bold text-white">
            Jogos que Praticamos
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {WARGAMES_DATA.map((game) => (
            <Link
              key={game.slug}
              href={`/wargames/${game.slug}`}
              className="group flex flex-col rounded-xl border border-navy-800 bg-navy-900/50 overflow-hidden transition-all duration-300 hover:border-cyan-500/30 hover:shadow-polar hover:-translate-y-1"
            >
              <div className={`h-32 bg-gradient-to-br ${game.coverColor} relative overflow-hidden`}>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-display text-2xl font-bold text-white/20">
                    {game.shortName}
                  </span>
                </div>
                {game.featured && (
                  <div className="absolute top-2 right-2">
                    <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-xs text-cyan-400">Destaque</span>
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="font-display text-base font-bold text-white group-hover:text-cyan-400 transition-colors">
                  {game.name}
                </h3>
                <p className="mt-1 text-xs text-polar-400 line-clamp-2">{game.description.slice(0, 100)}...</p>
                <div className="mt-auto flex items-center gap-3 pt-3 text-xs text-polar-500">
                  <span className="flex items-center gap-1">
                    <Users className="h-3 w-3" /> {game.players}p
                  </span>
                  <span>{game.scale}</span>
                  <span>{game.manufacturer}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-16 rounded-xl border border-cyan-500/20 bg-gradient-to-br from-navy-900/80 to-navy-950 p-8 text-center">
          <h3 className="font-display text-2xl font-bold text-white">Quer começar a jogar?</h3>
          <p className="mx-auto mt-3 max-w-xl text-polar-300">
            Não precisa ter exército montado nem conhecer as regras. Nossos membros emprestam miniaturas e ensinam os sistemas!
          </p>
          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link href="/eventos" className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-6 py-3 text-sm font-semibold text-navy-950 transition-all hover:bg-cyan-400 hover:shadow-polar">
              Ver Próximos Eventos
            </Link>
            <Link href="/contato" className="inline-flex items-center gap-2 rounded-lg border border-polar-600 px-6 py-3 text-sm font-medium text-polar-300 transition-all hover:border-cyan-500/50 hover:text-white">
              Fale Conosco
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
