'use client';

import { useState } from 'react';
import { Share2, Check, Copy } from 'lucide-react';

interface ShareButtonProps {
  title: string;
}

export function ShareButton({ title }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // User cancelled
      }
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <button
      onClick={handleShare}
      className="inline-flex items-center gap-2 rounded-lg border border-navy-700 px-4 py-2 text-sm text-polar-300 transition-all hover:border-cyan-500/30 hover:text-white"
    >
      {copied ? (
        <>
          <Check size={16} className="text-emerald-400" />
          Link copiado!
        </>
      ) : (
        <>
          <Share2 size={16} />
          Compartilhar
        </>
      )}
    </button>
  );
}
