import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { diffFields, logAudit } from '@/lib/audit';
import { getAdminActor, getCurrentMember, memberActor, requireCampaignManager } from '@/lib/campaign-access';
import { campaignEmails, recountCampaign } from '@/lib/campaigns';
import { campaignAdminSchema, campaignEditSchema, firstZodError } from '@/lib/validators/campaign';

export const dynamic = 'force-dynamic';

const EDIT_FIELDS = [
  'title', 'type', 'game', 'description', 'rules', 'lore', 'coverImage', 'startDate', 'endDate', 'duration',
  'registrationOpen', 'maxPlayers', 'scoringMode', 'pointsWin', 'pointsDraw', 'pointsLoss',
  'published', 'leaderId', 'status',
] as const;

/**
 * GET /api/campaigns/[id]
 * Público só se publicada; o mestre e o admin veem sempre.
 */
export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const campaign = await prisma.campaign.findUnique({
      where: { id: params.id },
      include: {
        leader: { select: { id: true, name: true } },
        rounds: { orderBy: { number: 'asc' } },
        notices: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!campaign) return apiError('Campanha não encontrada', 404);
    if (!(campaign.published && campaign.approvalStatus === 'APPROVED')) {
      const manager = await requireCampaignManager(params.id);
      if (!manager.ok) return apiError('Campanha não encontrada', 404);
    }
    return apiSuccess({ campaign });
  } catch (error) {
    console.error('GET /api/campaigns/[id] error:', error);
    return apiError('Erro ao buscar campanha', 500);
  }
}

/**
 * PATCH /api/campaigns/[id]
 * Mestre (após aprovação) ou admin: edita as informações.
 * Só o admin publica/despublica, troca o mestre ou força o status (emergência).
 */
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const manager = await requireCampaignManager(params.id);
    if (!manager.ok) return manager.response;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return apiError('Dados inválidos', 400);

    const before = await prisma.campaign.findUnique({ where: { id: params.id }, include: { leader: true } });
    if (!before) return apiError('Campanha não encontrada', 404);

    const data: Prisma.CampaignUncheckedUpdateInput = {};
    if ('title' in body) {
      const parsed = campaignEditSchema.safeParse(body);
      if (!parsed.success) return apiError(firstZodError(parsed.error), 400);
      Object.assign(data, parsed.data);
    }

    if (manager.isAdmin) {
      const parsed = campaignAdminSchema.safeParse({ published: body.published, leaderId: body.leaderId, status: body.status });
      if (!parsed.success) return apiError(firstZodError(parsed.error), 400);
      const a = parsed.data;
      if (a.status !== undefined) data.status = a.status;
      if (a.leaderId !== undefined && a.leaderId !== before.leaderId) {
        const leader = await prisma.member.findFirst({ where: { id: a.leaderId, active: true }, select: { id: true } });
        if (!leader) return apiError('O novo mestre precisa ser um membro ativo.', 400);
        data.leaderId = a.leaderId;
      }
      if (a.published !== undefined && a.published !== before.published) {
        if (a.published && before.approvalStatus !== 'APPROVED') return apiError('Aprove a proposta antes de publicar.', 400);
        data.published = a.published;
        if (a.published) data.publishRequestedAt = null;
      }
    }

    if (Object.keys(data).length === 0) return apiError('Nada para alterar', 400);

    const updated = await prisma.campaign.update({ where: { id: params.id }, data });

    const changes = diffFields(before as unknown as Record<string, unknown>, updated as unknown as Record<string, unknown>, [...EDIT_FIELDS]);
    const publishedNow = !before.published && updated.published;
    const unpublished = before.published && !updated.published;
    if (changes) {
      await logAudit({
        actor: manager.actor,
        action: publishedNow ? 'CAMPAIGN_PUBLISH' : unpublished ? 'CAMPAIGN_UNPUBLISH' : 'CAMPAIGN_UPDATE',
        entity: 'Campaign',
        entityId: updated.id,
        campaignId: updated.id,
        summary: publishedNow
          ? `"${updated.title}" publicada`
          : unpublished
            ? `"${updated.title}" saiu do ar`
            : `${manager.actor.name} alterou "${updated.title}"`,
        changes,
      });
    }
    if (publishedNow) {
      await campaignEmails.published(before.leader.email, before.leader.name, updated.title, updated.slug);
    }
    if (changes && ('pointsWin' in changes || 'pointsDraw' in changes || 'pointsLoss' in changes)) {
      await recountCampaign(updated.id);
    }

    revalidatePath('/campanhas');
    revalidatePath(`/campanhas/${updated.slug}`);
    revalidatePath('/');
    return apiSuccess({ campaign: updated, message: publishedNow ? 'Campanha publicada. O mestre foi avisado por e-mail.' : 'Alterações salvas.' });
  } catch (error) {
    console.error('PATCH /api/campaigns/[id] error:', error);
    return apiError('Erro ao atualizar campanha', 500);
  }
}

/**
 * DELETE /api/campaigns/[id]
 * Admin: exclui (com partidas, rodadas e avisos). A auditoria fica guardada.
 * Mestre: só pode retirar a própria proposta enquanto ela não foi aprovada.
 */
export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAdminActor();
    const member = admin ? null : await getCurrentMember();
    if (!admin && !member) return apiError('Não autorizado', 401);

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id } });
    if (!campaign) return apiError('Campanha não encontrada', 404);

    let actor = admin?.actor;
    if (!admin && member) {
      if (campaign.leaderId !== member.id) return apiError('Não autorizado', 403);
      if (campaign.approvalStatus === 'APPROVED') {
        return apiError('Campanhas aprovadas só podem ser excluídas pela administração.', 403);
      }
      actor = memberActor(member);
    }

    await prisma.campaign.delete({ where: { id: params.id } });
    await logAudit({
      actor: actor!,
      action: 'CAMPAIGN_DELETE',
      entity: 'Campaign',
      entityId: campaign.id,
      campaignId: campaign.id,
      summary: `"${campaign.title}" excluída`,
    });

    revalidatePath('/campanhas');
    revalidatePath('/admin/campanhas');
    return apiSuccess({ message: 'Campanha excluída' });
  } catch (error) {
    console.error('DELETE /api/campaigns/[id] error:', error);
    return apiError('Erro ao excluir campanha', 500);
  }
}
