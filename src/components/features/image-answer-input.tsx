'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { MAX_IMAGES } from '@/lib/form-fields';

/**
 * Reduz a foto no navegador (lado maior 1600 px, JPEG) antes de enviar:
 * fotos de celular passam fácil de 4 MB, o limite da Vercel por requisição.
 */
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const max = 1600;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  return blob && blob.size < file.size ? blob : file;
}

interface Props {
  id: string;
  label: string;
  helpText?: string | null;
  value: string[];
  onChange: (urls: string[]) => void;
  /** POST multipart -> { url } */
  uploadUrl: string;
}

/** Pergunta do tipo Imagens: a pessoa envia até MAX_IMAGES fotos. */
export function ImageAnswerInput({ id, label, helpText, value, onChange, uploadUrl }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState('');
  const left = MAX_IMAGES - value.length;

  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setError('');
    const chosen = Array.from(files).slice(0, left);
    if (files.length > left) setError(`No máximo ${MAX_IMAGES} fotos. Enviando só ${chosen.length}.`);
    let urls = [...value];
    setUploading(chosen.length);
    for (const file of chosen) {
      try {
        const blob = await shrink(file);
        const fd = new FormData();
        const name = blob === file ? file.name : file.name.replace(/\.\w+$/, '') + '.jpg';
        fd.append('file', blob, name);
        const res = await fetch(uploadUrl, { method: 'POST', body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.url) throw new Error(data.error || 'Erro ao enviar a foto');
        urls = [...urls, data.url as string];
        onChange(urls);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao enviar a foto');
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-polar-200">{label}</p>
      <div className="flex flex-wrap gap-2">
        {value.map((url, i) => (
          <div key={url} className="relative h-24 w-24 overflow-hidden rounded-lg border border-navy-700">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(value.filter((u) => u !== url))}
              className="absolute right-1 top-1 rounded-full bg-navy-950/80 p-1 text-polar-200 hover:text-red-400"
              aria-label={`Remover foto ${i + 1}`}
            >
              <X size={12} />
            </button>
          </div>
        ))}
        {left > 0 && (
          <label
            htmlFor={id}
            className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-cyan-500/50 text-xs text-cyan-400 hover:bg-cyan-500/10"
          >
            {uploading > 0 ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
            {uploading > 0 ? 'Enviando...' : 'Adicionar'}
          </label>
        )}
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          disabled={uploading > 0}
          onChange={(e) => void pick(e.target.files)}
        />
      </div>
      <p className="mt-1 text-xs text-polar-500">
        {helpText ? `${helpText} · ` : ''}Até {MAX_IMAGES} fotos (JPG, PNG ou WebP).
      </p>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
