import { NextRequest } from 'next/server';
import { apiError, apiSuccess, requireAuth } from '@/lib/auth-helpers';
import {
  approveSocialMediaPost,
  rejectSocialMediaPost,
} from '@/lib/instagram-sync';
import { prisma } from '@/lib/db';

interface RouteParams {
  params: {
    id: string;
  };
}

/**
 * GET /api/instagram/social-media-posts/[id]
 * Admin only: obtém detalhes do post
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const auth = await requireAuth();

    if (!auth.authenticated || auth.user.role !== 'ADMIN') {
      return auth.response || apiError('Acesso negado', 401);
    }

    const post = await prisma.socialMediaPost.findUnique({
      where: { id: params.id },
    });

    if (!post) {
      return apiError('Post não encontrado', 404);
    }

    return apiSuccess({ post });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('GET /api/instagram/social-media-posts/[id] error:', errorMsg);
    return apiError(errorMsg, error instanceof Error && errorMsg.includes('Acesso') ? 401 : 500);
  }
}

/**
 * PATCH /api/instagram/social-media-posts/[id]
 * Admin only: aprova ou rejeita um post
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const auth = await requireAuth();

    if (!auth.authenticated || auth.user.role !== 'ADMIN') {
      return auth.response || apiError('Acesso negado', 401);
    }

    const body = await request.json();
    const { action } = body; // 'approve' ou 'reject'

    if (action === 'approve') {
      const result = await approveSocialMediaPost(params.id);
      if (!result.success) {
        return apiError(result.message || 'Erro ao aprovar', 500);
      }
      return apiSuccess({
        message: 'Post aprovado e publicado no Instagram',
        instagramPostId: result.instagramPostId,
      });
    } else if (action === 'reject') {
      const result = await rejectSocialMediaPost(params.id, body.reason);
      if (!result.success) {
        return apiError(result.message || 'Erro ao rejeitar', 500);
      }
      return apiSuccess({ message: 'Post rejeitado' });
    } else {
      return apiError('Action inválida. Use "approve" ou "reject"', 400);
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('PATCH /api/instagram/social-media-posts/[id] error:', errorMsg);
    return apiError(errorMsg, 500);
  }
}

/**
 * DELETE /api/instagram/social-media-posts/[id]
 * Admin only: deleta um post
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const auth = await requireAuth();

    if (!auth.authenticated || auth.user.role !== 'ADMIN') {
      return auth.response || apiError('Acesso negado', 401);
    }

    const post = await prisma.socialMediaPost.findUnique({
      where: { id: params.id },
    });

    if (!post) {
      return apiError('Post não encontrado', 404);
    }

    if (post.status !== 'DRAFT') {
      return apiError(
        `Não é possível deletar post com status: ${post.status}`,
        400,
      );
    }

    await prisma.socialMediaPost.delete({
      where: { id: params.id },
    });

    return apiSuccess({ message: 'Post deletado' });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('DELETE /api/instagram/social-media-posts/[id] error:', errorMsg);
    return apiError(errorMsg, 500);
  }
}
