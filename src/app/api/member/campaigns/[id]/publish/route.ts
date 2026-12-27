import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { logAudit } from '@/lib/audit';
import { requireCampaignManager } from '@/lib/campaign-access';
import { adminEmails, campaignEmails } from '@/lib/campaigns';

export const dynamic = 'force-dynamic';

/**
 * POST /api/member/campaigns/[id]/publish
 * Mestre: terminou de montar e pede a publicação. Só vai ao ar quando o admin publicar.
 */
export async function POST(_request: Request, { params }: { params: { id: string } }) {
  try {
    const manager = await requireCampaignManager(params.id);
    if (!manager.ok) return manager.response;
    if (manager.isAdmin) return apiError('Administradores publicam direto no painel.', 400);

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id } });
    if (!campaign) return apiError('Campanha não encontrada', 404);
    if (campaign.published) return apiError('A campanha já está publicada.', 400);
    if (campaign.publishRequestedAt) return apiError('A publicação já foi pedida. Aguarde a administração.', 400);

    const missing: string[] = [];
    if (campaign.description.trim().length < 10) missing.push('descrição');
    if (!campaign.rules?.trim()) missing.push('regras');
    if (!campaign.startDate) missing.push('data de abertura');
    if (missing.length) return apiError(`Antes de enviar, preencha: ${missing.join(', ')}.`, 400);

    await prisma.campaign.update({ where: { id: campaign.id }, data: { publishRequestedAt: new Date() } });
    await logAudit({
      actor: manager.actor,
      action: 'CAMPAIGN_PUBLISH_REQUEST',
      entity: 'Campaign',
      entityId: campaign.id,
      campaignId: campaign.id,
      summary: `${manager.actor.name} pediu a publicação de "${campaign.title}"`,
    });
    const emails = await adminEmails();
    await Promise.all(emails.map((to) => campaignEmails.publishRequested(to, manager.actor.name, campaign.title, campaign.id)));

    return apiSuccess({ message: 'Enviado! A administração vai revisar e publicar a campanha.' });
  } catch (error) {
    console.error('POST /api/member/campaigns/[id]/publish error:', error);
    return apiError('Erro ao enviar para publicação', 500);
  }
}

/** DELETE: o mestre cancela o pedido para continuar editando. */
export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  try {
    const manager = await requireCampaignManager(params.id);
    if (!manager.ok) return manager.response;

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id }, select: { id: true, title: true, published: true, publishRequestedAt: true } });
    if (!campaign) return apiError('Campanha não encontrada', 404);
    if (campaign.published || !campaign.publishRequestedAt) return apiError('Não há pedido de publicação pendente.', 400);

    await prisma.campaign.update({ where: { id: campaign.id }, data: { publishRequestedAt: null } });
    await logAudit({
      actor: manager.actor,
      action: 'CAMPAIGN_PUBLISH_CANCEL',
      entity: 'Campaign',
      entityId: campaign.id,
      campaignId: campaign.id,
      summary: `${manager.actor.name} cancelou o pedido de publicação de "${campaign.title}"`,
    });
    return apiSuccess({ message: 'Pedido de publicação cancelado.' });
  } catch (error) {
    console.error('DELETE /api/member/campaigns/[id]/publish error:', error);
    return apiError('Erro ao cancelar o pedido', 500);
  }
}
