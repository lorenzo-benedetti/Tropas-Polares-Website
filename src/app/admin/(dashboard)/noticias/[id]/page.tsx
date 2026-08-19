import { prisma } from '@/lib/db';
import { notFound } from 'next/navigation';
import { PostForm } from '@/components/admin/post-form';

async function getPost(id: string) {
  try {
    return await prisma.post.findUnique({ where: { id } });
  } catch {
    return null;
  }
}

export default async function AdminEditNoticiaPage({
  params,
}: {
  params: { id: string };
}) {
  const post = await getPost(params.id);

  if (!post) {
    notFound();
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Editar Notícia</h1>
        <p className="mt-1 text-sm text-polar-400">{post.title}</p>
      </div>
      <div className="rounded-xl border border-navy-800 bg-navy-900/50 p-6">
        <PostForm
          initialData={{
            id: post.id,
            title: post.title,
            content: post.content,
            excerpt: post.excerpt || '',
            coverImage: post.coverImage || '',
            category: post.category,
            tags: post.tags,
            published: post.published,
            featured: post.featured,
            sortOrder: post.sortOrder,
          }}
          isEditing
        />
      </div>
    </div>
  );
}
