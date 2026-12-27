'use client';

import { useState } from 'react';
import { Lightbox } from './lightbox';
import { GALLERY_CATEGORIES, normalizeGalleryCategory } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface GalleryImage {
  id: string;
  url: string;
  title: string | null;
  category: string;
}

interface GalleryGridProps {
  images: GalleryImage[];
}

export function GalleryGrid({ images }: GalleryGridProps) {
  const [filter, setFilter] = useState('all');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const filtered =
    filter === 'all'
      ? images
      : images.filter((img) => normalizeGalleryCategory(img.category) === filter);

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  return (
    <>
      {/* Category filter */}
      <div className="mb-8 flex flex-wrap justify-center gap-2">
        {GALLERY_CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => setFilter(cat.value)}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-medium transition-all',
              filter === cat.value
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                : 'bg-navy-900 text-polar-400 border border-navy-800 hover:border-navy-700 hover:text-white',
            )}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length > 0 ? (
        <div className="columns-2 gap-3 sm:columns-3 lg:columns-4">
          {filtered.map((img, index) => (
            <div
              key={img.id}
              className="mb-3 break-inside-avoid cursor-pointer overflow-hidden rounded-lg border border-navy-800 transition-all hover:border-cyan-500/30 hover:shadow-polar"
              onClick={() => openLightbox(index)}
            >
              <img
                src={img.url}
                alt={img.title || 'Foto da galeria'}
                className="w-full object-cover transition-transform duration-300 hover:scale-105"
                loading="lazy"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-12 text-center">
          <p className="text-polar-400">Nenhuma foto nesta categoria.</p>
        </div>
      )}

      {/* Lightbox */}
      <Lightbox
        images={filtered}
        initialIndex={lightboxIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}
