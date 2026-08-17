'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, Textarea } from '@/components/ui';
import { Save, ArrowLeft, X } from 'lucide-react';
import Link from 'next/link';

interface PostFormData {
  title: string;
  content: string;
  excerpt: string;
  coverImage: string;
  tags: string[];
  published: boolean;
  featured: boolean;
}

interface PostFormProps {
  initialData?: Partial<PostFormData> & { id?: string };
  isEditing?: boolean;
}

export function PostForm({ initialData, isEditing = false }: PostFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [form, setForm] = useState<PostFormData>({
    title: initialData?.title || '',
    content: initialData?.content || '',
    excerpt: initialData?.excerpt || '',
    coverImage: initialData?.coverImage || '',
    tags: initialData?.tags || [],
    published: initialData?.published ?? false,
    featured: initialData?.featured ?? false,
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
        tags: form.tags,
        published: form.published,
        featured: form.featured,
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
            placeholder="Título da notícia"
            value={form.title}
            onChange={handleChange}
            required
          />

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
            label="URL da Imagem de Capa"
            placeholder="https://..."
            value={form.coverImage}
            onChange={handleChange}
          />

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
