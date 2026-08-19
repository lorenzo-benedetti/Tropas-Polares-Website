import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { Container } from '@/components/ui';
import { ArrowLeft, Calendar, User } from 'lucide-react';
import Link from 'next/link';
import { formatDate } from '@/lib/utils';
import type { Metadata } from 'next';

interface PageProps {
  params: { slug: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const post = await getPost(params.slug);
  if (!post) return { title: 'Post não encontrado' };
  return { title: `${post.title} | Tropas Polares`, description: post.excerpt || undefined };
}

async function getPost(slug: string) {
  try {
    return await prisma.post.findUnique({
      where: { slug },
      include: { author: { select: { name: true } } },
    });
  } catch {
    return null;
  }
}

export default async function WargamePostPage({ params }: PageProps) {
  const post = await getPost(params.slug);
  if (!post || !post.published || post.category !== 'WARGAMES') notFound();

  return (
    <section className="py-16">
      <Container size="md">
        <Link href="/wargames" className="mb-6 inline-flex items-center gap-2 text-sm text-polar-400 hover:text-cyan-400">
          <ArrowLeft className="h-4 w-4" /> Voltar para Wargames
        </Link>

        {/* Cover */}
        {post.coverImage && (
          <div className="mb-8 h-64 overflow-hidden rounded-2xl sm:h-80">
            <div className="h-full w-full bg-cover bg-center" style={{ backgroundImage: `url(${post.coverImage})` }} />
          </div>
        )}

        {/* Title */}
        <h1 className="font-display text-3xl font-bold text-white lg:text-4xl">{post.title}</h1>

        {/* Meta */}
        <div className="mt-4 flex items-center gap-4 text-sm text-polar-400">
          <span className="flex items-center gap-1"><User className="h-4 w-4" /> {post.author.name}</span>
          <span className="flex items-center gap-1"><Calendar className="h-4 w-4" /> {formatDate(post.createdAt)}</span>
        </div>

        {/* Tags */}
        {post.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs text-cyan-400">#{tag}</span>
            ))}
          </div>
        )}

        {/* Content */}
        <div className="mt-8 prose-polar text-polar-300 leading-relaxed" dangerouslySetInnerHTML={{ __html: post.content }} />
      </Container>
    </section>
  );
}
