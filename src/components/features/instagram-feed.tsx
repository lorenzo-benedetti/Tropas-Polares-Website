'use client';

import { useState, useEffect } from 'react';
import { Instagram } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/constants';

interface InstagramPost {
  id: string;
  caption?: string;
  media_url: string;
  permalink: string;
}

export function InstagramFeed() {
  const [posts, setPosts] = useState<InstagramPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const res = await fetch('/api/instagram');
        const data = await res.json();
        setPosts(data.posts || []);
      } catch {
        // Silently fail
      } finally {
        setIsLoading(false);
      }
    };

    fetchPosts();
  }, []);

  if (isLoading) {
    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="aspect-square animate-pulse rounded-lg bg-navy-800" />
        ))}
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-8 text-center">
        <Instagram className="mx-auto h-8 w-8 text-polar-500" />
        <p className="mt-3 text-sm text-polar-400">
          Siga-nos no Instagram para ver nosso conteúdo!
        </p>
        <a
          href={SITE_CONFIG.social.instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 px-4 py-2 text-sm font-medium text-white transition-all hover:opacity-90"
        >
          <Instagram size={16} />
          @tropaspolares
        </a>
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {posts.slice(0, 12).map((post) => (
          <a
            key={post.id}
            href={post.permalink}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative aspect-square overflow-hidden rounded-lg"
          >
            <img
              src={post.media_url}
              alt={post.caption?.slice(0, 50) || 'Post do Instagram'}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
              loading="lazy"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-all group-hover:bg-black/40">
              <Instagram
                size={20}
                className="text-white opacity-0 transition-opacity group-hover:opacity-100"
              />
            </div>
          </a>
        ))}
      </div>

      <div className="mt-4 text-center">
        <a
          href={SITE_CONFIG.social.instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm text-polar-400 transition-colors hover:text-cyan-400"
        >
          <Instagram size={14} />
          Seguir @tropaspolares no Instagram
        </a>
      </div>
    </div>
  );
}
