import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess, requireAuth } from '@/lib/auth-helpers';
import {
  approveSocialMediaPost,
  rejectSocialMediaPost,
} from '@/lib/instagram-sync';

/**
 * GET /api/instagram/social-media-posts
 * Admin only: lista posts pendentes de aprovação
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth();

    if (!auth.authenticated || auth.user.role !== 'ADMIN') {
      return auth.response || apiError('Acesso negado', 401);
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'DRAFT';

    const posts = await prisma.socialMediaPost.findMany({
      where: { status: status as any },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return apiSuccess({ posts });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('GET /api/instagram/social-media-posts error:', errorMsg);
    return apiError(errorMsg, error instanceof Error && errorMsg.includes('Acesso') ? 401 : 500);
  }
}

/**
 * POST /api/instagram/social-media-posts
 * Admin only: cria novo post para publicar no Instagram
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();

    if (!auth.authenticated || auth.user.role !== 'ADMIN') {
      return auth.response || apiError('Acesso negado', 401);
    }

    const body = await request.json();
    const { type, contentId, title, description, imageUrl } = body;

    if (!type || !contentId || !title || !imageUrl) {
      return apiError('Campos obrigatórios: type, contentId, title, imageUrl', 400);
    }

    const post = await prisma.socialMediaPost.create({
      data: {
        type,
        contentId,
        title,
        description: description || null,
        imageUrl,
        status: 'DRAFT',
      },
    });

    return apiSuccess({ post, message: 'Post criado para aprovação' });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('POST /api/instagram/social-media-posts error:', errorMsg);
    return apiError(errorMsg, 500);
  }
}
