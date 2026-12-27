import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { getCurrentMember } from '@/lib/campaign-access';
import { campaignStage } from '@/lib/campaigns';

export const dynamic = 'force-dynamic';

/**
 * GET /api/member/campaigns
 * Área do membro: campanhas que ele mestra (todas as etapas), as que joga,
 * partidas aguardando a confirmação dele.
 */
export async function GET() {
  try {
    const member = await getCurrentMember();
    if (!member) return apiError('Não autorizado', 401);

    const [led, plays, pending] = await Promise.all([
      prisma.campaign.findMany({
        where: { leaderId: member.id },
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { players: { where: { approved: false } } } } },
      }),
      prisma.campaignPlayer.findMany({
        where: { memberId: member.id, campaign: { published: true, approvalStatus: 'APPROVED' } },
        orderBy: { joinedAt: 'desc' },
        include: {
          campaign: {
            select: {
              id: true,
              title: true,
              slug: true,
              game: true,
              status: true,
              players: { where: { approved: true }, select: { memberId: true, faction: true, member: { select: { name: true } } } },
            },
          },
        },
      }),
      prisma.campaignMatch.findMany({
        where: { player2Id: member.id, confirmed: false },
        orderBy: { playedAt: 'desc' },
        include: {
          player1: { select: { id: true, name: true } },
          campaign: { select: { id: true, title: true, slug: true } },
          round: { select: { number: true } },
        },
      }),
    ]);

    return apiSuccess({
      memberId: member.id,
      led: led.map((c) => ({
        id: c.id,
        title: c.title,
        slug: c.slug,
        type: c.type,
        game: c.game,
        status: c.status,
        stage: campaignStage(c),
        rejectionReason: c.rejectionReason,
        pendingPlayers: c._count.players,
      })),
      plays: plays.map((p) => ({
        campaignId: p.campaign.id,
        title: p.campaign.title,
        slug: p.campaign.slug,
        game: p.campaign.game,
        status: p.campaign.status,
        approved: p.approved,
        faction: p.faction,
        wins: p.wins,
        draws: p.draws,
        losses: p.losses,
        points: p.points,
        opponents: p.campaign.players
          .filter((o) => o.memberId !== member.id)
          .map((o) => ({ id: o.memberId, name: o.member.name, faction: o.faction })),
      })),
      pendingMatches: pending.map((m) => ({
        id: m.id,
        campaignId: m.campaign.id,
        campaignTitle: m.campaign.title,
        opponent: m.player1.name,
        winnerId: m.winnerId,
        player1Id: m.player1Id,
        player1Score: m.player1Score,
        player2Score: m.player2Score,
        notes: m.notes,
        round: m.round?.number ?? null,
        playedAt: m.playedAt,
      })),
    });
  } catch (error) {
    console.error('GET /api/member/campaigns error:', error);
    return apiError('Erro ao carregar suas campanhas', 500);
  }
}
