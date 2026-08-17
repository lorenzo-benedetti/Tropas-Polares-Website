import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Container } from '@/components/ui';
import { Calendar, User, ArrowLeft } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { ShareButton } from '@/components/features/share-button';
import type { Metadata } from 'next';

interface PageProps {
  params: { slug: string };
}

async function getPost(slug: string) {
  try {
    return await prisma.post.findFirst({
      where: { slug, published: true },
      include: { author: { select: { name: true } } },
    });
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const post = await getPost(params.slug);
  if (!post) return { title: 'Notícia não encontrada' };

  return {
    title: post.title,
    description: post.excerpt || post.content.replace(/<[^>]*>/g, '').slice(0, 160),
    openGraph: {
      title: post.title,
      description: post.excerpt || post.content.replace(/<[^>]*>/g, '').slice(0, 160),
      type: 'article',
      ...(post.coverImage && { images: [post.coverImage] }),
    },
  };
}

export default async function NoticiaDetailPage({ params }: PageProps) {
  const post = await getPost(params.slug);

  if (!post) {
    notFound();
  }

  return (
    <section className="py-8">
      <Container size="sm">
        {/* Back link */}
        <Link
          href="/noticias"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-polar-400 transition-colors hover:text-cyan-400"
        >
          <ArrowLeft size={14} />
          Voltar para notícias
        </Link>

        {/* Hero image */}
        {post.coverImage && (
          <div className="mb-8 overflow-hidden rounded-2xl">
            <div
              className="h-56 w-full bg-cover bg-center sm:h-72"
              style={{ backgroundImage: `url(${post.coverImage})` }}
            />
          </div>
        )}

        {/* Tags */}
        {post.tags.length > 0 && (
          <div className="mb-4 flex gap-2">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs text-cyan-400 border border-cyan-500/20"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Title */}
        <h1 className="text-3xl font-bold text-white sm:text-4xl">
          {post.title}
        </h1>

        {/* Meta */}
        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-polar-400">
          <div className="flex items-center gap-1.5">
            <Calendar size={14} className="text-cyan-500" />
            <span>{formatDate(post.createdAt)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <User size={14} className="text-cyan-500" />
            <span>{post.author.name}</span>
          </div>
        </div>

        {/* Content */}
        <div
          className="prose prose-invert prose-sm mt-8 max-w-none text-polar-200 leading-relaxed
            prose-headings:text-white prose-headings:font-semibold
            prose-h2:text-xl prose-h2:mt-8 prose-h2:mb-3
            prose-h3:text-lg prose-h3:mt-6 prose-h3:mb-2
            prose-p:mb-4 prose-p:text-polar-300
            prose-a:text-cyan-400 prose-a:no-underline hover:prose-a:underline
            prose-strong:text-white
            prose-ul:text-polar-300 prose-ol:text-polar-300
            prose-li:mb-1"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        {/* Share */}
        <div className="mt-10 border-t border-navy-800 pt-6">
          <ShareButton title={post.title} />
        </div>
      </Container>
    </section>
  );
}
