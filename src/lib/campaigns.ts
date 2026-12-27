import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { sendEmail } from '@/lib/email';
import { emailLayout, escapeHtml, formatBrt, siteUrl } from '@/lib/event-registration';
import { getSuperAdminEmails } from '@/lib/admin-access';
import { tally } from '@/lib/campaign-standings';

/** Etapa da campanha para o mestre/admin. */
export type CampaignStage = 'PENDING' | 'REJECTED' | 'DRAFT' | 'AWAITING_PUBLICATION' | 'PUBLISHED';

export function campaignStage(c: { approvalStatus: string; published: boolean; publishRequestedAt: Date | null }): CampaignStage {
  if (c.approvalStatus === 'PENDING') return 'PENDING';
  if (c.approvalStatus === 'REJECTED') return 'REJECTED';
  if (c.published) return 'PUBLISHED';
  return c.publishRequestedAt ? 'AWAITING_PUBLICATION' : 'DRAFT';
}

/** Filtro das campanhas visíveis ao público. */
export const PUBLIC_CAMPAIGN_WHERE: Prisma.CampaignWhereInput = { published: true, approvalStatus: 'APPROVED' };

/** Rodada em andamento (a última não encerrada), ou null. */
export async function getOpenRound(campaignId: string) {
  return prisma.campaignRound.findFirst({
    where: { campaignId, closedAt: null },
    orderBy: { number: 'desc' },
  });
}

/**
 * Recalcula os contadores (V/E/D/pontos) dos jogadores a partir das partidas
 * confirmadas. Chamado depois de qualquer mudança em partidas.
 */
export async function recountCampaign(campaignId: string): Promise<void> {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    select: {
      pointsWin: true,
      pointsDraw: true,
      pointsLoss: true,
      players: { select: { id: true, memberId: true } },
      matches: { where: { confirmed: true }, select: { player1Id: true, player2Id: true, winnerId: true, confirmed: true } },
    },
  });
  if (!campaign) return;
  await prisma.$transaction(
    campaign.players.map((p) => {
      const t = tally(p.memberId, campaign.matches);
      return prisma.campaignPlayer.update({
        where: { id: p.id },
        data: {
          wins: t.wins,
          draws: t.draws,
          losses: t.losses,
          points: t.wins * campaign.pointsWin + t.draws * campaign.pointsDraw + t.losses * campaign.pointsLoss,
        },
      });
    }),
  );
}

/** E-mails dos administradores (principais + cadastrados). */
export async function adminEmails(): Promise<string[]> {
  const admins = await prisma.user.findMany({ select: { email: true } });
  return Array.from(new Set([...getSuperAdminEmails(), ...admins.map((a) => a.email.toLowerCase())]));
}

/** E-mails dos jogadores aprovados de uma campanha. */
export async function playerEmails(campaignId: string): Promise<{ email: string; name: string }[]> {
  const players = await prisma.campaignPlayer.findMany({
    where: { campaignId, approved: true },
    select: { member: { select: { email: true, name: true } } },
  });
  return players.map((p) => p.member);
}

const link = (path: string, label: string) => `<p><a href="${siteUrl()}${path}">${escapeHtml(label)}</a></p>`;

export const campaignEmails = {
  /** Admins: membro propôs uma campanha. */
  proposed: (to: string, memberName: string, title: string, id: string) =>
    sendEmail({
      to,
      subject: `Nova proposta de campanha: ${title}`,
      html: emailLayout(
        'Olá!',
        `<p><strong>${escapeHtml(memberName)}</strong> propôs a campanha/liga <strong>${escapeHtml(title)}</strong>.</p>
         ${link(`/admin/campanhas/${id}`, 'Revisar a proposta')}`,
      ),
    }),

  /** Mestre: proposta aprovada. */
  approved: (to: string, name: string, title: string, id: string) =>
    sendEmail({
      to,
      subject: `Sua campanha "${title}" foi aprovada`,
      html: emailLayout(
        `Olá, ${escapeHtml(name)}!`,
        `<p>A administração aprovou a proposta <strong>${escapeHtml(title)}</strong>.</p>
         <p>Agora monte a campanha (história, regras, pontuação, datas) e envie para publicação.</p>
         ${link(`/membros/campanhas/${id}`, 'Montar a campanha')}`,
      ),
    }),

  /** Mestre: proposta recusada, com o motivo. */
  rejected: (to: string, name: string, title: string, reason: string) =>
    sendEmail({
      to,
      subject: `Sua proposta "${title}" não foi aprovada`,
      html: emailLayout(
        `Olá, ${escapeHtml(name)}.`,
        `<p>A proposta de campanha/liga <strong>${escapeHtml(title)}</strong> não foi aprovada.</p>
         <p><strong>Motivo:</strong> ${escapeHtml(reason)}</p>`,
      ),
    }),

  /** Admins: mestre pediu a publicação. */
  publishRequested: (to: string, memberName: string, title: string, id: string) =>
    sendEmail({
      to,
      subject: `Campanha aguardando publicação: ${title}`,
      html: emailLayout(
        'Olá!',
        `<p><strong>${escapeHtml(memberName)}</strong> terminou de montar <strong>${escapeHtml(title)}</strong> e pediu a publicação.</p>
         ${link(`/admin/campanhas/${id}`, 'Revisar e publicar')}`,
      ),
    }),

  /** Mestre: campanha publicada. */
  published: (to: string, name: string, title: string, slug: string) =>
    sendEmail({
      to,
      subject: `Sua campanha "${title}" foi publicada`,
      html: emailLayout(
        `Olá, ${escapeHtml(name)}!`,
        `<p>A administração publicou <strong>${escapeHtml(title)}</strong>. Os membros já podem se inscrever.</p>
         ${link(`/campanhas/${slug}`, 'Ver no site')}`,
      ),
    }),

  /** Jogador: inscrição aprovada. */
  playerApproved: (to: string, name: string, title: string, slug: string) =>
    sendEmail({
      to,
      subject: `Você está na campanha "${title}"`,
      html: emailLayout(
        `Olá, ${escapeHtml(name)}!`,
        `<p>Sua inscrição em <strong>${escapeHtml(title)}</strong> foi aprovada pelo mestre.</p>
         ${link(`/campanhas/${slug}`, 'Ver a campanha')}`,
      ),
    }),

  /** Jogador: inscrição recusada ou retirada, com o motivo. */
  playerRemoved: (to: string, name: string, title: string, reason: string, wasApproved: boolean) =>
    sendEmail({
      to,
      subject: wasApproved ? `Você foi retirado de "${title}"` : `Sua inscrição em "${title}" não foi aceita`,
      html: emailLayout(
        `Olá, ${escapeHtml(name)}.`,
        `<p>${wasApproved ? 'Você foi retirado da' : 'Sua inscrição não foi aceita na'} campanha/liga <strong>${escapeHtml(title)}</strong>.</p>
         <p><strong>Motivo:</strong> ${escapeHtml(reason)}</p>`,
      ),
    }),

  /** Mestre: novo jogador pediu inscrição. */
  playerJoined: (to: string, leaderName: string, playerName: string, title: string, id: string) =>
    sendEmail({
      to,
      subject: `Nova inscrição em "${title}"`,
      html: emailLayout(
        `Olá, ${escapeHtml(leaderName)}!`,
        `<p><strong>${escapeHtml(playerName)}</strong> pediu para entrar em <strong>${escapeHtml(title)}</strong>.</p>
         ${link(`/membros/campanhas/${id}?aba=inscritos`, 'Aprovar ou recusar')}`,
      ),
    }),

  /** Jogadores: aviso do mestre ou nova rodada. */
  notice: (to: string, name: string, campaignTitle: string, slug: string, subject: string, bodyText: string) =>
    sendEmail({
      to,
      subject: `[${campaignTitle}] ${subject}`,
      html: emailLayout(
        `Olá, ${escapeHtml(name)}!`,
        `<p style="white-space:pre-line">${escapeHtml(bodyText)}</p>${link(`/campanhas/${slug}`, 'Ver a campanha')}`,
      ),
    }),

  /** Mestre: rodada terminou sem nova data (opção A: a campanha aguarda o mestre). */
  roundEnded: (to: string, name: string, title: string, id: string, roundNumber: number, endedAt: Date) =>
    sendEmail({
      to,
      subject: `Rodada ${roundNumber} de "${title}" terminou: defina a próxima`,
      html: emailLayout(
        `Olá, ${escapeHtml(name)}!`,
        `<p>A rodada ${roundNumber} de <strong>${escapeHtml(title)}</strong> terminou em ${escapeHtml(formatBrt(endedAt))}.</p>
         <p>A campanha fica aguardando até você avançar a rodada (com a nova data de término) ou encerrar a campanha.</p>
         ${link(`/membros/campanhas/${id}?aba=rodadas`, 'Definir a próxima rodada')}`,
      ),
    }),
};
