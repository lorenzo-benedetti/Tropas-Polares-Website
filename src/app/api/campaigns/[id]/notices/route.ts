import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { logAudit } from '@/lib/audit';
import { requireCampaignManager } from '@/lib/campaign-access';
import { campaignEmails, playerEmails } from '@/lib/campaigns';

export const dynamic = 'force-dynamic';

/** POST { title, body, notify? } — mestre/admin publicam um aviso (opcionalmente por e-mail). */
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const manager = await requireCampaignManager(params.id);
    if (!manager.ok) return manager.response;

    const input = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const title = typeof input.title === 'string' ? input.title.trim().slice(0, 150) : '';
    const body = typeof input.body === 'string' ? input.body.trim().slice(0, 10000) : '';
    if (title.length < 3 || body.length < 3) return apiError('Preencha o título e o texto do aviso.', 400);

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id }, select: { id: true, title: true, slug: true, published: true } });
    if (!campaign) return apiError('Campanha não encontrada', 404);

    const notice = await prisma.campaignNotice.create({
      data: { campaignId: campaign.id, title, body, authorName: manager.actor.name },
    });
    await logAudit({
      actor: manager.actor,
      action: 'CAMPAIGN_NOTICE_CREATE',
      entity: 'CampaignNotice',
      entityId: notice.id,
      campaignId: campaign.id,
      summary: `Aviso "${title}" publicado`,
    });

    let sent = 0;
    if (input.notify === true && campaign.published) {
      const players = await playerEmails(campaign.id);
      const results = await Promise.all(players.map((p) => campaignEmails.notice(p.email, p.name, campaign.title, campaign.slug, title, body)));
      sent = results.filter((r) => r.success).length;
    }

    revalidatePath(`/campanhas/${campaign.slug}`);
    return apiSuccess({ notice, message: `Aviso publicado.${input.notify === true ? ` E-mail enviado para ${sent} jogador(es).` : ''}` }, 201);
  } catch (error) {
    console.error('POST /api/campaigns/[id]/notices error:', error);
    return apiError('Erro ao publicar aviso', 500);
  }
}

/** DELETE ?noticeId= — mestre/admin apagam um aviso. */
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const manager = await requireCampaignManager(params.id);
    if (!manager.ok) return manager.response;
    const noticeId = new URL(request.url).searchParams.get('noticeId') || '';
    const notice = await prisma.campaignNotice.findFirst({
      where: { id: noticeId, campaignId: params.id },
      include: { campaign: { select: { slug: true } } },
    });
    if (!notice) return apiError('Aviso não encontrado', 404);

    await prisma.campaignNotice.delete({ where: { id: notice.id } });
    await logAudit({
      actor: manager.actor,
      action: 'CAMPAIGN_NOTICE_DELETE',
      entity: 'CampaignNotice',
      entityId: notice.id,
      campaignId: params.id,
      summary: `Aviso "${notice.title}" apagado`,
    });
    revalidatePath(`/campanhas/${notice.campaign.slug}`);
    return apiSuccess({ message: 'Aviso apagado.' });
  } catch (error) {
    console.error('DELETE /api/campaigns/[id]/notices error:', error);
    return apiError('Erro ao apagar aviso', 500);
  }
}
