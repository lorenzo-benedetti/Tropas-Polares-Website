'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Flag } from 'lucide-react';
import { PARADE_CTA } from '@/lib/constants';

const isExternal = (url: string) => /^https?:\/\//i.test(url);

/**
 * Banner de destaque da Inscrição do Parade (primeira dobra da Home).
 * Configuração em `PARADE_CTA` (src/lib/constants.ts / variáveis NEXT_PUBLIC_PARADE_CTA_*).
 */
export function ParadeCta() {
  if (!PARADE_CTA.enabled) return null;

  const content = (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 sm:h-12 sm:w-12">
        <Flag className="h-5 w-5 text-white sm:h-6 sm:w-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block font-display text-base font-bold leading-tight text-white sm:text-lg">
          {PARADE_CTA.title}
        </span>
        <span className="mt-0.5 block text-xs text-white/80 sm:text-sm">{PARADE_CTA.subtitle}</span>
      </span>
      <span className="col-span-2 flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-4 text-sm font-bold text-navy-950 transition-transform group-hover:translate-x-0.5 sm:col-span-1 sm:h-11 sm:px-5">
        {PARADE_CTA.label}
        <ArrowRight size={16} aria-hidden="true" />
      </span>
    </>
  );

  const className =
    'group relative grid w-full grid-cols-[auto_1fr] items-center gap-3 rounded-2xl border border-amber-300/40 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 p-4 shadow-[0_0_40px_rgba(251,146,60,0.35)] transition-all hover:shadow-[0_0_60px_rgba(251,146,60,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950 sm:flex sm:gap-4 sm:p-5';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }}
      className="relative mx-auto mt-8 w-full max-w-2xl"
    >
      {/* Pulso suave de atenção */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 animate-pulse rounded-2xl bg-orange-400/20 blur-xl motion-reduce:animate-none"
      />
      {isExternal(PARADE_CTA.url) ? (
        <a href={PARADE_CTA.url} target="_blank" rel="noopener noreferrer" className={className}>
          {content}
        </a>
      ) : (
        <Link href={PARADE_CTA.url} className={className}>
          {content}
        </Link>
      )}
    </motion.div>
  );
}
