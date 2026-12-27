import Link from 'next/link';
import { Camera, ArrowRight } from 'lucide-react';

export interface HighlightAlbum {
  key: string;
  title: string;
  /** Data / recorrência exibida acima do título */
  subtitle: string;
  description?: string | null;
  image: string | null;
  href: string;
}

/**
 * "Momentos Recentes" da Home: últimos eventos realizados, vindos do banco
 * (ver getRecentMoments em src/app/(public)/page.tsx). Evento apagado some daqui.
 */
export function HighlightAlbums({ albums }: { albums: HighlightAlbum[] }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {albums.map((album) => (
        <Link
          key={album.key}
          href={album.href}
          className="group relative block aspect-[4/3] overflow-hidden rounded-xl border border-navy-800 bg-navy-900 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-500/30 hover:shadow-polar"
        >
          {album.image ? (
            <div
              role="img"
              aria-label={album.title}
              className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
              style={{ backgroundImage: `url(${JSON.stringify(album.image)})` }}
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-navy-800 via-navy-900 to-navy-950">
              <div className="absolute inset-0 bg-gradient-glow opacity-60" />
              <Camera
                className="absolute left-1/2 top-[28%] h-10 w-10 -translate-x-1/2 -translate-y-1/2 text-cyan-400/40"
                aria-hidden="true"
              />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-cyan-400">{album.subtitle}</p>
              <h3 className="mt-0.5 font-display text-base font-bold leading-snug text-white sm:text-lg">{album.title}</h3>
              {album.description && (
                <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-polar-300">{album.description}</p>
              )}
            </div>
            <ArrowRight
              size={18}
              className="shrink-0 text-polar-300 transition-transform group-hover:translate-x-1 group-hover:text-cyan-400"
              aria-hidden="true"
            />
          </div>
        </Link>
      ))}
    </div>
  );
}
