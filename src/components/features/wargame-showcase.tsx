'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Sword, ChevronRight } from 'lucide-react';
import Link from 'next/link';

interface WargamePost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
}

export function WargameShowcase() {
  const [posts, setPosts] = useState<WargamePost[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch('/api/posts?category=WARGAMES&limit=8')
      .then(res => res.json())
      .then(data => {
        setPosts(data.posts || []);
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, []);

  if (isLoading || posts.length === 0) return null;

  const activePost = posts[activeIndex] || posts[0];

  return (
    <div className="grid grid-cols-12 gap-3 sm:gap-6">
      {/* Left column - Game names (always visible as column) */}
      <div className="col-span-5 sm:col-span-4">
        <div className="flex flex-col gap-1">
          {posts.map((post, index) => (
            <button
              key={post.id}
              onClick={() => setActiveIndex(index)}
              className={cn(
                'flex items-center gap-2 rounded-lg px-2 py-2 sm:px-4 sm:py-3 text-left text-xs sm:text-sm font-medium transition-all duration-200 w-full',
                activeIndex === index
                  ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400'
                  : 'border border-transparent text-polar-400 hover:bg-white/5 hover:text-white',
              )}
            >
              <Sword className={cn('h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0', activeIndex === index ? 'text-cyan-400' : 'text-polar-600')} />
              <span className="truncate text-xs sm:text-sm">{post.title}</span>
              {activeIndex === index && <ChevronRight className="ml-auto hidden h-4 w-4 sm:block flex-shrink-0" />}
            </button>
          ))}
        </div>
      </div>

      {/* Right column - Content with image */}
      <div className="col-span-7 sm:col-span-8">
        <AnimatePresence mode="wait">
          {activePost && (
            <motion.div
              key={activePost.id}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative overflow-hidden rounded-xl border border-navy-800 h-full"
            >
              {/* Background image */}
              {activePost.coverImage && (
                <div className="absolute inset-0">
                  <div className="h-full w-full bg-cover bg-center" style={{ backgroundImage: `url(${activePost.coverImage})` }} />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/80 to-navy-950/40" />
                </div>
              )}
              {!activePost.coverImage && (
                <div className="absolute inset-0 bg-gradient-to-br from-navy-900 to-navy-950" />
              )}

              {/* Content overlay */}
              <div className="relative z-10 flex h-full flex-col justify-end p-4 sm:p-6 lg:p-8 min-h-[200px] sm:min-h-[280px]">
                <h3 className="font-display text-base sm:text-xl lg:text-2xl font-bold text-white leading-tight">
                  {activePost.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-polar-300 line-clamp-3 sm:line-clamp-4">
                  {activePost.excerpt || activePost.content.replace(/<[^>]*>/g, '').slice(0, 200)}
                </p>
                <div className="mt-3 sm:mt-4">
                  <Link
                    href={`/wargames/${activePost.slug}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium text-cyan-400 transition-all hover:bg-cyan-500/20 hover:border-cyan-400"
                  >
                    Saiba mais
                    <ChevronRight className="h-3 w-3 sm:h-4 sm:w-4" />
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
