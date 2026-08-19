'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, Search, Pencil, Trash2, Eye, EyeOff } from 'lucide-react';
import { Button, Badge, Input } from '@/components/ui';
import { useRouter } from 'next/navigation';

interface Post {
  id: string;
  title: string;
  slug: string;
  category: string;
  tags: string[];
  published: boolean;
  featured: boolean;
  sortOrder: number;
  createdAt: string;
  author: { name: string };
}

const CATEGORY_LABELS: Record<string, string> = {
  NOTICIAS: 'Notícias',
  WARGAMES: 'Wargames',
  PINTURA: 'Pintura',
};

const CATEGORY_COLORS: Record<string, string> = {
  NOTICIAS: 'bg-blue-500/10 text-blue-400',
  WARGAMES: 'bg-emerald-500/10 text-emerald-400',
  PINTURA: 'bg-purple-500/10 text-purple-400',
};

export default function AdminNoticiasPage() {
  const router = useRouter();
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');

  const loadPosts = async () => {
    try {
      const res = await fetch('/api/posts?all=true&limit=100');
      const data = await res.json();
      setPosts(data.posts || []);
    } catch {}
    setIsLoading(false);
  };

  useEffect(() => { loadPosts(); }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir este post?')) return;
    await fetch(`/api/posts/${id}`, { method: 'DELETE' });
    loadPosts();
  };

  const togglePublish = async (post: Post) => {
    await fetch(`/api/posts/${post.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ published: !post.published }),
    });
    loadPosts();
  };

  // Filter posts
  const filtered = posts.filter((p) => {
    if (filterCategory !== 'ALL' && p.category !== filterCategory) return false;
    if (search) {
      const q = search.toLowerCase();
      return p.title.toLowerCase().includes(q) || p.tags.some(t => t.toLowerCase().includes(q));
    }
    return true;
  });

  // Group by category
  const grouped = filterCategory === 'ALL'
    ? {
        WARGAMES: filtered.filter(p => p.category === 'WARGAMES'),
        PINTURA: filtered.filter(p => p.category === 'PINTURA'),
        NOTICIAS: filtered.filter(p => p.category === 'NOTICIAS'),
      }
    : { [filterCategory]: filtered };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('pt-BR');

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Posts & Conteúdo</h1>
          <p className="mt-1 text-sm text-polar-400">{posts.length} posts ({posts.filter(p => p.published).length} publicados)</p>
        </div>
        <Link href="/admin/noticias/nova">
          <Button leftIcon={<Plus size={16} />}>Novo Post</Button>
        </Link>
      </div>

      {/* Search + Filter */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-polar-500" />
          <input
            placeholder="Buscar por título ou tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-navy-700 bg-navy-900 pl-10 pr-4 py-2.5 text-sm text-white placeholder-polar-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>
        <div className="flex gap-2">
          {['ALL', 'NOTICIAS', 'WARGAMES', 'PINTURA'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                filterCategory === cat
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                  : 'bg-navy-900 text-polar-400 border border-navy-800 hover:text-white'
              }`}
            >
              {cat === 'ALL' ? 'Todos' : CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <p className="text-polar-400">Carregando...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-navy-800 bg-navy-900/30 p-12 text-center">
          <p className="text-polar-400">Nenhum post encontrado</p>
          <Link href="/admin/noticias/nova" className="mt-4 inline-block">
            <Button variant="outline" leftIcon={<Plus size={16} />}>Criar primeiro post</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([cat, catPosts]) => {
            if (!catPosts || catPosts.length === 0) return null;
            return (
              <div key={cat}>
                {filterCategory === 'ALL' && (
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-polar-300">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${CATEGORY_COLORS[cat] || ''}`}>
                      {CATEGORY_LABELS[cat] || cat}
                    </span>
                    <span className="text-polar-500">({catPosts.length})</span>
                  </h2>
                )}
                <div className="overflow-hidden rounded-xl border border-navy-800">
                  <table className="w-full text-left">
                    <thead className="bg-navy-900/80">
                      <tr>
                        <th className="px-4 py-2.5 text-xs font-medium uppercase text-polar-400 w-8">#</th>
                        <th className="px-4 py-2.5 text-xs font-medium uppercase text-polar-400">Título</th>
                        <th className="px-4 py-2.5 text-xs font-medium uppercase text-polar-400">Status</th>
                        <th className="px-4 py-2.5 text-xs font-medium uppercase text-polar-400">Data</th>
                        <th className="px-4 py-2.5 text-xs font-medium uppercase text-polar-400">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-800">
                      {catPosts.map((post) => (
                        <tr key={post.id} className="bg-navy-900/30 hover:bg-navy-900/60">
                          <td className="px-4 py-2.5 text-xs text-polar-500">{post.sortOrder}</td>
                          <td className="px-4 py-2.5">
                            <p className="text-sm font-medium text-white">{post.title}</p>
                            {post.tags.length > 0 && (
                              <div className="mt-0.5 flex gap-1">
                                {post.tags.slice(0, 3).map(tag => (
                                  <span key={tag} className="text-xs text-polar-500">#{tag}</span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-2.5">
                            {post.published ? <Badge variant="success">Publicado</Badge> : <Badge variant="warning">Rascunho</Badge>}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-polar-400">{formatDate(post.createdAt)}</td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-1">
                              <button onClick={() => togglePublish(post)} className="rounded-lg p-1.5 text-polar-400 hover:text-white" title={post.published ? 'Despublicar' : 'Publicar'}>
                                {post.published ? <EyeOff size={14} /> : <Eye size={14} />}
                              </button>
                              <Link href={`/admin/noticias/${post.id}`} className="rounded-lg p-1.5 text-polar-400 hover:text-white" title="Editar">
                                <Pencil size={14} />
                              </Link>
                              <button onClick={() => handleDelete(post.id)} className="rounded-lg p-1.5 text-polar-400 hover:text-red-400" title="Excluir">
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
