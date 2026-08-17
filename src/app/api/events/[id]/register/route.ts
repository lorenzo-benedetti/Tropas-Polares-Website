import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { eventRegistrationSchema } from '@/lib/validators/event';

/**
 * POST /api/events/[id]/register
 * Public: register for an event (RSVP)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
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

    // Check max participants
    if (event.maxParticipants && event._count.registrations >= event.maxParticipants) {
      return apiError('Evento lotado! Não há mais vagas disponíveis.', 400);
    }

    // Check if already registered
    const existingRegistration = await prisma.eventRegistration.findUnique({
      where: {
        eventId_email: {
          eventId: params.id,
          email: data.email,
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
        email: data.email,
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
    const { requireAuth } = await import('@/lib/auth-helpers');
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
