import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { updatePostSchema } from '@/lib/validators/post';
import { slugify } from '@/lib/utils';
import { revalidatePath } from 'next/cache';

/**
 * GET /api/posts/[id]
 * Public: get post by id or slug
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const post = await prisma.post.findFirst({
      where: {
        OR: [{ id: params.id }, { slug: params.id }],
      },
      include: { author: { select: { name: true } } },
    });

    if (!post) {
      return apiError('Notícia não encontrada', 404);
    }

    return apiSuccess(post);
  } catch (error) {
    console.error('GET /api/posts/[id] error:', error);
    return apiError('Erro ao buscar notícia', 500);
  }
}

/**
 * PUT /api/posts/[id]
 * Admin only: update post
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();
    const validation = updatePostSchema.safeParse(body);

    if (!validation.success) {
      return apiError(validation.error.errors[0]?.message || 'Dados inválidos', 400);
    }

    const data = validation.data;

    const existing = await prisma.post.findUnique({ where: { id: params.id } });
    if (!existing) {
      return apiError('Notícia não encontrada', 404);
    }

    let slug = existing.slug;
    if (data.title && data.title !== existing.title) {
      slug = slugify(data.title);
      const slugExists = await prisma.post.findFirst({
        where: { slug, id: { not: params.id } },
      });
      if (slugExists) {
        slug = `${slug}-${Date.now().toString(36)}`;
      }
    }

    const post = await prisma.post.update({
      where: { id: params.id },
      data: {
        ...(data.title && { title: data.title, slug }),
        ...(data.content !== undefined && { content: data.content }),
        ...(data.excerpt !== undefined && { excerpt: data.excerpt }),
        ...(data.coverImage !== undefined && { coverImage: data.coverImage || null }),
        ...(data.tags && { tags: data.tags }),
        ...(data.published !== undefined && { published: data.published }),
        ...(data.featured !== undefined && { featured: data.featured }),
        ...(data.category && { category: data.category }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
      },
    });

    revalidatePath('/admin/noticias');
    revalidatePath('/noticias');
    revalidatePath('/wargames');
    revalidatePath('/pintura');
    return apiSuccess(post);
  } catch (error) {
    console.error('PUT /api/posts/[id] error:', error);
    return apiError('Erro ao atualizar notícia', 500);
  }
}

/**
 * DELETE /api/posts/[id]
 * Admin only: delete post
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const existing = await prisma.post.findUnique({ where: { id: params.id } });
    if (!existing) {
      return apiError('Notícia não encontrada', 404);
    }

    await prisma.post.delete({ where: { id: params.id } });

    revalidatePath('/admin/noticias');
    revalidatePath('/noticias');
    revalidatePath('/wargames');
    revalidatePath('/pintura');
    return apiSuccess({ message: 'Notícia excluída com sucesso' });
  } catch (error) {
    console.error('DELETE /api/posts/[id] error:', error);
    return apiError('Erro ao excluir notícia', 500);
  }
}
