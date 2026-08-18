import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { requireMemberAuth } from '@/lib/member-auth';

/**
 * GET /api/member/pending-matches
 * Member: get matches that need my confirmation (I'm player2 and not confirmed)
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requireMemberAuth(request);
    if (!auth.authenticated) return apiError('Não autorizado', 401);

    const pendingMatches = await prisma.campaignMatch.findMany({
      where: {
        player2Id: auth.member.id,
        confirmed: false,
      },
      include: {
        player1: { select: { id: true, name: true } },
        player2: { select: { id: true, name: true } },
        campaign: { select: { id: true, title: true, slug: true, game: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return apiSuccess({ pendingMatches });
  } catch (error) {
    console.error('GET /api/member/pending-matches error:', error);
    return apiError('Erro ao buscar partidas pendentes', 500);
  }
}
