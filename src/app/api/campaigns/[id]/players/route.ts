import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { requireMemberAuth } from '@/lib/member-auth';
import { revalidatePath } from 'next/cache';

/**
 * POST /api/campaigns/[id]/players
 * Member: register to a campaign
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

    const player = await prisma.campaignPlayer.create({
      data: {
        campaignId: params.id,
        memberId: memberAuth.member.id,
        faction: faction || null,
      },
    });

    revalidatePath(`/campanhas/${campaign.slug}`);
    return apiSuccess({ player, message: 'Registrado com sucesso!' }, 201);
  } catch (error) {
    console.error('POST /api/campaigns/[id]/players error:', error);
    return apiError('Erro ao registrar', 500);
  }
}
