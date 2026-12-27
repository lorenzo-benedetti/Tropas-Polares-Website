import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { requireEventManager } from '@/lib/event-access';
import { logAudit } from '@/lib/audit';
import { sendPublishRequestEmail } from '@/lib/event-registration';
import { getSuperAdminEmails } from '@/lib/admin-access';

export const dynamic = 'force-dynamic';

/**
 * POST /api/member/events/[id]/publish
 * Membro dono: terminou de montar o evento e pede a publicação.
 * O evento só vai ao ar quando um administrador publicar.
 */
export async function POST(_request: Request, { params }: { params: { id: string } }) {
  try {
    const manager = await requireEventManager(params.id);
    if (!manager.ok) return manager.response;
    if (manager.isAdmin) return apiError('Administradores publicam direto na aba Informações.', 400);

    const event = await prisma.event.findUnique({
      where: { id: params.id },
      include: { _count: { select: { tracks: true } } },
    });
    if (!event) return apiError('Evento não encontrado', 404);
    if (event.published) return apiError('O evento já está publicado.', 400);
    if (event.publishRequestedAt) return apiError('A publicação já foi pedida. Aguarde a administração.', 400);

    // Conferência mínima antes de enviar
    const missing: string[] = [];
    if (!event.responsibleName.trim()) missing.push('nome do responsável');
    if (event.description.trim().length < 10) missing.push('descrição');
    if (event.registrationEnabled && event._count.tracks === 0) missing.push('modalidade de inscrição');
    if (missing.length) return apiError(`Antes de enviar, preencha: ${missing.join(', ')}.`, 400);

    await prisma.event.update({ where: { id: event.id }, data: { publishRequestedAt: new Date() } });

    await logAudit({
      actor: manager.actor,
      action: 'EVENT_PUBLISH_REQUEST',
      entity: 'Event',
      entityId: event.id,
      eventId: event.id,
      summary: `${manager.actor.name} pediu a publicação de "${event.title}"`,
    });

    // Avisa os administradores (principais + cadastrados)
    const admins = await prisma.user.findMany({ select: { email: true } });
    const emails = Array.from(new Set([...getSuperAdminEmails(), ...admins.map((a) => a.email.toLowerCase())]));
    await Promise.all(emails.map((to) => sendPublishRequestEmail(to, manager.actor.name, event.title, event.id)));

    return apiSuccess({ message: 'Enviado! A administração vai revisar e publicar o evento.' });
  } catch (error) {
    console.error('POST /api/member/events/[id]/publish error:', error);
    return apiError('Erro ao enviar para publicação', 500);
  }
}

/**
 * DELETE /api/member/events/[id]/publish
 * Membro dono: cancela o pedido de publicação (para continuar editando).
 */
export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  try {
    const manager = await requireEventManager(params.id);
    if (!manager.ok) return manager.response;

    const event = await prisma.event.findUnique({ where: { id: params.id }, select: { id: true, title: true, published: true, publishRequestedAt: true } });
    if (!event) return apiError('Evento não encontrado', 404);
    if (event.published || !event.publishRequestedAt) return apiError('Não há pedido de publicação pendente.', 400);

    await prisma.event.update({ where: { id: event.id }, data: { publishRequestedAt: null } });
    await logAudit({
      actor: manager.actor,
      action: 'EVENT_PUBLISH_CANCEL',
      entity: 'Event',
      entityId: event.id,
      eventId: event.id,
      summary: `${manager.actor.name} cancelou o pedido de publicação de "${event.title}"`,
    });
    return apiSuccess({ message: 'Pedido de publicação cancelado.' });
  } catch (error) {
    console.error('DELETE /api/member/events/[id]/publish error:', error);
    return apiError('Erro ao cancelar o pedido', 500);
  }
}
