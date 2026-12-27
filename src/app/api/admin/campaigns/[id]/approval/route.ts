import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { logAudit } from '@/lib/audit';
import { getAdminActor } from '@/lib/campaign-access';
import { campaignEmails } from '@/lib/campaigns';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/campaigns/[id]/approval  { action: 'approve' | 'reject', reason? }
 * Admin: aprova ou recusa (com motivo) a proposta de um membro. O mestre recebe e-mail.
 */
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const admin = await getAdminActor();
    if (!admin) return apiError('Não autorizado', 401);

    const body = (await request.json().catch(() => ({}))) as { action?: string; reason?: string };
    const reason = (body.reason ?? '').trim();
    if (body.action !== 'approve' && body.action !== 'reject') return apiError('Ação inválida', 400);
    if (body.action === 'reject' && reason.length < 3) return apiError('Informe o motivo da recusa.', 400);

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id }, include: { leader: true } });
    if (!campaign) return apiError('Campanha não encontrada', 404);
    if (campaign.approvalStatus === 'APPROVED') return apiError('Esta proposta já foi aprovada.', 400);

    const approve = body.action === 'approve';
    await prisma.campaign.update({
      where: { id: campaign.id },
      data: approve
        ? { approvalStatus: 'APPROVED', rejectionReason: null }
        : { approvalStatus: 'REJECTED', rejectionReason: reason.slice(0, 1000), published: false },
    });

    await logAudit({
      actor: admin.actor,
      action: approve ? 'CAMPAIGN_APPROVE' : 'CAMPAIGN_REJECT',
      entity: 'Campaign',
      entityId: campaign.id,
      campaignId: campaign.id,
      summary: approve
        ? `Proposta "${campaign.title}" de ${campaign.leader.name} aprovada`
        : `Proposta "${campaign.title}" de ${campaign.leader.name} recusada: ${reason}`,
      changes: { approvalStatus: { de: campaign.approvalStatus, para: approve ? 'APPROVED' : 'REJECTED' } },
    });

    const mail = approve
      ? await campaignEmails.approved(campaign.leader.email, campaign.leader.name, campaign.title, campaign.id)
      : await campaignEmails.rejected(campaign.leader.email, campaign.leader.name, campaign.title, reason);

    revalidatePath('/admin/campanhas');
    const note = mail.success ? 'O mestre foi avisado por e-mail.' : 'E-mail não enviado (SMTP não configurado).';
    return apiSuccess({ message: `${approve ? 'Proposta aprovada.' : 'Proposta recusada.'} ${note}` });
  } catch (error) {
    console.error('POST /api/admin/campaigns/[id]/approval error:', error);
    return apiError('Erro ao revisar a proposta', 500);
  }
}
