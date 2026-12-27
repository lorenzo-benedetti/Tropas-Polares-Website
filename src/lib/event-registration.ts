import type { RegistrationStatus } from '@prisma/client';
import { prisma } from '@/lib/db';
import { sendEmail } from '@/lib/email';
import { logAudit, SYSTEM_ACTOR } from '@/lib/audit';

/** Status que ocupam vaga. */
export const ACTIVE_STATUSES: RegistrationStatus[] = ['PENDING', 'CONFIRMED'];

export const REGISTRATION_STATUS_LABELS: Record<RegistrationStatus, string> = {
  PENDING: 'Aguardando confirmação',
  CONFIRMED: 'Confirmada',
  REJECTED: 'Recusada',
  WAITLIST: 'Lista de espera',
  CANCELLED: 'Cancelada pelo participante',
  REMOVED: 'Retirada pelo admin',
};

export type WindowState = 'disabled' | 'upcoming' | 'open' | 'closed';

/** Estado das inscrições de um evento agora. */
export function registrationWindow(event: {
  registrationEnabled: boolean;
  registrationOpensAt: Date | null;
  registrationClosesAt: Date | null;
  date: Date;
  cancelledAt?: Date | null;
}): WindowState {
  if (!event.registrationEnabled || event.cancelledAt) return 'disabled';
  const now = Date.now();
  if (event.registrationOpensAt && now < event.registrationOpensAt.getTime()) return 'upcoming';
  // Sem data de fechamento: fecha no fim do dia do evento
  const closes = event.registrationClosesAt?.getTime() ?? endOfDay(event.date).getTime();
  if (now > closes) return 'closed';
  return 'open';
}

/**
 * Estado das inscrições de uma modalidade: vale primeiro o período do evento,
 * e dentro dele o período próprio da modalidade (se houver).
 */
export function trackWindow(
  event: Parameters<typeof registrationWindow>[0],
  track: { registrationOpensAt: Date | null; registrationClosesAt: Date | null },
): WindowState {
  const base = registrationWindow(event);
  if (base !== 'open') return base;
  const now = Date.now();
  if (track.registrationOpensAt && now < track.registrationOpensAt.getTime()) return 'upcoming';
  if (track.registrationClosesAt && now > track.registrationClosesAt.getTime()) return 'closed';
  return 'open';
}

/** Data/hora em Brasília, por extenso (para avisos). */
export function formatBrt(date: Date): string {
  return date.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'long', timeStyle: 'short' });
}

function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setUTCHours(23, 59, 59, 999);
  return d;
}

/** Vagas restantes considerando o limite do evento e o da modalidade (null = ilimitado). */
export async function spotsLeft(eventId: string, trackId: string): Promise<number | null> {
  const [event, track] = await Promise.all([
    prisma.event.findUnique({ where: { id: eventId }, select: { maxParticipants: true } }),
    prisma.eventTrack.findUnique({ where: { id: trackId }, select: { capacity: true } }),
  ]);
  const limits: number[] = [];
  if (event?.maxParticipants) {
    const used = await prisma.eventRegistration.count({ where: { eventId, status: { in: ACTIVE_STATUSES } } });
    limits.push(event.maxParticipants - used);
  }
  if (track?.capacity) {
    const used = await prisma.eventRegistration.count({ where: { trackId, status: { in: ACTIVE_STATUSES } } });
    limits.push(track.capacity - used);
  }
  return limits.length ? Math.max(0, Math.min(...limits)) : null;
}

/**
 * Libera vagas da lista de espera (ordem de chegada) enquanto houver vaga.
 * Avisa por e-mail e registra na auditoria. Retorna quantos subiram.
 */
export async function promoteFromWaitlist(eventId: string): Promise<number> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, title: true, slug: true, waitlistEnabled: true },
  });
  if (!event) return 0;

  const waiting = await prisma.eventRegistration.findMany({
    where: { eventId, status: 'WAITLIST' },
    orderBy: { createdAt: 'asc' },
    include: { track: { select: { id: true, requiresApproval: true } } },
  });

  let promoted = 0;
  for (const reg of waiting) {
    const left = await spotsLeft(eventId, reg.trackId);
    if (left !== null && left <= 0) continue;
    const status: RegistrationStatus = reg.track.requiresApproval ? 'PENDING' : 'CONFIRMED';
    await prisma.eventRegistration.update({ where: { id: reg.id }, data: { status } });
    promoted++;
    await logAudit({
      actor: SYSTEM_ACTOR,
      action: 'REGISTRATION_PROMOTE',
      entity: 'EventRegistration',
      entityId: reg.id,
      eventId,
      summary: `${reg.name} (${reg.email}) saiu da lista de espera de "${event.title}"`,
      changes: { status: { de: 'WAITLIST', para: status } },
    });
    await sendEmail({
      to: reg.email,
      subject: `Abriu uma vaga: ${event.title}`,
      html: emailLayout(
        `Olá, ${escapeHtml(reg.name)}!`,
        `<p>Abriu uma vaga e você saiu da lista de espera de <strong>${escapeHtml(event.title)}</strong>.</p>
         <p>${status === 'CONFIRMED' ? 'Sua inscrição está <strong>confirmada</strong>.' : 'Sua inscrição agora aguarda a confirmação da organização.'}</p>
         <p><a href="${siteUrl()}/eventos/${event.slug}">Ver o evento</a></p>`,
      ),
    });
  }
  return promoted;
}

/** E-mail avisando que a pessoa foi retirada do evento, com o motivo. */
export async function sendRemovalEmail(to: string, name: string, eventTitle: string, reason: string) {
  return sendEmail({
    to,
    subject: `Sua inscrição em "${eventTitle}" foi retirada`,
    html: emailLayout(
      `Olá, ${escapeHtml(name)}.`,
      `<p>Sua inscrição no evento <strong>${escapeHtml(eventTitle)}</strong> foi retirada pela organização.</p>
       <p><strong>Motivo:</strong> ${escapeHtml(reason)}</p>
       <p>Se tiver dúvidas, responda pelo formulário de contato do site.</p>`,
    ),
  });
}

/** E-mail ao membro dono: o administrador publicou o evento dele. */
export async function sendEventPublishedEmail(to: string, name: string, eventTitle: string, slug: string) {
  return sendEmail({
    to,
    subject: `Seu evento "${eventTitle}" foi publicado`,
    html: emailLayout(
      `Olá, ${escapeHtml(name)}!`,
      `<p>A administração aprovou e publicou o evento <strong>${escapeHtml(eventTitle)}</strong>.</p>
       <p>Ele já está no site e pode receber inscrições: <a href="${siteUrl()}/eventos/${slug}">ver o evento</a>.</p>
       <p>Você acompanha os inscritos em <a href="${siteUrl()}/membros">Área do Membro → Meus Eventos</a>.</p>`,
    ),
  });
}

/** E-mail aos administradores: um membro enviou um evento para publicação. */
export async function sendPublishRequestEmail(to: string, memberName: string, eventTitle: string, eventId: string) {
  return sendEmail({
    to,
    subject: `Evento aguardando publicação: ${eventTitle}`,
    html: emailLayout(
      'Olá!',
      `<p><strong>${escapeHtml(memberName)}</strong> terminou de montar o evento <strong>${escapeHtml(eventTitle)}</strong> e pediu a publicação.</p>
       <p><a href="${siteUrl()}/admin/eventos/${eventId}?aba=informacoes">Revisar e publicar</a></p>`,
    ),
  });
}

/** E-mail avisando que a inscrição foi recusada, com o motivo. */
export async function sendRejectionEmail(to: string, name: string, eventTitle: string, reason: string) {
  return sendEmail({
    to,
    subject: `Sua inscrição em "${eventTitle}" não foi aceita`,
    html: emailLayout(
      `Olá, ${escapeHtml(name)}.`,
      `<p>Sua inscrição no evento <strong>${escapeHtml(eventTitle)}</strong> não foi aceita pela organização.</p>
       <p><strong>Motivo:</strong> ${escapeHtml(reason)}</p>
       <p>Se tiver dúvidas, responda pelo formulário de contato do site.</p>`,
    ),
  });
}

export function siteUrl(): string {
  return (process.env.NEXTAUTH_URL || 'https://tropas-polares.vercel.app').replace(/\/$/, '');
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function emailLayout(greeting: string, body: string): string {
  return `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;color:#1e293b;max-width:600px;margin:0 auto;padding:20px">
    <h2 style="color:#0f172a">${greeting}</h2>${body}
    <p style="margin-top:24px">Abraços,<br><strong>Tropas Polares</strong></p>
    <p style="color:#94a3b8;font-size:12px;margin-top:24px">E-mail automático, não responda.</p>
  </body></html>`;
}

/** Cria a modalidade padrão "Inscrição" de um evento. */
export async function createDefaultTrack(eventId: string, membersOnly: boolean) {
  return prisma.eventTrack.create({
    data: { eventId, title: 'Inscrição', membersOnly, sortOrder: 0 },
  });
}
