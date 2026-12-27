import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { logAudit } from '@/lib/audit';
import { getCurrentMember, memberActor, requireCampaignManager } from '@/lib/campaign-access';
import { campaignEmails, recountCampaign } from '@/lib/campaigns';

export const dynamic = 'force-dynamic';

const clean = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

/** GET: mestre/admin veem todos os inscritos (inclusive pendentes). */
export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const manager = await requireCampaignManager(params.id);
    if (!manager.ok) return manager.response;
    const players = await prisma.campaignPlayer.findMany({
      where: { campaignId: params.id },
      orderBy: [{ approved: 'asc' }, { joinedAt: 'asc' }],
      include: { member: { select: { id: true, name: true, email: true, active: true } } },
    });
    return apiSuccess({ players });
  } catch (error) {
    console.error('GET /api/campaigns/[id]/players error:', error);
    return apiError('Erro ao carregar inscritos', 500);
  }
}

/** POST: membro se inscreve (somente membros ativos). O mestre aprova. */
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const member = await getCurrentMember();
    if (!member) return apiError('Somente membros podem se inscrever. Faça login.', 401);

    const body = (await request.json().catch(() => ({}))) as { faction?: unknown };
    const faction = clean(body.faction, 80);

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id }, include: { leader: true } });
    if (!campaign || !campaign.published || campaign.approvalStatus !== 'APPROVED') return apiError('Campanha não encontrada', 404);
    if (campaign.status === 'FINISHED') return apiError('Esta campanha já terminou.', 400);
    if (!campaign.registrationOpen) return apiError('As inscrições estão fechadas.', 400);

    const existing = await prisma.campaignPlayer.findUnique({
      where: { campaignId_memberId: { campaignId: campaign.id, memberId: member.id } },
    });
    if (existing) return apiError('Você já está inscrito nesta campanha.', 400);

    if (campaign.maxPlayers) {
      const count = await prisma.campaignPlayer.count({ where: { campaignId: campaign.id } });
      if (count >= campaign.maxPlayers) return apiError('Não há mais vagas.', 400);
    }

    const isLeader = campaign.leaderId === member.id;
    const player = await prisma.campaignPlayer.create({
      data: { campaignId: campaign.id, memberId: member.id, faction, approved: isLeader },
    });
    await logAudit({
      actor: memberActor(member),
      action: 'CAMPAIGN_PLAYER_JOIN',
      entity: 'CampaignPlayer',
      entityId: player.id,
      campaignId: campaign.id,
      summary: `${member.name} se inscreveu em "${campaign.title}"${faction ? ` (${faction})` : ''}`,
    });
    if (!isLeader) {
      await campaignEmails.playerJoined(campaign.leader.email, campaign.leader.name, member.name, campaign.title, campaign.id);
    }

    revalidatePath(`/campanhas/${campaign.slug}`);
    return apiSuccess(
      { player, message: isLeader ? 'Inscrito!' : 'Inscrição enviada! O mestre vai aprovar.' },
      201,
    );
  } catch (error) {
    console.error('POST /api/campaigns/[id]/players error:', error);
    return apiError('Erro ao se inscrever', 500);
  }
}

/** DELETE: o próprio membro sai da campanha. */
export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const member = await getCurrentMember();
    if (!member) return apiError('Não autorizado', 401);

    const player = await prisma.campaignPlayer.findUnique({
      where: { campaignId_memberId: { campaignId: params.id, memberId: member.id } },
      include: { campaign: { select: { id: true, title: true, slug: true, status: true } } },
    });
    if (!player) return apiError('Você não está inscrito.', 404);
    if (player.campaign.status === 'FINISHED') return apiError('A campanha já terminou.', 400);

    await prisma.campaignPlayer.delete({ where: { id: player.id } });
    await logAudit({
      actor: memberActor(member),
      action: 'CAMPAIGN_PLAYER_LEAVE',
      entity: 'CampaignPlayer',
      entityId: player.id,
      campaignId: player.campaign.id,
      summary: `${member.name} saiu de "${player.campaign.title}"`,
    });
    revalidatePath(`/campanhas/${player.campaign.slug}`);
    return apiSuccess({ message: 'Você saiu da campanha.' });
  } catch (error) {
    console.error('DELETE /api/campaigns/[id]/players error:', error);
    return apiError('Erro ao sair da campanha', 500);
  }
}

/**
 * PATCH: mestre/admin.
 * { memberId, action: 'approve' | 'reject' | 'remove' | 'faction' | 'add', reason?, faction? }
 * Recusa e retirada exigem motivo e avisam o jogador por e-mail.
 */
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const manager = await requireCampaignManager(params.id);
    if (!manager.ok) return manager.response;

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const memberId = typeof body.memberId === 'string' ? body.memberId : '';
    const action = body.action;
    const reason = clean(body.reason, 1000);
    if (!memberId) return apiError('Jogador não informado', 400);

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id } });
    if (!campaign) return apiError('Campanha não encontrada', 404);

    const base = { actor: manager.actor, entity: 'CampaignPlayer', campaignId: campaign.id };
    const done = (message: string) => {
      revalidatePath(`/campanhas/${campaign.slug}`);
      return apiSuccess({ message });
    };

    if (action === 'add') {
      const target = await prisma.member.findFirst({ where: { id: memberId, active: true }, select: { id: true, name: true } });
      if (!target) return apiError('Membro não encontrado ou inativo', 404);
      const player = await prisma.campaignPlayer.upsert({
        where: { campaignId_memberId: { campaignId: campaign.id, memberId } },
        create: { campaignId: campaign.id, memberId, approved: true, faction: clean(body.faction, 80) },
        update: { approved: true },
      });
      await logAudit({ ...base, action: 'CAMPAIGN_PLAYER_APPROVE', entityId: player.id, summary: `${target.name} incluído por ${manager.actor.name}` });
      await recountCampaign(campaign.id);
      return done(`${target.name} incluído.`);
    }

    const player = await prisma.campaignPlayer.findUnique({
      where: { campaignId_memberId: { campaignId: campaign.id, memberId } },
      include: { member: { select: { name: true, email: true } } },
    });
    if (!player) return apiError('Jogador não encontrado nesta campanha', 404);

    if (action === 'approve') {
      if (player.approved) return apiError('Já aprovado', 400);
      await prisma.campaignPlayer.update({ where: { id: player.id }, data: { approved: true } });
      await logAudit({ ...base, action: 'CAMPAIGN_PLAYER_APPROVE', entityId: player.id, summary: `Inscrição de ${player.member.name} aprovada` });
      await campaignEmails.playerApproved(player.member.email, player.member.name, campaign.title, campaign.slug);
      await recountCampaign(campaign.id);
      return done(`${player.member.name} aprovado.`);
    }

    if (action === 'reject' || action === 'remove') {
      if (!reason || reason.length < 3) return apiError('Informe o motivo (o jogador recebe por e-mail).', 400);
      await prisma.campaignPlayer.delete({ where: { id: player.id } });
      await logAudit({
        ...base,
        action: player.approved ? 'CAMPAIGN_PLAYER_REMOVE' : 'CAMPAIGN_PLAYER_REJECT',
        entityId: player.id,
        summary: `${player.member.name} ${player.approved ? 'retirado' : 'recusado'}: ${reason}`,
      });
      const mail = await campaignEmails.playerRemoved(player.member.email, player.member.name, campaign.title, reason, player.approved);
      return done(`${player.member.name} ${player.approved ? 'retirado' : 'recusado'}.${mail.success ? ' E-mail enviado.' : ' (E-mail não enviado: SMTP não configurado.)'}`);
    }

    if (action === 'faction') {
      const faction = clean(body.faction, 80);
      await prisma.campaignPlayer.update({ where: { id: player.id }, data: { faction } });
      await logAudit({
        ...base,
        action: 'CAMPAIGN_PLAYER_UPDATE',
        entityId: player.id,
        summary: `Facção de ${player.member.name} alterada`,
        changes: { faction: { de: player.faction, para: faction } },
      });
      return done('Facção atualizada.');
    }

    return apiError('Ação inválida', 400);
  } catch (error) {
    console.error('PATCH /api/campaigns/[id]/players error:', error);
    return apiError('Erro ao atualizar jogador', 500);
  }
}
