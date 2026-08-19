import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { createPostSchema } from '@/lib/validators/post';
import { slugify } from '@/lib/utils';
import { revalidatePath } from 'next/cache';

/**
 * GET /api/posts
 * Public: list published posts (or all for admin with ?all=true)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all') === 'true';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const tag = searchParams.get('tag');

    const skip = (page - 1) * limit;

    const where: any = {};
    if (!all) {
      where.published = true;
    }
    if (tag) {
      where.tags = { has: tag };
    }
    const category = searchParams.get('category');
    if (category) {
      where.category = category;
    }

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
        include: { author: { select: { name: true } } },
      }),
      prisma.post.count({ where }),
    ]);

    return apiSuccess({
      posts,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('GET /api/posts error:', error);
    return apiError('Erro ao buscar notícias', 500);
  }
}

/**
 * POST /api/posts
 * Admin only: create a new post
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();
    const validation = createPostSchema.safeParse(body);

    if (!validation.success) {
      return apiError(validation.error.errors[0]?.message || 'Dados inválidos', 400);
    }

    const data = validation.data;

    let slug = slugify(data.title);
    const existingSlug = await prisma.post.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }

    // Auto-generate excerpt if not provided
    const excerpt = data.excerpt || data.content.replace(/<[^>]*>/g, '').slice(0, 200);

    const post = await prisma.post.create({
      data: {
        title: data.title,
        slug,
        content: data.content,
        excerpt,
        coverImage: data.coverImage || null,
        category: data.category,
        tags: data.tags,
        published: data.published,
        featured: data.featured,
        sortOrder: data.sortOrder || 0,
        authorId: auth.user.id,
      },
    });

    revalidatePath('/admin/noticias');
    revalidatePath('/noticias');
    revalidatePath('/wargames');
    revalidatePath('/pintura');
    return apiSuccess(post, 201);
  } catch (error) {
    console.error('POST /api/posts error:', error);
    return apiError('Erro ao criar notícia', 500);
  }
}
