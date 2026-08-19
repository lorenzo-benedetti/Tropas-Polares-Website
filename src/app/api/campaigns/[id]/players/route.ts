import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess, requireAuth } from '@/lib/auth-helpers';
import { requireMemberAuth } from '@/lib/member-auth';
import { revalidatePath } from 'next/cache';

/**
 * POST /api/campaigns/[id]/players
 * Member: register to a campaign (needs leader/admin approval)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const memberAuth = await requireMemberAuth(request);
    if (!memberAuth.authenticated) {
      return apiError('Faça login para se registrar', 401);
    }

    const body = await request.json();
    const { faction } = body;

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id } });
    if (!campaign) return apiError('Campanha não encontrada', 404);
    if (!campaign.published) return apiError('Campanha não está disponível', 400);

    // Check if already registered
    const existing = await prisma.campaignPlayer.findUnique({
      where: { campaignId_memberId: { campaignId: params.id, memberId: memberAuth.member.id } },
    });
    if (existing) return apiError('Você já está registrado nesta campanha', 400);

    // Auto-approve if member is the leader
    const isLeader = campaign.leaderId === memberAuth.member.id;

    const player = await prisma.campaignPlayer.create({
      data: {
        campaignId: params.id,
        memberId: memberAuth.member.id,
        faction: faction || null,
        approved: isLeader,
      },
    });

    revalidatePath(`/campanhas/${campaign.slug}`);
    return apiSuccess({ player, message: isLeader ? 'Registrado!' : 'Registrado! Aguardando aprovação do líder.' }, 201);
  } catch (error) {
    console.error('POST /api/campaigns/[id]/players error:', error);
    return apiError('Erro ao registrar', 500);
  }
}

/**
 * PATCH /api/campaigns/[id]/players
 * Leader or Admin: approve/reject a player registration
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { memberId, action } = body;

    if (!memberId || !action) {
      return apiError('memberId e action são obrigatórios', 400);
    }

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id } });
    if (!campaign) return apiError('Campanha não encontrada', 404);

    // Check authorization: leader (via cookie) or admin (via NextAuth)
    let authorized = false;

    // Try member auth (leader of this campaign OR any leader role)
    const memberAuth = await requireMemberAuth(request);
    if (memberAuth.authenticated) {
      if (campaign.leaderId === memberAuth.member.id) {
        authorized = true;
      }
      // Also allow any member with LIDER_CAMPANHA role to manage campaigns they participate in
      if (memberAuth.member.role === 'LIDER_CAMPANHA') {
        authorized = true;
      }
    }

    // Try admin auth
    if (!authorized) {
      const adminAuth = await requireAuth();
      if (adminAuth.authenticated) {
        authorized = true;
      }
    }

    if (!authorized) {
      return apiError('Apenas o líder ou admin pode aprovar/rejeitar jogadores', 403);
    }

    if (action === 'reject') {
      await prisma.campaignPlayer.delete({
        where: { campaignId_memberId: { campaignId: params.id, memberId } },
      });
      revalidatePath(`/campanhas/${campaign.slug}`);
      return apiSuccess({ message: 'Jogador rejeitado e removido' });
    }

    if (action === 'approve') {
      const updated = await prisma.campaignPlayer.update({
        where: { campaignId_memberId: { campaignId: params.id, memberId } },
        data: { approved: true },
      });
      console.log('Player approved:', updated);
      revalidatePath(`/campanhas/${campaign.slug}`);
      return apiSuccess({ message: 'Jogador aprovado!', updated });
    }

    return apiError('Ação inválida. Use "approve" ou "reject"', 400);
  } catch (error) {
    console.error('PATCH /api/campaigns/[id]/players error:', error);
    return apiError('Erro ao processar', 500);
  }
}
