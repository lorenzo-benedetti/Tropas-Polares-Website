import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Container } from '@/components/ui';
import { ArrowLeft, Lightbulb, Package, Paintbrush } from 'lucide-react';
import { PINTURA_DATA, getPinturaBySlug, getAllPinturaSlugs } from '@/lib/data/pintura';
import type { Metadata } from 'next';

interface PageProps {
  params: { slug: string };
}

export async function generateStaticParams() {
  return getAllPinturaSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const post = getPinturaBySlug(params.slug);
  if (!post) return { title: 'Post não encontrado' };

  return {
    title: `${post.title} | Tropas Polares`,
    description: post.summary,
  };
}

const nivelColors: Record<string, string> = {
  Iniciante: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  Intermediário: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  Avançado: 'text-rose-400 bg-rose-400/10 border-rose-400/20',
};

export default function PinturaDetailPage({ params }: PageProps) {
  const post = getPinturaBySlug(params.slug);

  if (!post) {
    notFound();
  }

  // Find adjacent posts for navigation
  const currentIndex = PINTURA_DATA.findIndex((p) => p.slug === params.slug);
  const prevPost = currentIndex > 0 ? PINTURA_DATA[currentIndex - 1] : null;
  const nextPost = currentIndex < PINTURA_DATA.length - 1 ? PINTURA_DATA[currentIndex + 1] : null;

  return (
    <section className="py-16">
      <Container>
        {/* Back link */}
        <Link
          href="/pintura"
          className="mb-8 inline-flex items-center gap-2 text-sm text-polar-400 transition-colors hover:text-cyan-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Pintura
        </Link>

        {/* Hero */}
        <div className={`rounded-2xl bg-gradient-to-br ${post.coverColor} border border-navy-800 p-8 lg:p-12`}>
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-4">
              <span className={`rounded-full border px-3 py-1 text-xs font-medium ${nivelColors[post.level]}`}>
                {post.level}
              </span>
              <span className="text-xs text-polar-500 capitalize">
                {post.category === 'tecnica' ? 'Técnica' : post.category === 'dica' ? 'Dica' : 'Tutorial'}
              </span>
            </div>
            <h1 className="font-display text-3xl font-bold text-white lg:text-4xl">
              {post.title}
            </h1>
            <p className="mt-4 text-lg text-polar-300 leading-relaxed">
              {post.summary}
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-3">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Article body */}
            <div className="prose-polar">
              {post.content.split('\n\n').map((paragraph, i) => (
                <p key={i} className="text-base text-polar-300 leading-relaxed mb-4">
                  {paragraph}
                </p>
              ))}
            </div>

            {/* Tips */}
            <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-6">
              <h2 className="flex items-center gap-2 mb-4 font-display text-lg font-bold text-white">
                <Lightbulb className="h-5 w-5 text-cyan-400" />
                Dicas Práticas
              </h2>
              <ul className="space-y-3">
                {post.tips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-polar-300">
                    <span className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-cyan-500/10 text-xs font-bold text-cyan-400">
                      {i + 1}
                    </span>
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Materials */}
            {post.materials && (
              <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
                <h3 className="flex items-center gap-2 mb-4 text-sm font-semibold uppercase tracking-wider text-cyan-400">
                  <Package className="h-4 w-4" />
                  Materiais
                </h3>
                <ul className="space-y-2">
                  {post.materials.map((material, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-polar-300">
                      <Paintbrush className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-polar-500" />
                      {material}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* CTA */}
            <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-6 text-center">
              <p className="text-sm text-polar-300">
                Quer praticar essa técnica com a gente?
              </p>
              <Link
                href="/eventos"
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-navy-950 transition-all hover:bg-cyan-400"
              >
                Ver Oficinas de Pintura
              </Link>
            </div>
          </div>
        </div>

        {/* Navigation between posts */}
        <div className="mt-16 flex items-center justify-between border-t border-navy-800 pt-8">
          {prevPost ? (
            <Link
              href={`/pintura/${prevPost.slug}`}
              className="flex items-center gap-2 text-sm text-polar-400 transition-colors hover:text-cyan-400"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{prevPost.title}</span>
              <span className="sm:hidden">Anterior</span>
            </Link>
          ) : (
            <div />
          )}
          {nextPost ? (
            <Link
              href={`/pintura/${nextPost.slug}`}
              className="flex items-center gap-2 text-sm text-polar-400 transition-colors hover:text-cyan-400"
            >
              <span className="hidden sm:inline">{nextPost.title}</span>
              <span className="sm:hidden">Próximo</span>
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
