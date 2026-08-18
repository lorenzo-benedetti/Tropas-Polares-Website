import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { requireMemberAuth } from '@/lib/member-auth';
import { revalidatePath } from 'next/cache';

/**
 * GET /api/campaigns/[id]
 * Public: get campaign details with leaderboard
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const campaign = await prisma.campaign.findUnique({
      where: { id: params.id },
      include: {
        leader: { select: { id: true, name: true, email: true } },
        players: {
          include: { member: { select: { id: true, name: true } } },
          orderBy: { points: 'desc' },
        },
        matches: {
          include: {
            player1: { select: { id: true, name: true } },
            player2: { select: { id: true, name: true } },
          },
          orderBy: { playedAt: 'desc' },
        },
      },
    });

    if (!campaign) return apiError('Campanha não encontrada', 404);

    return apiSuccess({ campaign });
  } catch (error) {
    console.error('GET /api/campaigns/[id] error:', error);
    return apiError('Erro ao buscar campanha', 500);
  }
}

/**
 * PATCH /api/campaigns/[id]
 * Admin or Leader: update campaign
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();

    // Check admin auth
    const adminAuth = await requireAuth();
    if (adminAuth.authenticated) {
      const campaign = await prisma.campaign.update({
        where: { id: params.id },
        data: body,
      });
      revalidatePath('/campanhas');
      revalidatePath(`/campanhas/${campaign.slug}`);
      return apiSuccess({ campaign });
    }

    // Check member auth (leader only)
    const memberAuth = await requireMemberAuth(request);
    if (!memberAuth.authenticated) return apiError('Não autorizado', 401);

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id } });
    if (!campaign) return apiError('Campanha não encontrada', 404);
    if (campaign.leaderId !== memberAuth.member.id) {
      return apiError('Apenas o líder pode editar esta campanha', 403);
    }

    // Leader can only update certain fields
    const allowedFields = ['description', 'rules', 'lore', 'coverImage', 'status'];
    const updateData: any = {};
    for (const key of allowedFields) {
      if (body[key] !== undefined) updateData[key] = body[key];
    }

    const updated = await prisma.campaign.update({
      where: { id: params.id },
      data: updateData,
    });

    revalidatePath('/campanhas');
    revalidatePath(`/campanhas/${updated.slug}`);
    return apiSuccess({ campaign: updated });
  } catch (error) {
    console.error('PATCH /api/campaigns/[id] error:', error);
    return apiError('Erro ao atualizar campanha', 500);
  }
}


/**
 * DELETE /api/campaigns/[id]
 * Admin or campaign leader: delete campaign and all related data
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check admin auth first
    const adminAuth = await requireAuth();
    if (adminAuth.authenticated) {
      await prisma.campaign.delete({ where: { id: params.id } });
      revalidatePath('/campanhas');
      revalidatePath('/admin/campanhas');
      return apiSuccess({ message: 'Campanha removida' });
    }

    // Check member auth (leader can delete own campaign)
    const memberAuth = await requireMemberAuth(request);
    if (!memberAuth.authenticated) return apiError('Não autorizado', 401);

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id } });
    if (!campaign) return apiError('Campanha não encontrada', 404);
    if (campaign.leaderId !== memberAuth.member.id) {
      return apiError('Apenas o líder ou admin pode deletar esta campanha', 403);
    }

    await prisma.campaign.delete({ where: { id: params.id } });
    revalidatePath('/campanhas');
    return apiSuccess({ message: 'Campanha removida' });
  } catch (error) {
    console.error('DELETE /api/campaigns/[id] error:', error);
    return apiError('Erro ao remover campanha', 500);
  }
}
