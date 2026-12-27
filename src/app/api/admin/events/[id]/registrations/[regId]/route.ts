import { NextRequest } from 'next/server';
import type { Prisma, RegistrationStatus } from '@prisma/client';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { requireEventManager } from '@/lib/event-access';
import { registrationActionSchema } from '@/lib/validators/event';
import { effectiveFee } from '@/lib/event-fee';
import { logAudit } from '@/lib/audit';
import {
  ACTIVE_STATUSES,
  promoteFromWaitlist,
  REGISTRATION_STATUS_LABELS,
  sendRejectionEmail,
  sendRemovalEmail,
  spotsLeft,
} from '@/lib/event-registration';

export const dynamic = 'force-dynamic';

/**
 * PATCH /api/admin/events/[id]/registrations/[regId]
 * Admin: confirmar, recusar, retirar (com motivo e e-mail), reativar,
 * tirar da lista de espera ou marcar taxa paga. Tudo vai para a auditoria.
 * Inscrições nunca são apagadas.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string; regId: string } },
) {
  try {
    // Administrador ou membro dono do evento
    const manager = await requireEventManager(params.id);
    if (!manager.ok) return manager.response;

    const parsed = registrationActionSchema.safeParse(await request.json());
    if (!parsed.success) return apiError(parsed.error.errors[0]?.message || 'Ação inválida', 400);
    const input = parsed.data;

    const reg = await prisma.eventRegistration.findFirst({
      where: { id: params.regId, eventId: params.id },
      include: {
        event: { select: { id: true, title: true, isPaid: true, price: true, feeNote: true } },
        track: { select: { requiresApproval: true, feeAmount: true, feeNote: true } },
      },
    });
    if (!reg) return apiError('Inscrição não encontrada', 404);

    const actor = manager.actor;
    const wasActive = ACTIVE_STATUSES.includes(reg.status);
    let data: Prisma.EventRegistrationUpdateInput = {};
    let action = '';
    let summary = '';
    let nextStatus: RegistrationStatus | null = null;

    switch (input.action) {
      case 'confirm':
        if (reg.status === 'CONFIRMED') return apiError('Inscrição já confirmada', 400);
        if (!wasActive) {
          const left = await spotsLeft(reg.eventId, reg.trackId);
          if (left !== null && left <= 0) return apiError('Não há vagas. Aumente o limite ou retire alguém antes.', 409);
        }
        nextStatus = 'CONFIRMED';
        action = 'REGISTRATION_CONFIRM';
        summary = `Confirmou a inscrição de ${reg.name}`;
        break;
      case 'reject':
        if (reg.status === 'REJECTED') return apiError('Inscrição já recusada', 400);
        nextStatus = 'REJECTED';
        // O motivo fica no mesmo campo da retirada (aparece no detalhe e em "Minhas inscrições")
        data = { removedReason: input.reason, removedAt: new Date(), removedBy: actor.email || actor.name };
        action = 'REGISTRATION_REJECT';
        summary = `Recusou a inscrição de ${reg.name}. Motivo: ${input.reason}`;
        break;
      case 'remove':
        if (reg.status === 'REMOVED') return apiError('Participante já retirado', 400);
        nextStatus = 'REMOVED';
        data = { removedReason: input.reason, removedAt: new Date(), removedBy: actor.email || actor.name };
        action = 'REGISTRATION_REMOVE';
        summary = `Retirou ${reg.name} do evento. Motivo: ${input.reason}`;
        break;
      case 'restore': {
        if (!['REMOVED', 'REJECTED', 'CANCELLED'].includes(reg.status)) {
          return apiError('Só é possível reativar inscrições retiradas, recusadas ou canceladas', 400);
        }
        const left = await spotsLeft(reg.eventId, reg.trackId);
        nextStatus = left !== null && left <= 0 ? 'WAITLIST' : reg.track.requiresApproval ? 'PENDING' : 'CONFIRMED';
        data = { removedReason: null, removedAt: null, removedBy: null, cancelledAt: null };
        action = 'REGISTRATION_RESTORE';
        summary = `Reativou a inscrição de ${reg.name} (${REGISTRATION_STATUS_LABELS[nextStatus]})`;
        break;
      }
      case 'promote': {
        if (reg.status !== 'WAITLIST') return apiError('A inscrição não está na lista de espera', 400);
        const left = await spotsLeft(reg.eventId, reg.trackId);
        if (left !== null && left <= 0) return apiError('Não há vagas. Aumente o limite ou retire alguém antes.', 409);
        nextStatus = reg.track.requiresApproval ? 'PENDING' : 'CONFIRMED';
        action = 'REGISTRATION_PROMOTE';
        summary = `Tirou ${reg.name} da lista de espera`;
        break;
      }
      case 'fee':
        if (!effectiveFee(reg.event, reg.track)) return apiError('Esta modalidade não tem taxa', 400);
        if (reg.feePaid === input.paid) return apiSuccess({ ok: true });
        data = { feePaid: input.paid, feePaidAt: input.paid ? new Date() : null };
        action = 'REGISTRATION_FEE';
        summary = `${input.paid ? 'Marcou' : 'Desmarcou'} a taxa como paga para ${reg.name}`;
        break;
    }

    const updated = await prisma.eventRegistration.update({
      where: { id: reg.id },
      data: { ...data, ...(nextStatus ? { status: nextStatus } : {}) },
    });

    // Avisa a pessoa por e-mail (retirada ou recusa), com o motivo
    let emailSent: boolean | undefined;
    let emailNotConfigured = false;
    let emailError: string | undefined;
    if (input.action === 'remove' || input.action === 'reject') {
      const result =
        input.action === 'remove'
          ? await sendRemovalEmail(reg.email, reg.name, reg.event.title, input.reason)
          : await sendRejectionEmail(reg.email, reg.name, reg.event.title, input.reason);
      emailSent = result.success;
      emailNotConfigured = Boolean(result.notConfigured);
      emailError = result.success ? undefined : result.error;
    }

    const emailNote =
      emailSent === undefined
        ? ''
        : emailSent
          ? ' · e-mail enviado'
          : emailNotConfigured
            ? ' · e-mail NÃO enviado (SMTP não configurado)'
            : ` · e-mail NÃO enviado (${emailError ?? 'erro'})`;

    await logAudit({
      actor,
      action,
      entity: 'EventRegistration',
      entityId: reg.id,
      eventId: reg.eventId,
      summary: `${summary} (${reg.email}) em "${reg.event.title}"${emailNote}`,
      changes: {
        ...(nextStatus ? { status: { de: reg.status, para: nextStatus } } : {}),
        ...(input.action === 'fee' ? { taxaPaga: { de: reg.feePaid, para: input.paid } } : {}),
        ...(input.action === 'remove' || input.action === 'reject' ? { motivo: { de: null, para: input.reason } } : {}),
      },
    });

    // Saiu uma vaga: chama o próximo da lista de espera
    const nowActive = nextStatus ? ACTIVE_STATUSES.includes(nextStatus) : wasActive;
    if (wasActive && !nowActive) await promoteFromWaitlist(reg.eventId);

    return apiSuccess({ registration: updated, emailSent, emailNotConfigured, emailError });
  } catch (error) {
    console.error('PATCH /api/admin/events/[id]/registrations/[regId] error:', error);
    return apiError('Erro ao atualizar inscrição', 500);
  }
}
