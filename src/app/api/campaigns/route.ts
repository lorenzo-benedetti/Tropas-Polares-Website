import { NextRequest } from 'next/server';
import type { Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { slugify } from '@/lib/utils';
import { logAudit } from '@/lib/audit';
import { getAdminActor, getCurrentMember, memberActor } from '@/lib/campaign-access';
import { adminEmails, campaignEmails, PUBLIC_CAMPAIGN_WHERE } from '@/lib/campaigns';
import { campaignEditSchema, campaignProposalSchema, firstZodError } from '@/lib/validators/campaign';

export const dynamic = 'force-dynamic';

/**
 * GET /api/campaigns?status=&type=
 * Público: só campanhas aprovadas e publicadas, com jogadores aprovados.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const type = searchParams.get('type');

    const where: Prisma.CampaignWhereInput = { ...PUBLIC_CAMPAIGN_WHERE };
    if (status === 'UPCOMING' || status === 'ACTIVE' || status === 'FINISHED') where.status = status;
    if (type === 'CAMPAIGN' || type === 'LEAGUE') where.type = type;

    const campaigns = await prisma.campaign.findMany({
      where,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        title: true,
        slug: true,
        type: true,
        game: true,
        status: true,
        registrationOpen: true,
        maxPlayers: true,
        leader: { select: { id: true, name: true } },
        players: { where: { approved: true }, select: { memberId: true, faction: true } },
        _count: { select: { matches: { where: { confirmed: true } } } },
      },
    });

    return apiSuccess({ campaigns });
  } catch (error) {
    console.error('GET /api/campaigns error:', error);
    return apiError('Erro ao buscar campanhas', 500);
  }
}

async function uniqueSlug(title: string): Promise<string> {
  const base = slugify(title) || 'campanha';
  // "ranking" é a página /campanhas/ranking
  const existing = base === 'ranking' || (await prisma.campaign.findUnique({ where: { slug: base }, select: { id: true } }));
  return existing ? `${base}-${Date.now().toString(36)}` : base;
}

/**
 * POST /api/campaigns
 * - Membro ativo: propõe (fica PENDENTE até o admin aprovar).
 * - Admin: cria já aprovada, escolhendo o mestre entre os membros ativos.
 */
export async function POST(request: NextRequest) {
  try {
    // Login primeiro (admin ou membro), depois os dados.
    // Um admin também pode ser membro (mesma sessão Google): quem decide o caminho
    // é o formulário. Só o formulário do painel envia `leaderId` (o mestre escolhido).
    const [admin, member] = await Promise.all([getAdminActor(), getCurrentMember()]);
    if (!admin && !member) return apiError('Somente membros podem propor campanhas. Faça login.', 401);

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return apiError('Dados inválidos', 400);

    const adminCreate = Boolean(admin) && 'leaderId' in body;
    if (admin && adminCreate) {
      const parsed = campaignEditSchema.safeParse(body);
      if (!parsed.success) return apiError(firstZodError(parsed.error), 400);
      const leaderId = typeof body.leaderId === 'string' ? body.leaderId : '';
      const leader = leaderId
        ? await prisma.member.findFirst({ where: { id: leaderId, active: true }, select: { id: true, name: true } })
        : null;
      if (!leader) return apiError('Escolha o mestre (membro ativo) da campanha.', 400);

      const campaign = await prisma.campaign.create({
        data: { ...parsed.data, slug: await uniqueSlug(parsed.data.title), leaderId: leader.id, approvalStatus: 'APPROVED', published: false },
      });
      await logAudit({
        actor: admin.actor,
        action: 'CAMPAIGN_CREATE',
        entity: 'Campaign',
        entityId: campaign.id,
        campaignId: campaign.id,
        summary: `Campanha "${campaign.title}" criada pelo admin, mestre: ${leader.name}`,
      });
      revalidatePath('/admin/campanhas');
      return apiSuccess({ campaign, message: 'Campanha criada como rascunho. Publique quando estiver pronta.' }, 201);
    }

    if (!member) return apiError('Para propor pela Área do Membro você precisa ser membro ativo. Admins criam pelo painel.', 403);

    const parsed = campaignProposalSchema.safeParse(body);
    if (!parsed.success) return apiError(firstZodError(parsed.error), 400);

    const pending = await prisma.campaign.count({ where: { leaderId: member.id, approvalStatus: 'PENDING' } });
    if (pending >= 3) return apiError('Você já tem 3 propostas aguardando aprovação.', 400);

    const campaign = await prisma.campaign.create({
      data: {
        ...parsed.data,
        slug: await uniqueSlug(parsed.data.title),
        leaderId: member.id,
        status: 'UPCOMING',
        published: false,
        approvalStatus: 'PENDING',
      },
    });
    // O mestre pode jogar a própria campanha (marcado por padrão)
    if (body.leaderPlays !== false) {
      await prisma.campaignPlayer
        .create({ data: { campaignId: campaign.id, memberId: member.id, approved: true } })
        .catch(() => undefined);
    }

    await logAudit({
      actor: memberActor(member),
      action: 'CAMPAIGN_PROPOSE',
      entity: 'Campaign',
      entityId: campaign.id,
      campaignId: campaign.id,
      summary: `${member.name} propôs "${campaign.title}" (${campaign.type === 'LEAGUE' ? 'liga' : 'campanha'}, ${campaign.game})`,
    });
    const emails = await adminEmails();
    await Promise.all(emails.map((to) => campaignEmails.proposed(to, member.name, campaign.title, campaign.id)));

    revalidatePath('/admin/campanhas');
    return apiSuccess(
      { campaign, message: 'Proposta enviada! Você recebe um e-mail quando a administração aprovar.' },
      201,
    );
  } catch (error) {
    console.error('POST /api/campaigns error:', error);
    return apiError('Erro ao criar campanha', 500);
  }
}
