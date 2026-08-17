import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { updateEventSchema } from '@/lib/validators/event';
import { slugify } from '@/lib/utils';

/**
 * GET /api/events/[id]
 * Public: get event by id or slug
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const event = await prisma.event.findFirst({
      where: {
        OR: [{ id: params.id }, { slug: params.id }],
      },
      include: {
        _count: { select: { registrations: true } },
      },
    });

    if (!event) {
      return apiError('Evento não encontrado', 404);
    }

    return apiSuccess(event);
  } catch (error) {
    console.error('GET /api/events/[id] error:', error);
    return apiError('Erro ao buscar evento', 500);
  }
}

/**
 * PUT /api/events/[id]
 * Admin only: update event
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();
    const validation = updateEventSchema.safeParse(body);

    if (!validation.success) {
      return apiError(validation.error.errors[0]?.message || 'Dados inválidos', 400);
    }

    const data = validation.data;

    // Check if event exists
    const existing = await prisma.event.findUnique({ where: { id: params.id } });
    if (!existing) {
      return apiError('Evento não encontrado', 404);
    }

    // Update slug if title changed
    let slug = existing.slug;
    if (data.title && data.title !== existing.title) {
      slug = slugify(data.title);
      const slugExists = await prisma.event.findFirst({
        where: { slug, id: { not: params.id } },
      });
      if (slugExists) {
        slug = `${slug}-${Date.now().toString(36)}`;
      }
    }

    const event = await prisma.event.update({
      where: { id: params.id },
      data: {
        ...(data.title && { title: data.title }),
        ...(data.title && { slug }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.date && { date: new Date(data.date) }),
        ...(data.time && { time: data.time }),
        ...(data.location && { location: data.location }),
        ...(data.coverImage !== undefined && { coverImage: data.coverImage || null }),
        ...(data.maxParticipants !== undefined && { maxParticipants: data.maxParticipants || null }),
        ...(data.googleFormUrl !== undefined && { googleFormUrl: data.googleFormUrl || null }),
        ...(data.published !== undefined && { published: data.published }),
        ...(data.featured !== undefined && { featured: data.featured }),
      },
    });

    return apiSuccess(event);
  } catch (error) {
    console.error('PUT /api/events/[id] error:', error);
    return apiError('Erro ao atualizar evento', 500);
  }
}

/**
 * DELETE /api/events/[id]
 * Admin only: delete event
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const existing = await prisma.event.findUnique({ where: { id: params.id } });
    if (!existing) {
      return apiError('Evento não encontrado', 404);
    }

    await prisma.event.delete({ where: { id: params.id } });

    return apiSuccess({ message: 'Evento excluído com sucesso' });
  } catch (error) {
    console.error('DELETE /api/events/[id] error:', error);
    return apiError('Erro ao excluir evento', 500);
  }
}
