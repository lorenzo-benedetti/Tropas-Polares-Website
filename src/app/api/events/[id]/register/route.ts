import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess, requireAuth } from '@/lib/auth-helpers';
import { getGoogleIdentity } from '@/lib/identity';
import { eventRegistrationSchema } from '@/lib/validators/event';

/**
 * POST /api/events/[id]/register
 * Exige login com conta Google (e-mail verificado).
 * Eventos marcados como "somente membros" exigem e-mail cadastrado como membro ativo.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const identity = await getGoogleIdentity();
    if (!identity) {
      return apiError('Entre com a sua conta Google para se inscrever.', 401);
    }

    const body = await request.json();
    const validation = eventRegistrationSchema.safeParse(body);

    if (!validation.success) {
      return apiError(validation.error.errors[0]?.message || 'Dados inválidos', 400);
    }

    const data = validation.data;

    // Check if event exists and is published
    const event = await prisma.event.findFirst({
      where: { id: params.id, published: true },
      include: { _count: { select: { registrations: true } } },
    });

    if (!event) {
      return apiError('Evento não encontrado', 404);
    }

    if (event.membersOnly && !identity.member) {
      return apiError('Este evento é exclusivo para membros cadastrados.', 403);
    }

    // O e-mail é sempre o da conta Google verificada (não vem do formulário)
    const email = identity.email;

    // Check max participants
    if (event.maxParticipants && event._count.registrations >= event.maxParticipants) {
      return apiError('Evento lotado! Não há mais vagas disponíveis.', 400);
    }

    // Check if already registered
    const existingRegistration = await prisma.eventRegistration.findUnique({
      where: {
        eventId_email: {
          eventId: params.id,
          email,
        },
      },
    });

    if (existingRegistration) {
      return apiError('Este email já está inscrito neste evento', 400);
    }

    // Create registration
    const registration = await prisma.eventRegistration.create({
      data: {
        eventId: params.id,
        name: data.name,
        email,
        memberId: identity.member?.id ?? null,
        phone: data.phone || null,
        paymentProofUrl: data.paymentProofUrl || null,
        status: event.isPaid ? 'PENDING' : 'CONFIRMED',
      },
    });

    return apiSuccess(
      {
        message: event.isPaid
          ? 'Inscrição enviada! Será confirmada após verificação do comprovante.'
          : 'Inscrição realizada com sucesso!',
        registration,
      },
      201,
    );
  } catch (error) {
    console.error('POST /api/events/[id]/register error:', error);
    return apiError('Erro ao realizar inscrição', 500);
  }
}

/**
 * GET /api/events/[id]/register
 * Admin only: get registrations for an event
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const registrations = await prisma.eventRegistration.findMany({
      where: { eventId: params.id },
      orderBy: { createdAt: 'desc' },
    });

    return apiSuccess({ registrations, total: registrations.length });
  } catch (error) {
    console.error('GET /api/events/[id]/register error:', error);
    return apiError('Erro ao buscar inscrições', 500);
  }
}

/**
 * PATCH /api/events/[id]/register
 * Admin: update registration status (confirm/reject)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();
    const { registrationId, status } = body;

    if (!registrationId || !status) {
      return apiError('registrationId e status são obrigatórios', 400);
    }

    const registration = await prisma.eventRegistration.update({
      where: { id: registrationId },
      data: { status },
    });

    return apiSuccess({ registration });
  } catch (error) {
    console.error('PATCH /api/events/[id]/register error:', error);
    return apiError('Erro ao atualizar inscrição', 500);
  }
}

/**
 * DELETE /api/events/[id]/register
 * Admin: remove a registration
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();
    const { registrationId } = body;

    if (!registrationId) {
      return apiError('registrationId é obrigatório', 400);
    }

    await prisma.eventRegistration.delete({ where: { id: registrationId } });
    return apiSuccess({ message: 'Inscrição removida' });
  } catch (error) {
    console.error('DELETE /api/events/[id]/register error:', error);
    return apiError('Erro ao remover inscrição', 500);
  }
}
