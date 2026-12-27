import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { logAudit, type AuditActor } from '@/lib/audit';
import { getCurrentMember, memberActor, requireCampaignManager } from '@/lib/campaign-access';
import { getOpenRound, recountCampaign } from '@/lib/campaigns';

export const dynamic = 'force-dynamic';

const MATCH_INCLUDE = {
  player1: { select: { id: true, name: true } },
  player2: { select: { id: true, name: true } },
  round: { select: { id: true, number: true } },
} as const;

function parseScore(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 9999 ? n : null;
}

function winnerFrom(result: unknown, p1: string, p2: string): { ok: true; winnerId: string | null } | { ok: false } {
  if (result === 'P1') return { ok: true, winnerId: p1 };
  if (result === 'P2') return { ok: true, winnerId: p2 };
  if (result === 'DRAW') return { ok: true, winnerId: null };
  return { ok: false };
}

function describe(m: { player1: { name: string }; player2: { name: string }; winnerId: string | null; player1Id: string; player1Score: number | null; player2Score: number | null }) {
  const score = m.player1Score !== null && m.player2Score !== null ? ` ${m.player1Score}×${m.player2Score}` : '';
  const res = !m.winnerId ? 'empate' : `vitória de ${m.winnerId === m.player1Id ? m.player1.name : m.player2.name}`;
  return `${m.player1.name} × ${m.player2.name}${score} (${res})`;
}

/**
 * GET /api/campaigns/[id]/matches
 * Público: partidas confirmadas. Mestre/admin (?all=1): todas.
 */
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const all = new URL(request.url).searchParams.get('all') === '1';
    if (all) {
      const manager = await requireCampaignManager(params.id);
      if (!manager.ok) return manager.response;
    } else {
      const c = await prisma.campaign.findUnique({ where: { id: params.id }, select: { published: true, approvalStatus: true } });
      if (!c || !c.published || c.approvalStatus !== 'APPROVED') return apiError('Campanha não encontrada', 404);
    }
    const matches = await prisma.campaignMatch.findMany({
      where: { campaignId: params.id, ...(all ? {} : { confirmed: true }) },
      include: MATCH_INCLUDE,
      orderBy: [{ playedAt: 'desc' }, { createdAt: 'desc' }],
    });
    return apiSuccess({ matches });
  } catch (error) {
    console.error('GET /api/campaigns/[id]/matches error:', error);
    return apiError('Erro ao buscar partidas', 500);
  }
}

/**
 * POST /api/campaigns/[id]/matches
 * { player1Id, player2Id, result: 'P1'|'P2'|'DRAW', player1Score?, player2Score?, notes?, playedAt?, roundId? }
 * - Jogador: registra a própria partida (ele é o jogador 1); o oponente confirma.
 * - Mestre/admin: registra qualquer partida já confirmada (se não for uma partida do próprio mestre).
 */
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const player1Id = typeof body.player1Id === 'string' ? body.player1Id : '';
    const player2Id = typeof body.player2Id === 'string' ? body.player2Id : '';
    if (!player1Id || !player2Id) return apiError('Escolha os dois jogadores', 400);
    if (player1Id === player2Id) return apiError('Escolha jogadores diferentes', 400);
    const winner = winnerFrom(body.result, player1Id, player2Id);
    if (!winner.ok) return apiError('Informe o resultado', 400);

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id } });
    if (!campaign || campaign.approvalStatus !== 'APPROVED') return apiError('Campanha não encontrada', 404);

    const [manager, member] = await Promise.all([requireCampaignManager(params.id), getCurrentMember()]);
    // Partida da própria pessoa (mestre ou admin que também joga) precisa da confirmação do oponente
    const isOwnMatch = Boolean(member && (member.id === player1Id || member.id === player2Id));
    let actor: AuditActor;
    let confirmed = false;
    if (manager.ok && !isOwnMatch) {
      actor = manager.actor;
      confirmed = true;
    } else {
      if (!member) return apiError('Somente membros inscritos registram partidas. Faça login.', 401);
      if (member.id !== player1Id) return apiError('Registre só as suas partidas (você é o jogador 1).', 403);
      if (!campaign.published) return apiError('Campanha não encontrada', 404);
      actor = memberActor(member);
    }
    if (!manager.ok || !manager.isAdmin) {
      if (campaign.status !== 'ACTIVE') return apiError('A campanha não está em andamento.', 400);
    }

    const players = await prisma.campaignPlayer.findMany({
      where: { campaignId: campaign.id, memberId: { in: [player1Id, player2Id] }, approved: true },
      select: { memberId: true },
    });
    if (players.length !== 2) return apiError('Os dois jogadores precisam estar inscritos e aprovados.', 400);

    let roundId: string | null = null;
    if (typeof body.roundId === 'string' && body.roundId && manager.ok) {
      const r = await prisma.campaignRound.findFirst({ where: { id: body.roundId, campaignId: campaign.id }, select: { id: true } });
      roundId = r?.id ?? null;
    } else {
      roundId = (await getOpenRound(campaign.id))?.id ?? null;
    }

    const playedAt = typeof body.playedAt === 'string' && !isNaN(Date.parse(body.playedAt)) ? new Date(body.playedAt) : new Date();
    const notes = typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim().slice(0, 1000) : null;

    const match = await prisma.campaignMatch.create({
      data: {
        campaignId: campaign.id,
        player1Id,
        player2Id,
        winnerId: winner.winnerId,
        player1Score: parseScore(body.player1Score),
        player2Score: parseScore(body.player2Score),
        notes,
        playedAt,
        roundId,
        confirmed,
        confirmedAt: confirmed ? new Date() : null,
      },
      include: MATCH_INCLUDE,
    });

    await logAudit({
      actor,
      action: 'CAMPAIGN_MATCH_CREATE',
      entity: 'CampaignMatch',
      entityId: match.id,
      campaignId: campaign.id,
      summary: `Partida registrada: ${describe(match)}${confirmed ? ' (confirmada pelo mestre/admin)' : ''}`,
    });
    if (confirmed) await recountCampaign(campaign.id);

    revalidatePath(`/campanhas/${campaign.slug}`);
    return apiSuccess(
      { match, message: confirmed ? 'Partida registrada e confirmada.' : 'Partida registrada! Aguardando a confirmação do oponente.' },
      201,
    );
  } catch (error) {
    console.error('POST /api/campaigns/[id]/matches error:', error);
    return apiError('Erro ao registrar partida', 500);
  }
}

/**
 * PATCH /api/campaigns/[id]/matches
 * { matchId, action: 'confirm' | 'reject' } — oponente (jogador 2) ou mestre/admin
 * { matchId, action: 'edit', result, player1Score, player2Score, notes, roundId, confirmed } — mestre/admin
 */
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const matchId = typeof body.matchId === 'string' ? body.matchId : '';
    const action = body.action;
    if (!matchId) return apiError('Partida não informada', 400);

    const match = await prisma.campaignMatch.findFirst({
      where: { id: matchId, campaignId: params.id },
      include: { ...MATCH_INCLUDE, campaign: { select: { id: true, slug: true, title: true } } },
    });
    if (!match) return apiError('Partida não encontrada', 404);

    const [manager, member] = await Promise.all([requireCampaignManager(params.id), getCurrentMember()]);
    let actor: AuditActor | null = manager.ok ? manager.actor : null;
    // Quem jogou a partida (mestre ou admin que também joga) não confirma a própria partida como gestor
    const playedIt = Boolean(member && (member.id === match.player1Id || member.id === match.player2Id));
    const managerCanConfirm = manager.ok && !playedIt;
    let isOpponent = false;
    if (!managerCanConfirm) {
      if (member && member.id === match.player2Id) {
        isOpponent = true;
        actor = memberActor(member);
      }
    }

    const finish = async (message: string) => {
      await recountCampaign(match.campaignId);
      revalidatePath(`/campanhas/${match.campaign.slug}`);
      return apiSuccess({ message });
    };

    if (action === 'confirm' || action === 'reject') {
      if (!managerCanConfirm && !isOpponent) return apiError('Só o oponente ou o mestre podem fazer isso.', 403);
      if (match.confirmed) return apiError('A partida já foi confirmada.', 400);

      if (action === 'confirm') {
        // updateMany com confirmed=false evita contar duas vezes em cliques simultâneos
        const res = await prisma.campaignMatch.updateMany({
          where: { id: match.id, confirmed: false },
          data: { confirmed: true, confirmedAt: new Date() },
        });
        if (res.count === 0) return apiError('A partida já foi confirmada.', 400);
        await logAudit({
          actor: actor!,
          action: 'CAMPAIGN_MATCH_CONFIRM',
          entity: 'CampaignMatch',
          entityId: match.id,
          campaignId: match.campaignId,
          summary: `Partida confirmada: ${describe(match)}`,
        });
        return finish('Partida confirmada.');
      }

      const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : '';
      await prisma.campaignMatch.delete({ where: { id: match.id } });
      await logAudit({
        actor: actor!,
        action: 'CAMPAIGN_MATCH_REJECT',
        entity: 'CampaignMatch',
        entityId: match.id,
        campaignId: match.campaignId,
        summary: `Partida recusada: ${describe(match)}${reason ? ` — ${reason}` : ''}`,
      });
      return finish('Partida recusada e removida.');
    }

    if (action === 'edit') {
      if (!manager.ok) return apiError('Só o mestre ou a administração corrigem partidas.', 403);
      const winner = winnerFrom(body.result, match.player1Id, match.player2Id);
      if (!winner.ok) return apiError('Informe o resultado', 400);
      let roundId = match.roundId;
      if (body.roundId === null || body.roundId === '') roundId = null;
      else if (typeof body.roundId === 'string') {
        const r = await prisma.campaignRound.findFirst({ where: { id: body.roundId, campaignId: params.id }, select: { id: true } });
        if (!r) return apiError('Rodada inválida', 400);
        roundId = r.id;
      }
      const confirmed = typeof body.confirmed === 'boolean' && managerCanConfirm ? body.confirmed : match.confirmed;
      const data = {
        winnerId: winner.winnerId,
        player1Score: parseScore(body.player1Score),
        player2Score: parseScore(body.player2Score),
        notes: typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim().slice(0, 1000) : null,
        roundId,
        confirmed,
        confirmedAt: confirmed ? (match.confirmedAt ?? new Date()) : null,
      };
      const updated = await prisma.campaignMatch.update({ where: { id: match.id }, data, include: MATCH_INCLUDE });
      await logAudit({
        actor: manager.actor,
        action: 'CAMPAIGN_MATCH_UPDATE',
        entity: 'CampaignMatch',
        entityId: match.id,
        campaignId: match.campaignId,
        summary: `Partida corrigida: ${describe(match)} → ${describe(updated)}`,
        changes: {
          resultado: { de: describe(match), para: describe(updated) },
          confirmada: { de: match.confirmed, para: updated.confirmed },
          rodada: { de: match.round?.number ?? null, para: updated.round?.number ?? null },
        },
      });
      return finish('Partida corrigida.');
    }

    return apiError('Ação inválida', 400);
  } catch (error) {
    console.error('PATCH /api/campaigns/[id]/matches error:', error);
    return apiError('Erro ao atualizar partida', 500);
  }
}

/** DELETE /api/campaigns/[id]/matches?matchId= — mestre/admin apagam uma partida. */
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const manager = await requireCampaignManager(params.id);
    if (!manager.ok) return manager.response;
    const matchId = new URL(request.url).searchParams.get('matchId') || '';
    const match = await prisma.campaignMatch.findFirst({
      where: { id: matchId, campaignId: params.id },
      include: { ...MATCH_INCLUDE, campaign: { select: { slug: true } } },
    });
    if (!match) return apiError('Partida não encontrada', 404);

    await prisma.campaignMatch.delete({ where: { id: match.id } });
    await logAudit({
      actor: manager.actor,
      action: 'CAMPAIGN_MATCH_DELETE',
      entity: 'CampaignMatch',
      entityId: match.id,
      campaignId: params.id,
      summary: `Partida apagada: ${describe(match)}`,
    });
    await recountCampaign(params.id);
    revalidatePath(`/campanhas/${match.campaign.slug}`);
    return apiSuccess({ message: 'Partida apagada.' });
  } catch (error) {
    console.error('DELETE /api/campaigns/[id]/matches error:', error);
    return apiError('Erro ao apagar partida', 500);
  }
}
