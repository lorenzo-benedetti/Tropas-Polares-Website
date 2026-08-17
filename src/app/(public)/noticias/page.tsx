import { prisma } from '@/lib/db';
import { Container, SectionTitle } from '@/components/ui';
import { PostCard } from '@/components/features/post-card';

export const metadata = {
  title: 'Notícias',
  description: 'Últimas novidades e avisos da Tropas Polares.',
};

async function getPosts() {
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
  const posts = await getPosts();

  return (
    <section className="py-16">
      <Container>
        <SectionTitle
          title="Notícias"
          subtitle="Fique por dentro dos avisos e novidades"
        />

        {posts.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-12 text-center">
            <p className="text-lg text-polar-300">Nenhuma notícia publicada ainda</p>
            <p className="mt-2 text-sm text-polar-500">
              Em breve teremos novidades por aqui!
            </p>
          </div>
        )}
      </Container>
    </section>
  );
}
