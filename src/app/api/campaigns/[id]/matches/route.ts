import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { requireMemberAuth } from '@/lib/member-auth';
import { revalidatePath } from 'next/cache';

/**
 * GET /api/campaigns/[id]/matches
 * Public: list matches (with pending confirmation status)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const matches = await prisma.campaignMatch.findMany({
      where: { campaignId: params.id },
      include: {
        player1: { select: { id: true, name: true } },
        player2: { select: { id: true, name: true } },
      },
      orderBy: { playedAt: 'desc' },
    });

    return apiSuccess({ matches });
  } catch (error) {
    console.error('GET /api/campaigns/[id]/matches error:', error);
    return apiError('Erro ao buscar partidas', 500);
  }
}

/**
 * POST /api/campaigns/[id]/matches
 * Member: register a match (needs opponent confirmation)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const memberAuth = await requireMemberAuth(request);
    if (!memberAuth.authenticated) {
      return apiError('Faça login para registrar partida', 401);
    }

    const body = await request.json();
    const { player1Id, player2Id, winnerId, player1Score, player2Score, notes } = body;

    if (!player1Id || !player2Id) {
      return apiError('Dois jogadores são obrigatórios', 400);
    }

    if (player1Id === player2Id) {
      return apiError('Não pode jogar contra si mesmo', 400);
    }

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id } });
    if (!campaign) return apiError('Campanha não encontrada', 404);
    if (campaign.status !== 'ACTIVE') return apiError('Campanha não está ativa', 400);

    // Verify both players are registered
    const [p1, p2] = await Promise.all([
      prisma.campaignPlayer.findUnique({
        where: { campaignId_memberId: { campaignId: params.id, memberId: player1Id } },
      }),
      prisma.campaignPlayer.findUnique({
        where: { campaignId_memberId: { campaignId: params.id, memberId: player2Id } },
      }),
    ]);

    if (!p1 || !p2) return apiError('Ambos jogadores devem estar registrados na campanha', 400);

    // Only a participant can register (player1 is who registers)
    if (memberAuth.member.id !== player1Id && memberAuth.member.id !== player2Id) {
      return apiError('Apenas participantes da partida podem registrar', 403);
    }

    // Create match as UNCONFIRMED
    const match = await prisma.campaignMatch.create({
      data: {
        campaignId: params.id,
        player1Id,
        player2Id,
        winnerId: winnerId || null,
        player1Score: player1Score ?? null,
        player2Score: player2Score ?? null,
        notes: notes || null,
        confirmed: false, // Needs opponent confirmation
      },
    });

    revalidatePath(`/campanhas/${campaign.slug}`);
    return apiSuccess({ match, message: 'Partida registrada! Aguardando confirmação do oponente.' }, 201);
  } catch (error) {
    console.error('POST /api/campaigns/[id]/matches error:', error);
    return apiError('Erro ao registrar partida', 500);
  }
}

/**
 * PATCH /api/campaigns/[id]/matches
 * Member: confirm or reject a match
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const memberAuth = await requireMemberAuth(request);
    if (!memberAuth.authenticated) {
      return apiError('Faça login', 401);
    }

    const body = await request.json();
    const { matchId, action } = body; // action: 'confirm' or 'reject'

    if (!matchId || !action) {
      return apiError('matchId e action são obrigatórios', 400);
    }

    const match = await prisma.campaignMatch.findUnique({ where: { id: matchId } });
    if (!match) return apiError('Partida não encontrada', 404);
    if (match.campaignId !== params.id) return apiError('Partida não pertence a esta campanha', 400);
    if (match.confirmed) return apiError('Partida já foi confirmada', 400);

    // Only the opponent (the one who didn't register) can confirm
    // player1 registered, player2 needs to confirm (or vice versa if player2 is the reporter)
    const isOpponent = memberAuth.member.id === match.player2Id || memberAuth.member.id === match.player1Id;
    // The person who registered is player1, opponent is player2 who needs to confirm
    // But either player who DIDN'T create the match should confirm
    // For simplicity: if you're player2, you confirm. If leader, can also confirm.
    const campaign = await prisma.campaign.findUnique({ where: { id: params.id } });
    const isLeader = campaign?.leaderId === memberAuth.member.id;

    if (memberAuth.member.id !== match.player2Id && !isLeader) {
      return apiError('Apenas o oponente ou o líder da campanha pode confirmar/rejeitar', 403);
    }

    if (action === 'reject') {
      await prisma.campaignMatch.delete({ where: { id: matchId } });
      revalidatePath(`/campanhas/${campaign?.slug}`);
      return apiSuccess({ message: 'Partida rejeitada e removida' });
    }

    if (action === 'confirm') {
      // Confirm the match
      await prisma.campaignMatch.update({
        where: { id: matchId },
        data: { confirmed: true, confirmedAt: new Date() },
      });

      // Now update player stats
      if (match.winnerId) {
        // Winner gets 3 points
        await prisma.campaignPlayer.update({
          where: { campaignId_memberId: { campaignId: params.id, memberId: match.winnerId } },
          data: { wins: { increment: 1 }, points: { increment: 3 } },
        });
        // Loser gets 0
        const loserId = match.winnerId === match.player1Id ? match.player2Id : match.player1Id;
        await prisma.campaignPlayer.update({
          where: { campaignId_memberId: { campaignId: params.id, memberId: loserId } },
          data: { losses: { increment: 1 } },
        });
      } else {
        // Draw - both get 1 point
        await prisma.campaignPlayer.update({
          where: { campaignId_memberId: { campaignId: params.id, memberId: match.player1Id } },
          data: { draws: { increment: 1 }, points: { increment: 1 } },
        });
        await prisma.campaignPlayer.update({
          where: { campaignId_memberId: { campaignId: params.id, memberId: match.player2Id } },
          data: { draws: { increment: 1 }, points: { increment: 1 } },
        });
      }

      // Update MMR (Elo rating) for both players
      const gameName = campaign?.game || 'Geral';
      const K = 32; // Elo K-factor

      // Get or create ratings
      const [r1, r2] = await Promise.all([
        prisma.memberGameRating.upsert({
          where: { memberId_game: { memberId: match.player1Id, game: gameName } },
          create: { memberId: match.player1Id, game: gameName, rating: 1000 },
          update: {},
        }),
        prisma.memberGameRating.upsert({
          where: { memberId_game: { memberId: match.player2Id, game: gameName } },
          create: { memberId: match.player2Id, game: gameName, rating: 1000 },
          update: {},
        }),
      ]);

      // Calculate expected scores
      const exp1 = 1 / (1 + Math.pow(10, (r2.rating - r1.rating) / 400));
      const exp2 = 1 / (1 + Math.pow(10, (r1.rating - r2.rating) / 400));

      // Actual scores
      let s1 = 0.5, s2 = 0.5; // draw
      if (match.winnerId === match.player1Id) { s1 = 1; s2 = 0; }
      else if (match.winnerId === match.player2Id) { s1 = 0; s2 = 1; }

      const newR1 = Math.round(r1.rating + K * (s1 - exp1));
      const newR2 = Math.round(r2.rating + K * (s2 - exp2));

      // Update ratings
      await Promise.all([
        prisma.memberGameRating.update({
          where: { memberId_game: { memberId: match.player1Id, game: gameName } },
          data: {
            rating: newR1,
            gamesPlayed: { increment: 1 },
            wins: match.winnerId === match.player1Id ? { increment: 1 } : undefined,
            losses: match.winnerId === match.player2Id ? { increment: 1 } : undefined,
            draws: !match.winnerId ? { increment: 1 } : undefined,
            lastPlayedAt: new Date(),
          },
        }),
        prisma.memberGameRating.update({
          where: { memberId_game: { memberId: match.player2Id, game: gameName } },
          data: {
            rating: newR2,
            gamesPlayed: { increment: 1 },
            wins: match.winnerId === match.player2Id ? { increment: 1 } : undefined,
            losses: match.winnerId === match.player1Id ? { increment: 1 } : undefined,
            draws: !match.winnerId ? { increment: 1 } : undefined,
            lastPlayedAt: new Date(),
          },
        }),
      ]);

      revalidatePath(`/campanhas/${campaign?.slug}`);
      return apiSuccess({ message: 'Partida confirmada! Pontos atualizados.' });
    }

    return apiError('Ação inválida', 400);
  } catch (error) {
    console.error('PATCH /api/campaigns/[id]/matches error:', error);
    return apiError('Erro ao processar', 500);
  }
}
