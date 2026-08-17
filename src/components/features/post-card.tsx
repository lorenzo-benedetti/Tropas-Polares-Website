import Link from 'next/link';
import { Calendar, User } from 'lucide-react';
import { formatDate, truncate } from '@/lib/utils';

interface PostCardProps {
  post: {
    id: string;
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    coverImage: string | null;
    tags: string[];
    createdAt: Date;
    author: { name: string };
  };
}

export function PostCard({ post }: PostCardProps) {
  const excerpt = post.excerpt || post.content.replace(/<[^>]*>/g, '').slice(0, 150);

  return (
    <Link href={`/noticias/${post.slug}`} className="group block">
      <article className="overflow-hidden rounded-xl border border-navy-800 bg-navy-900 transition-all duration-300 group-hover:border-cyan-500/30 group-hover:shadow-polar group-hover:-translate-y-1 h-full flex flex-col">
        {/* Cover image */}
        <div className="relative h-40 overflow-hidden">
          {post.coverImage ? (
            <div
              className="h-full w-full bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
              style={{ backgroundImage: `url(${post.coverImage})` }}
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-blue-600/20 via-navy-800 to-cyan-500/20" />
          )}
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col p-5">
          {/* Tags */}
          {post.tags.length > 0 && (
            <div className="mb-2 flex gap-1.5">
              {post.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-cyan-500/10 px-2 py-0.5 text-xs text-cyan-400"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <h3 className="text-lg font-semibold text-white group-hover:text-cyan-300 transition-colors line-clamp-2">
            {post.title}
          </h3>

          <p className="mt-2 flex-1 text-sm text-polar-400 line-clamp-3">
            {truncate(excerpt, 150)}
          </p>

          {/* Footer */}
          <div className="mt-4 flex items-center justify-between border-t border-navy-800 pt-3">
            <div className="flex items-center gap-1.5 text-xs text-polar-500">
              <Calendar size={12} />
              <span>{formatDate(post.createdAt)}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-polar-500">
              <User size={12} />
              <span>{post.author.name}</span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
}
