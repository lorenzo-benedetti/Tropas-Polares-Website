import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { logAudit } from '@/lib/audit';
import { requireCampaignManager } from '@/lib/campaign-access';
import { campaignEmails, getOpenRound, playerEmails } from '@/lib/campaigns';
import { formatBrt } from '@/lib/event-registration';

export const dynamic = 'force-dynamic';

const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const date = (v: unknown) => (typeof v === 'string' && !isNaN(Date.parse(v)) ? new Date(v) : null);

/**
 * POST /api/campaigns/[id]/rounds — mestre/admin
 * { action: 'next', endsAt, title?, description?, notify? }
 *    Encerra a rodada atual (se houver) e abre a próxima com a nova data de término.
 *    A primeira rodada coloca a campanha "Em andamento".
 * { action: 'activate' }  Inicia sem rodadas (ligas corridas).
 * { action: 'finish', notify? }  Encerra a rodada atual e a campanha.
 */
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const manager = await requireCampaignManager(params.id);
    if (!manager.ok) return manager.response;

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const campaign = await prisma.campaign.findUnique({ where: { id: params.id } });
    if (!campaign) return apiError('Campanha não encontrada', 404);
    if (!campaign.published && !manager.isAdmin) return apiError('A campanha precisa estar publicada.', 400);
    if (campaign.status === 'FINISHED' && !manager.isAdmin) return apiError('A campanha já foi encerrada.', 400);

    const notify = body.notify === true;
    const base = { actor: manager.actor, campaignId: campaign.id };
    const now = new Date();
    const open = await getOpenRound(campaign.id);

    const notifyPlayers = async (subject: string, message: string) => {
      if (!notify) return 0;
      const players = await playerEmails(campaign.id);
      const results = await Promise.all(
        players.map((p) => campaignEmails.notice(p.email, p.name, campaign.title, campaign.slug, subject, message)),
      );
      return results.filter((r) => r.success).length;
    };
    const done = (message: string) => {
      revalidatePath(`/campanhas/${campaign.slug}`);
      revalidatePath('/campanhas');
      return apiSuccess({ message });
    };

    if (body.action === 'next') {
      const endsAt = date(body.endsAt);
      if (!endsAt) return apiError('Escolha a data de término da rodada.', 400);
      if (endsAt.getTime() <= now.getTime()) return apiError('A data de término precisa ser no futuro.', 400);
      if (campaign.endDate && endsAt.getTime() > campaign.endDate.getTime() + 86_400_000) {
        return apiError('A rodada termina depois do fim da campanha. Ajuste a data de término da campanha primeiro.', 400);
      }

      const last = await prisma.campaignRound.findFirst({ where: { campaignId: campaign.id }, orderBy: { number: 'desc' } });
      const number = (last?.number ?? 0) + 1;
      const title = text(body.title, 120);
      const description = text(body.description, 10000);

      const round = await prisma.$transaction(async (tx) => {
        if (open) await tx.campaignRound.update({ where: { id: open.id }, data: { closedAt: now } });
        if (campaign.status !== 'ACTIVE') await tx.campaign.update({ where: { id: campaign.id }, data: { status: 'ACTIVE' } });
        return tx.campaignRound.create({
          data: { campaignId: campaign.id, number, title, description, startsAt: now, endsAt },
        });
      });

      await logAudit({
        ...base,
        action: 'CAMPAIGN_ROUND_START',
        entity: 'CampaignRound',
        entityId: round.id,
        summary: `Rodada ${number}${title ? ` "${title}"` : ''} aberta até ${formatBrt(endsAt)}${open ? ` (rodada ${open.number} encerrada)` : ''}`,
      });
      const sent = await notifyPlayers(
        `Rodada ${number}${title ? `: ${title}` : ''}`,
        `A rodada ${number} começou e vai até ${formatBrt(endsAt)}.${description ? `\n\n${description}` : ''}`,
      );
      return done(`Rodada ${number} aberta.${notify ? ` E-mail enviado para ${sent} jogador(es).` : ''}`);
    }

    if (body.action === 'activate') {
      if (campaign.status === 'ACTIVE') return apiError('A campanha já está em andamento.', 400);
      await prisma.campaign.update({ where: { id: campaign.id }, data: { status: 'ACTIVE' } });
      await logAudit({
        ...base,
        action: 'CAMPAIGN_UPDATE',
        entity: 'Campaign',
        entityId: campaign.id,
        summary: `"${campaign.title}" iniciada (sem rodadas)`,
        changes: { status: { de: campaign.status, para: 'ACTIVE' } },
      });
      return done('Campanha em andamento.');
    }

    if (body.action === 'finish') {
      await prisma.$transaction(async (tx) => {
        if (open) await tx.campaignRound.update({ where: { id: open.id }, data: { closedAt: now } });
        await tx.campaign.update({ where: { id: campaign.id }, data: { status: 'FINISHED', registrationOpen: false } });
      });
      await logAudit({
        ...base,
        action: 'CAMPAIGN_FINISH',
        entity: 'Campaign',
        entityId: campaign.id,
        summary: `"${campaign.title}" encerrada${open ? ` na rodada ${open.number}` : ''}`,
        changes: { status: { de: campaign.status, para: 'FINISHED' } },
      });
      const sent = await notifyPlayers('Campanha encerrada', `A campanha ${campaign.title} foi encerrada. Confira a classificação final no site.`);
      return done(`Campanha encerrada.${notify ? ` E-mail enviado para ${sent} jogador(es).` : ''}`);
    }

    return apiError('Ação inválida', 400);
  } catch (error) {
    console.error('POST /api/campaigns/[id]/rounds error:', error);
    return apiError('Erro ao atualizar rodadas', 500);
  }
}

/**
 * PATCH /api/campaigns/[id]/rounds — mestre/admin
 * { roundId, endsAt?, title?, description? }  Ajusta uma rodada (ex.: adiar o término).
 */
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const manager = await requireCampaignManager(params.id);
    if (!manager.ok) return manager.response;

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const round = await prisma.campaignRound.findFirst({
      where: { id: typeof body.roundId === 'string' ? body.roundId : '', campaignId: params.id },
      include: { campaign: { select: { slug: true } } },
    });
    if (!round) return apiError('Rodada não encontrada', 404);

    const endsAt = 'endsAt' in body ? date(body.endsAt) : round.endsAt;
    if ('endsAt' in body && !endsAt) return apiError('Data de término inválida', 400);
    const title = 'title' in body ? text(body.title, 120) : round.title;
    const description = 'description' in body ? text(body.description, 10000) : round.description;
    const endsChanged = (endsAt?.getTime() ?? null) !== (round.endsAt?.getTime() ?? null);

    await prisma.campaignRound.update({
      where: { id: round.id },
      // Nova data: o lembrete pode ser enviado de novo
      data: { endsAt, title, description, ...(endsChanged ? { reminderSentAt: null } : {}) },
    });
    await logAudit({
      actor: manager.actor,
      action: 'CAMPAIGN_ROUND_UPDATE',
      entity: 'CampaignRound',
      entityId: round.id,
      campaignId: params.id,
      summary: `Rodada ${round.number} alterada`,
      changes: {
        ...(endsChanged ? { termino: { de: round.endsAt?.toISOString() ?? null, para: endsAt?.toISOString() ?? null } } : {}),
        ...(title !== round.title ? { titulo: { de: round.title, para: title } } : {}),
        ...(description !== round.description ? { definicao: { de: round.description, para: description } } : {}),
      },
    });
    revalidatePath(`/campanhas/${round.campaign.slug}`);
    return apiSuccess({ message: 'Rodada atualizada.' });
  } catch (error) {
    console.error('PATCH /api/campaigns/[id]/rounds error:', error);
    return apiError('Erro ao atualizar a rodada', 500);
  }
}
