import Link from 'next/link';
import { Plus } from 'lucide-react';
import { prisma } from '@/lib/db';
import { Button, Badge } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { PostActions } from '@/components/admin/post-actions';

async function getPosts() {
  try {
    const posts = await prisma.post.findMany({
      orderBy: { createdAt: 'desc' },
      include: { author: { select: { name: true } } },
    });
    return posts;
  } catch {
    return [];
  }
}

export default async function AdminNoticiasPage() {
  const posts = await getPosts();

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Notícias</h1>
          <p className="mt-1 text-sm text-polar-400">
            Gerencie as notícias e avisos
          </p>
        </div>
        <Link href="/admin/noticias/nova">
          <Button leftIcon={<Plus size={16} />}>Nova Notícia</Button>
        </Link>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-xl border border-navy-800 bg-navy-900 p-12 text-center">
          <p className="text-polar-400">Nenhuma notícia publicada ainda.</p>
          <Link href="/admin/noticias/nova" className="mt-4 inline-block">
            <Button variant="outline" leftIcon={<Plus size={16} />}>
              Criar primeira notícia
            </Button>
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-navy-800">
          <table className="w-full text-left">
            <thead className="bg-navy-900/80">
              <tr>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Título</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Autor</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Data</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Status</th>
                <th className="px-4 py-3 text-xs font-medium uppercase text-polar-400">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {posts.map((post) => (
                <tr key={post.id} className="bg-navy-900/30 hover:bg-navy-900/60">
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-white">{post.title}</p>
                    <div className="mt-1 flex gap-1">
                      {post.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="text-xs text-polar-500">#{tag}</span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-polar-300">{post.author.name}</td>
                  <td className="px-4 py-3 text-sm text-polar-300">{formatDate(post.createdAt)}</td>
                  <td className="px-4 py-3">
                    {post.published ? (
                      <Badge variant="success">Publicado</Badge>
                    ) : (
                      <Badge variant="warning">Rascunho</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <PostActions postId={post.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
