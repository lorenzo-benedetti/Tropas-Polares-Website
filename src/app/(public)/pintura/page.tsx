import { prisma } from '@/lib/db';
import { Container, SectionTitle } from '@/components/ui';
import { PINTURA_DATA } from '@/lib/data/pintura';
import { ArrowRight, Paintbrush } from 'lucide-react';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pintura | Tropas Polares',
  description: 'Dicas, técnicas e inspiração para pintura de miniaturas. Aprenda com a comunidade Tropas Polares.',
};

const nivelColors: Record<string, string> = {
  Iniciante: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  Intermediário: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  Avançado: 'text-rose-400 bg-rose-400/10 border-rose-400/20',
};

async function getPinturaPosts() {
  try {
    const posts = await prisma.post.findMany({
      where: { published: true, category: 'PINTURA' },
      orderBy: { createdAt: 'desc' },
      include: { author: { select: { name: true } } },
    });
    return posts;
  } catch {
    return [];
  }
}

export default async function PinturaPage() {
  const posts = await getPinturaPosts();

  return (
    <section className="py-16">
      <Container>
        <SectionTitle
          title="Pintura de Miniaturas"
          subtitle="Técnicas, dicas e tutoriais para dar vida às suas miniaturas"
        />

        <div className="mx-auto mb-12 max-w-3xl text-center">
          <p className="text-base text-polar-300 leading-relaxed">
            Pintura é uma parte fundamental do hobby. Na Tropas Polares temos pintores
            de todos os níveis. Clique em um post para aprender mais!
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
                <div className="h-36 bg-gradient-to-br from-purple-900/30 to-indigo-900/20 relative overflow-hidden">
                  {post.coverImage ? (
                    <div
                      className="h-full w-full bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
                      style={{ backgroundImage: `url(${post.coverImage})` }}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Paintbrush className="h-12 w-12 text-white/10" />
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

        {/* Static technique catalog */}
        <div className="mb-8">
          <h2 className="mb-6 font-display text-xl font-bold text-white">
            Guia de Técnicas
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PINTURA_DATA.map((post) => (
            <Link
              key={post.slug}
              href={`/pintura/${post.slug}`}
              className="group flex flex-col rounded-xl border border-navy-800 bg-navy-900/50 overflow-hidden transition-all duration-300 hover:border-cyan-500/30 hover:shadow-polar hover:-translate-y-1"
            >
              <div className={`h-28 bg-gradient-to-br ${post.coverColor} relative overflow-hidden`}>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Paintbrush className="h-10 w-10 text-white/10" />
                </div>
                <div className="absolute top-2 left-2">
                  <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${nivelColors[post.level]}`}>
                    {post.level}
                  </span>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="font-display text-base font-bold text-white group-hover:text-cyan-400 transition-colors">
                  {post.title}
                </h3>
                <p className="mt-1 text-xs text-polar-400 line-clamp-2">{post.summary}</p>
                <div className="mt-auto pt-3">
                  <span className="flex items-center gap-1 text-xs text-cyan-400 opacity-0 transition-opacity group-hover:opacity-100">
                    Ler mais <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-16 rounded-xl border border-cyan-500/20 bg-gradient-to-br from-navy-900/80 to-navy-950 p-8 text-center">
          <h3 className="font-display text-2xl font-bold text-white">Quer aprender a pintar?</h3>
          <p className="mx-auto mt-3 max-w-xl text-polar-300">
            Organizamos oficinas de pintura periodicamente para todos os níveis. Emprestamos materiais para quem está começando!
          </p>
          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link href="/eventos" className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-6 py-3 text-sm font-semibold text-navy-950 transition-all hover:bg-cyan-400 hover:shadow-polar">
              Ver Próximos Eventos
            </Link>
            <Link href="/galeria" className="inline-flex items-center gap-2 rounded-lg border border-polar-600 px-6 py-3 text-sm font-medium text-polar-300 transition-all hover:border-cyan-500/50 hover:text-white">
              Ver Galeria
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
