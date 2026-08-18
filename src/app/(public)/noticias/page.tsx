import { prisma } from '@/lib/db';
import { Container, SectionTitle } from '@/components/ui';
import { PostCard } from '@/components/features/post-card';
import Link from 'next/link';

export const metadata = {
  title: 'Notícias & Conteúdo | Tropas Polares',
  description: 'Últimas novidades, conteúdo sobre wargames e pintura da Tropas Polares.',
};

const CATEGORY_LABELS: Record<string, string> = {
  NOTICIAS: 'Notícias',
  WARGAMES: 'Wargames',
  PINTURA: 'Pintura',
};

async function getAllPosts() {
  try {
    const posts = await prisma.post.findMany({
      where: { published: true },
      orderBy: { createdAt: 'desc' },
      include: { author: { select: { name: true } } },
    });
    return posts;
  } catch {
    return [];
  }
}

export default async function NoticiasPage() {
  const posts = await getAllPosts();

  // Group by category
  const grouped = posts.reduce((acc, post) => {
    const cat = (post.category as string) || 'NOTICIAS';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(post);
    return acc;
  }, {} as Record<string, typeof posts>);

  return (
    <section className="py-16">
      <Container>
        <SectionTitle
          title="Notícias & Conteúdo"
          subtitle="Tudo sobre o universo Tropas Polares em um só lugar"
        />

        {posts.length === 0 ? (
          <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-12 text-center">
            <p className="text-lg text-polar-300">Nenhum conteúdo publicado ainda</p>
            <p className="mt-2 text-sm text-polar-500">
              Em breve teremos novidades por aqui!
            </p>
          </div>
        ) : (
          <div className="space-y-12">
            {/* All posts - most recent first */}
            <div>
              <div className="mb-6 flex flex-wrap gap-2">
                {Object.keys(grouped).map((cat) => (
                  <span key={cat} className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-400">
                    {CATEGORY_LABELS[cat] || cat} ({grouped[cat]?.length || 0})
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Quick links */}
        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/wargames"
            className="rounded-xl border border-navy-800 bg-navy-900/50 p-6 transition-all hover:border-cyan-500/30"
          >
            <h3 className="font-semibold text-white">Wargames</h3>
            <p className="mt-1 text-sm text-polar-400">Veja todos os jogos que praticamos e seus universos</p>
          </Link>
          <Link
            href="/pintura"
            className="rounded-xl border border-navy-800 bg-navy-900/50 p-6 transition-all hover:border-cyan-500/30"
          >
            <h3 className="font-semibold text-white">Pintura</h3>
            <p className="mt-1 text-sm text-polar-400">Guia de técnicas e dicas para pintura de miniaturas</p>
          </Link>
        </div>
      </Container>
    </section>
  );
}
