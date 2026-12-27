import { randomInt } from 'crypto';
import { NextRequest } from 'next/server';
import { Prisma, type RegistrationStatus } from '@prisma/client';
import { fieldsForTrack, validateAnswers } from '@/lib/form-fields';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { getGoogleIdentity } from '@/lib/identity';
import { eventRegistrationSchema } from '@/lib/validators/event';
import { logAudit, type AuditActor } from '@/lib/audit';
import {
  ACTIVE_STATUSES,
  createDefaultTrack,
  formatBrt,
  promoteFromWaitlist,
  registrationWindow,
  spotsLeft,
  trackWindow,
} from '@/lib/event-registration';

export const dynamic = 'force-dynamic';

function participantActor(identity: { email: string; name: string; member: { id: string } | null }): AuditActor {
  return {
    type: identity.member ? 'MEMBER' : 'PUBLIC',
    id: identity.member?.id ?? null,
    name: identity.name,
    email: identity.email,
  };
}

async function findEvent(idOrSlug: string) {
  return prisma.event.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }], published: true },
    include: {
      tracks: { orderBy: { sortOrder: 'asc' } },
      formFields: { orderBy: { sortOrder: 'asc' } },
    },
  });
}

/** Código de 6 dígitos (RNG criptográfico). */
function sixDigitCode(): string {
  return String(randomInt(100000, 1000000));
}

/**
 * GET /api/events/[id]/register
 * Situação da inscrição de quem está logado (para a página do evento).
 */
export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const identity = await getGoogleIdentity();
    if (!identity) return apiSuccess({ loggedIn: false, registrations: [] });
    const event = await findEvent(params.id);
    if (!event) return apiError('Evento não encontrado', 404);
    const registrations = await prisma.eventRegistration.findMany({
      where: { eventId: event.id, email: identity.email },
      select: { id: true, trackId: true, status: true, createdAt: true, validationCode: true },
    });
    return apiSuccess({
      loggedIn: true,
      isMember: Boolean(identity.member),
      name: identity.name,
      email: identity.email,
      registrations,
    });
  } catch (error) {
    console.error('GET /api/events/[id]/register error:', error);
    return apiError('Erro ao consultar inscrição', 500);
  }
}

/**
 * POST /api/events/[id]/register
 * Inscrição com conta Google. Nome e e-mail vêm do Google; celular é obrigatório.
 * Sem vaga: entra na lista de espera (se habilitada).
 */
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const identity = await getGoogleIdentity();
    if (!identity) return apiError('Entre com a sua conta Google para se inscrever.', 401);

    const validation = eventRegistrationSchema.safeParse(await request.json());
    if (!validation.success) {
      return apiError(validation.error.errors[0]?.message || 'Dados inválidos', 400);
    }
    const data = validation.data;

    const event = await findEvent(params.id);
    if (!event) return apiError('Evento não encontrado', 404);

    const window = registrationWindow(event);
    if (window === 'disabled') return apiError('Este evento não recebe inscrições pelo site.', 403);
    if (window === 'upcoming') return apiError('As inscrições ainda não abriram.', 403);
    if (window === 'closed') return apiError('As inscrições deste evento foram encerradas.', 403);

    // Evento antigo sem modalidade: cria a padrão na hora
    if (event.tracks.length === 0) event.tracks.push(await createDefaultTrack(event.id, event.membersOnly));

    const track = data.trackId ? event.tracks.find((t) => t.id === data.trackId) : event.tracks[0];
    if (!track) return apiError('Modalidade de inscrição inválida', 400);

    // Período próprio da modalidade
    const tWindow = trackWindow(event, track);
    if (tWindow === 'upcoming') {
      return apiError(
        `As inscrições de "${track.title}" abrem em ${track.registrationOpensAt ? formatBrt(track.registrationOpensAt) : 'breve'}.`,
        403,
      );
    }
    if (tWindow === 'closed') return apiError(`As inscrições de "${track.title}" foram encerradas.`, 403);

    if ((event.membersOnly || track.membersOnly) && !identity.member) {
      return apiError('Este evento é exclusivo para membros cadastrados.', 403);
    }

    const existing = await prisma.eventRegistration.findUnique({
      where: { trackId_email: { trackId: track.id, email: identity.email } },
    });

    if (existing) {
      if (existing.status === 'REMOVED') {
        return apiError('Sua inscrição foi retirada pela organização. Fale com a diretoria.', 403);
      }
      if (existing.status === 'REJECTED') {
        return apiError('Sua inscrição foi recusada pela organização. Fale com a diretoria.', 403);
      }
      if (existing.status !== 'CANCELLED') {
        return apiError('Você já está inscrito neste evento.', 409);
      }
    }

    // Perguntas extras desta modalidade (validação no servidor)
    const checked = validateAnswers(fieldsForTrack(event.formFields, track.id), data.answers);
    if (!checked.ok) return apiError(checked.error, 400);

    // Vagas e lista de espera
    const left = await spotsLeft(event.id, track.id);
    let status: RegistrationStatus;
    if (left !== null && left <= 0) {
      if (!event.waitlistEnabled) return apiError('Evento lotado! Não há mais vagas.', 409);
      status = 'WAITLIST';
    } else {
      status = track.requiresApproval ? 'PENDING' : 'CONFIRMED';
    }

    const fields = {
      name: data.name,
      phone: data.phone,
      memberId: identity.member?.id ?? null,
      status,
      answers: checked.answers,
      cancelledAt: null,
    };

    // Reinscrição após cancelamento reaproveita o registro (mantém o histórico na auditoria).
    // Código de 6 dígitos: mantém o anterior; senão gera um novo (repete se colidir).
    let registration: Awaited<ReturnType<typeof prisma.eventRegistration.create>> | null = null;
    for (let attempt = 0; attempt < 8 && !registration; attempt++) {
      const validationCode = track.generateCode ? existing?.validationCode ?? sixDigitCode() : null;
      try {
        registration = existing
          ? await prisma.eventRegistration.update({
              where: { id: existing.id },
              data: { ...fields, validationCode, createdAt: new Date() },
            })
          : await prisma.eventRegistration.create({
              data: { ...fields, validationCode, eventId: event.id, trackId: track.id, email: identity.email },
            });
      } catch (error) {
        const collision =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002' &&
          String(error.meta?.target ?? '').includes('validation_code');
        if (!collision) throw error;
      }
    }
    if (!registration) return apiError('Não foi possível gerar o código. Tente novamente.', 500);

    await logAudit({
      actor: participantActor(identity),
      action: status === 'WAITLIST' ? 'REGISTRATION_WAITLIST' : 'REGISTRATION_CREATE',
      entity: 'EventRegistration',
      entityId: registration.id,
      eventId: event.id,
      summary:
        status === 'WAITLIST'
          ? `${data.name} entrou na lista de espera de "${event.title}"`
          : `${data.name} se inscreveu em "${event.title}"${track.title !== 'Inscrição' ? ` (${track.title})` : ''}`,
    });

    const message =
      status === 'WAITLIST'
        ? 'O evento está lotado. Você entrou na lista de espera e será avisado por e-mail se abrir uma vaga.'
        : status === 'PENDING'
          ? 'Inscrição enviada! Ela será confirmada pela organização.'
          : 'Inscrição confirmada!';

    return apiSuccess(
      { message, status, id: registration.id, trackId: track.id, validationCode: registration.validationCode },
      201,
    );
  } catch (error) {
    console.error('POST /api/events/[id]/register error:', error);
    return apiError('Erro ao realizar inscrição', 500);
  }
}

/**
 * DELETE /api/events/[id]/register
 * O próprio participante cancela a inscrição. Libera a vaga para a lista de espera.
 */
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const identity = await getGoogleIdentity();
    if (!identity) return apiError('Entre com a sua conta Google.', 401);

    const event = await findEvent(params.id);
    if (!event) return apiError('Evento não encontrado', 404);

    const body = (await request.json().catch(() => ({}))) as { trackId?: string };
    const registration = await prisma.eventRegistration.findFirst({
      where: {
        eventId: event.id,
        email: identity.email,
        ...(body.trackId ? { trackId: body.trackId } : {}),
        status: { in: [...ACTIVE_STATUSES, 'WAITLIST'] },
      },
    });
    if (!registration) return apiError('Você não tem inscrição ativa neste evento.', 404);

    await prisma.eventRegistration.update({
      where: { id: registration.id },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });

    await logAudit({
      actor: participantActor(identity),
      action: 'REGISTRATION_CANCEL',
      entity: 'EventRegistration',
      entityId: registration.id,
      eventId: event.id,
      summary: `${registration.name} cancelou a inscrição em "${event.title}"`,
      changes: { status: { de: registration.status, para: 'CANCELLED' } },
    });

    if (registration.status !== 'WAITLIST') await promoteFromWaitlist(event.id);

    return apiSuccess({ message: 'Inscrição cancelada.' });
  } catch (error) {
    console.error('DELETE /api/events/[id]/register error:', error);
    return apiError('Erro ao cancelar inscrição', 500);
  }
}
