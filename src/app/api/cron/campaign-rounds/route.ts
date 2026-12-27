import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { logAudit, SYSTEM_ACTOR } from '@/lib/audit';
import { campaignEmails } from '@/lib/campaigns';

export const dynamic = 'force-dynamic';

/**
 * GET /api/cron/campaign-rounds  (Vercel Cron, 1x por dia — ver vercel.json)
 * Opção A: quando a rodada termina e o mestre não abriu a próxima, a campanha
 * fica aguardando e o mestre recebe UM lembrete por e-mail (por data de término).
 * Protegido por CRON_SECRET (a Vercel envia "Authorization: Bearer <CRON_SECRET>").
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return apiError('Não autorizado', 401);
  }

  try {
    const rounds = await prisma.campaignRound.findMany({
      where: {
        closedAt: null,
        reminderSentAt: null,
        endsAt: { lt: new Date() },
        campaign: { status: 'ACTIVE', published: true },
      },
      include: { campaign: { include: { leader: { select: { name: true, email: true } } } } },
      take: 100,
    });

    let sent = 0;
    for (const round of rounds) {
      const mail = await campaignEmails.roundEnded(
        round.campaign.leader.email,
        round.campaign.leader.name,
        round.campaign.title,
        round.campaign.id,
        round.number,
        round.endsAt!,
      );
      // Só marca como enviado se o e-mail saiu (sem SMTP, tenta de novo amanhã)
      if (!mail.success) continue;
      sent++;
      await prisma.campaignRound.update({ where: { id: round.id }, data: { reminderSentAt: new Date() } });
      await logAudit({
        actor: SYSTEM_ACTOR,
        action: 'CAMPAIGN_ROUND_REMINDER',
        entity: 'CampaignRound',
        entityId: round.id,
        campaignId: round.campaignId,
        summary: `Lembrete enviado a ${round.campaign.leader.name}: rodada ${round.number} terminou sem nova data`,
      });
    }

    return apiSuccess({ pending: rounds.length, sent });
  } catch (error) {
    console.error('GET /api/cron/campaign-rounds error:', error);
    return apiError('Erro no lembrete de rodadas', 500);
  }
}
