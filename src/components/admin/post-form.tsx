'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, Textarea } from '@/components/ui';
import { Save, ArrowLeft, X, Upload, Trash2 } from 'lucide-react';
import Link from 'next/link';

interface PostFormData {
  title: string;
  content: string;
  excerpt: string;
  coverImage: string;
  category: string;
  tags: string[];
  published: boolean;
  featured: boolean;
  sortOrder: number;
}

interface PostFormProps {
  initialData?: Partial<PostFormData> & { id?: string };
  isEditing?: boolean;
}

export function PostForm({ initialData, isEditing = false }: PostFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [form, setForm] = useState<PostFormData>({
    title: initialData?.title || '',
    content: initialData?.content || '',
    excerpt: initialData?.excerpt || '',
    coverImage: initialData?.coverImage || '',
    category: initialData?.category || 'NOTICIAS',
    tags: initialData?.tags || [],
    published: initialData?.published ?? false,
    featured: initialData?.featured ?? false,
    sortOrder: (initialData as any)?.sortOrder ?? 0,
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !form.tags.includes(tag)) {
      setForm((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setForm((prev) => ({ ...prev, tags: prev.tags.filter((t) => t !== tagToRemove) }));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadProgress(0);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'noticias');

      const xhr = new XMLHttpRequest();
      
      // Track upload progress
      xhr.upload.addEventListener('progress', (evt) => {
        if (evt.lengthComputable) {
          const progress = Math.round((evt.loaded / evt.total) * 100);
          setUploadProgress(progress);
        }
      });

      xhr.addEventListener('load', async () => {
        if (xhr.status === 200) {
          const data = JSON.parse(xhr.responseText);
          if (data.url) {
            setForm((prev) => ({
              ...prev,
              coverImage: data.url,
            }));
            setUploadProgress(0);
          }
        } else {
          const data = JSON.parse(xhr.responseText);
          setError(data.error || 'Erro ao fazer upload');
        }
        setIsUploading(false);
      });

      xhr.addEventListener('error', () => {
        setError('Erro na conexão durante upload');
        setIsUploading(false);
      });

      xhr.open('POST', '/api/upload');
      xhr.send(formData);
    } catch (err: any) {
      setError(err.message || 'Erro ao fazer upload');
      setIsUploading(false);
    }
  };

  const clearImage = () => {
    setForm((prev) => ({
      ...prev,
      coverImage: '',
    }));
    setUploadProgress(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const payload = {
        title: form.title,
        content: form.content,
        excerpt: form.excerpt || undefined,
        coverImage: form.coverImage || undefined,
        category: form.category,
        tags: form.tags,
        published: form.published,
        featured: form.featured,
        sortOrder: form.sortOrder,
      };

      const url = isEditing ? `/api/posts/${initialData?.id}` : '/api/posts';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Erro ao salvar notícia');
      }

      router.push('/admin/noticias');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar notícia');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main content - 2 cols */}
        <div className="space-y-4 lg:col-span-2">
          <Input
            id="title"
            name="title"
            label="Título *"
            placeholder="Título do post"
            value={form.title}
            onChange={handleChange}
            required
          />

          {/* Category selector */}
          <div>
            <label htmlFor="category" className="mb-1.5 block text-sm font-medium text-polar-300">
              Categoria *
            </label>
            <select
              id="category"
              name="category"
              value={form.category}
              onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              className="w-full rounded-lg border border-navy-700 bg-navy-900 px-4 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            >
              <option value="NOTICIAS">Notícias</option>
              <option value="WARGAMES">Wargames</option>
              <option value="PINTURA">Pintura</option>
            </select>
          </div>

          <Textarea
            id="content"
            name="content"
            label="Conteúdo * (suporta HTML)"
            placeholder="Escreva o conteúdo da notícia. Pode usar tags HTML para formatação."
            value={form.content}
            onChange={handleChange}
            required
            className="min-h-[300px] font-mono text-sm"
          />

          <Textarea
            id="excerpt"
            name="excerpt"
            label="Resumo (opcional)"
            placeholder="Breve descrição para a listagem. Se vazio, será gerado automaticamente."
            value={form.excerpt}
            onChange={handleChange}
            className="min-h-[80px]"
          />
        </div>

        {/* Sidebar - 1 col */}
        <div className="space-y-4">
          <Input
            id="coverImage"
            name="coverImage"
            label="Imagem de Capa"
            placeholder="https://..."
            value={form.coverImage}
            onChange={handleChange}
            helperText="Cole a URL ou faça upload de arquivo"
          />

          {/* Image Upload Section */}
          <div className="rounded-lg border border-navy-700 bg-navy-900/50 p-4">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-navy-600 px-4 py-6 transition-colors hover:border-cyan-400 hover:bg-navy-800/50">
              <Upload className="h-5 w-5 text-cyan-400" />
              <span className="text-xs text-polar-300 text-center">
                {isUploading ? `Enviando ${uploadProgress}%...` : 'Clique para upload'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileUpload}
                disabled={isUploading}
                className="hidden"
              />
            </label>

            {/* Image Preview */}
            {form.coverImage && (
              <div className="mt-4 space-y-3">
                <div className="relative h-32 overflow-hidden rounded-lg">
                  <img
                    src={form.coverImage}
                    alt="Preview"
                    className="h-full w-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={clearImage}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-500/10 py-2 text-xs text-red-400 transition-colors hover:bg-red-500/20"
                >
                  <Trash2 className="h-3 w-3" />
                  Remover
                </button>
              </div>
            )}
          </div>

          {/* Tags */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-polar-200">
              Tags
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="Adicionar tag..."
                className="w-full rounded-lg border border-navy-700 bg-navy-900/50 px-3 py-2 text-sm text-white placeholder-polar-500 focus:border-cyan-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={addTag}
                className="rounded-lg border border-navy-700 px-3 py-2 text-sm text-polar-300 hover:border-cyan-500/30 hover:text-white"
              >
                +
              </button>
            </div>
            {form.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {form.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-cyan-500/10 px-2.5 py-0.5 text-xs text-cyan-400 border border-cyan-500/20"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="hover:text-red-400"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Checkboxes */}
          <div className="space-y-3 rounded-lg border border-navy-800 bg-navy-900/30 p-4">
            <Input
              id="sortOrder"
              name="sortOrder"
              type="number"
              label="Ordem de exibição"
              value={String(form.sortOrder)}
              onChange={(e) => setForm((prev) => ({ ...prev, sortOrder: parseInt(e.target.value) || 0 }))}
              helperText="Menor número aparece primeiro (0 = primeiro)"
            />
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="published"
                checked={form.published}
                onChange={handleChange}
                className="h-4 w-4 rounded border-navy-700 bg-navy-900 text-cyan-500 focus:ring-cyan-500"
              />
              <span className="text-sm text-polar-200">Publicar notícia</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="featured"
                checked={form.featured}
                onChange={handleChange}
                className="h-4 w-4 rounded border-navy-700 bg-navy-900 text-cyan-500 focus:ring-cyan-500"
              />
              <span className="text-sm text-polar-200">Destacar na home</span>
            </label>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 border-t border-navy-800 pt-6">
        <Button type="submit" isLoading={isLoading} leftIcon={<Save size={16} />}>
          {isEditing ? 'Salvar Alterações' : 'Publicar Notícia'}
        </Button>
        <Link href="/admin/noticias">
          <Button type="button" variant="ghost" leftIcon={<ArrowLeft size={16} />}>
            Voltar
          </Button>
        </Link>
      </div>
    </form>
  );
}
