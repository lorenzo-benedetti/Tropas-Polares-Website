'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, Select } from '@/components/ui';
import { Upload, Trash2, Image as ImageIcon, FolderOpen } from 'lucide-react';
import {
  GALLERY_CATEGORIES,
  DEFAULT_GALLERY_CATEGORY,
  normalizeGalleryCategory,
} from '@/lib/constants';
import { cn } from '@/lib/utils';

interface GalleryImage {
  id: string;
  url: string;
  title: string | null;
  category: string;
  createdAt: Date;
}

interface GalleryAdminProps {
  initialImages: GalleryImage[];
}

export function GalleryAdmin({ initialImages }: GalleryAdminProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(DEFAULT_GALLERY_CATEGORY);
  const [filterCategory, setFilterCategory] = useState('all');
  const [error, setError] = useState('');

  const filteredImages = filterCategory === 'all'
    ? initialImages
    : initialImages.filter((img) => normalizeGalleryCategory(img.category) === filterCategory);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setError('');

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file) continue;

        setUploadProgress(`Enviando ${i + 1}/${files.length}: ${file.name}`);

        // Upload file
        const formData = new FormData();
        formData.append('file', file);
        formData.append('folder', category);

        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        if (!uploadRes.ok) {
          const data = await uploadRes.json();
          throw new Error(data.error || `Erro ao enviar ${file.name}`);
        }

        const uploadData = await uploadRes.json();

        // Save to gallery database
        await fetch('/api/gallery', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: uploadData.url,
            title: title || file.name.replace(/\.[^.]+$/, ''),
            category,
          }),
        });
      }

      setTitle('');
      setUploadProgress('');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsUploading(false);
      setUploadProgress('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleUrlAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const urlInput = (document.getElementById('gallery-url-input') as HTMLInputElement)?.value;
    if (!urlInput) return;

    setIsUploading(true);
    setError('');

    try {
      const res = await fetch('/api/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlInput, title: title || undefined, category }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error);
      }

      setTitle('');
      (document.getElementById('gallery-url-input') as HTMLInputElement).value = '';
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir esta imagem?')) return;
    await fetch(`/api/gallery/${id}`, { method: 'DELETE' });
    router.refresh();
  };

  const categoryOptions = GALLERY_CATEGORIES
    .filter((c) => c.value !== 'all')
    .map((c) => ({ value: c.value, label: c.label }));

  return (
    <div>
      {/* Upload Section */}
      <div className="mb-6 rounded-xl border border-navy-800 bg-navy-900/50 p-5">
        <h3 className="mb-4 text-sm font-medium text-white">Adicionar Imagens</h3>

        {error && (
          <div className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
            {error}
            <button onClick={() => setError('')} className="ml-2 hover:text-white">✕</button>
          </div>
        )}

        {/* Upload area */}
        <div
          className={cn(
            'mb-4 rounded-lg border-2 border-dashed p-8 text-center cursor-pointer transition-all',
            isUploading
              ? 'border-cyan-500/50 bg-cyan-500/5'
              : 'border-navy-700 hover:border-cyan-500/30 hover:bg-navy-800/50',
          )}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileSelect}
            className="hidden"
          />
          {isUploading ? (
            <div>
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent" />
              <p className="mt-3 text-sm text-cyan-400">{uploadProgress}</p>
            </div>
          ) : (
            <>
              <Upload className="mx-auto h-8 w-8 text-polar-500" />
              <p className="mt-2 text-sm text-polar-300">
                Clique para selecionar ou arraste imagens aqui
              </p>
              <p className="mt-1 text-xs text-polar-500">
                PNG, JPG, WebP ou GIF — Máximo 5MB por arquivo
              </p>
            </>
          )}
        </div>

        {/* Options */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            id="gallery-title"
            placeholder="Título/Descrição (opcional)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Select
            id="gallery-category"
            options={categoryOptions}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <div className="flex gap-2">
            <form onSubmit={handleUrlAdd} className="flex flex-1 gap-2">
              <input
                id="gallery-url-input"
                placeholder="Ou cole URL da imagem"
                className="w-full rounded-lg border border-navy-700 bg-navy-900/50 px-3 py-2 text-sm text-white placeholder-polar-500 focus:border-cyan-500 focus:outline-none"
              />
              <Button type="submit" variant="secondary" size="sm" disabled={isUploading}>
                URL
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="mb-4 flex items-center gap-2">
        <FolderOpen size={16} className="text-polar-400" />
        <span className="text-sm text-polar-400">Filtrar:</span>
        {GALLERY_CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => setFilterCategory(cat.value)}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium transition-all',
              filterCategory === cat.value
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                : 'bg-navy-900 text-polar-400 border border-navy-800 hover:text-white',
            )}
          >
            {cat.label}
          </button>
        ))}
        <span className="ml-auto text-xs text-polar-500">
          {filteredImages.length} imagem(ns)
        </span>
      </div>

      {/* Image grid */}
      {filteredImages.length === 0 ? (
        <div className="rounded-xl border border-navy-800 bg-navy-900 p-12 text-center">
          <ImageIcon className="mx-auto h-10 w-10 text-polar-600" />
          <p className="mt-3 text-polar-400">Nenhuma imagem nesta categoria.</p>
          <p className="mt-1 text-xs text-polar-600">
            Use o upload acima para adicionar imagens.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filteredImages.map((img) => (
            <div key={img.id} className="group relative overflow-hidden rounded-lg border border-navy-800">
              <div
                className="aspect-square bg-cover bg-center"
                style={{ backgroundImage: `url(${img.url})` }}
              />
              {/* Overlay */}
              <div className="absolute inset-0 flex flex-col items-start justify-end bg-gradient-to-t from-black/80 via-transparent to-transparent p-2 opacity-0 transition-opacity group-hover:opacity-100">
                <span className="text-xs text-white truncate w-full">{img.title || 'Sem título'}</span>
                <span className="text-[10px] text-polar-400">{img.category}</span>
                <button
                  onClick={() => handleDelete(img.id)}
                  className="absolute top-2 right-2 rounded bg-red-500/80 p-1.5 text-white hover:bg-red-500"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
