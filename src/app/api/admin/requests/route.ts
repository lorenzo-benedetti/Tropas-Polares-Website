import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { parseCalendarDate, slugify } from '@/lib/utils';
import { revalidatePath } from 'next/cache';
import { adminActor, logAudit } from '@/lib/audit';

/**
 * GET /api/admin/requests
 * Admin: list pending member photos and event requests
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'all'; // all, photos, events
    const status = searchParams.get('status'); // PENDING, APPROVED, REJECTED, or null for all

    // Build where clause - if no status param, return all (history)
    const where = status ? { status: status as any } : {};

    const results: any = {};

    if (type === 'all' || type === 'photos') {
      results.photos = await prisma.memberPhoto.findMany({
        where,
        include: { member: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
      });
    }

    if (type === 'all' || type === 'events') {
      results.eventRequests = await prisma.eventRequest.findMany({
        where,
        include: { member: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
      });
    }

    return apiSuccess(results);
  } catch (error) {
    console.error('GET /api/admin/requests error:', error);
    return apiError('Erro ao buscar solicitações', 500);
  }
}

/**
 * PATCH /api/admin/requests
 * Admin: approve or reject a photo or event request
 */
export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();
    const { id, type, action, adminNotes } = body;
    // type: 'photo' | 'event'
    // action: 'approve' | 'reject'

    if (!id || !type || !action) {
      return apiError('id, type e action são obrigatórios', 400);
    }

    const newStatus = action === 'approve' ? 'APPROVED' : 'REJECTED';

    if (type === 'photo') {
      const photo = await prisma.memberPhoto.update({
        where: { id },
        data: { status: newStatus },
      });

      // If approved, add to gallery with admin-defined title and category
      if (action === 'approve') {
        await prisma.galleryImage.create({
          data: {
            url: photo.url,
            title: body.photoTitle || photo.title || 'Sem título',
            category: body.photoCategory || 'miniaturas',
          },
        });
      }

      revalidatePath('/admin/solicitacoes');
      revalidatePath('/admin/galeria');
      return apiSuccess({ message: `Foto ${action === 'approve' ? 'aprovada e adicionada à galeria' : 'rejeitada'}` });
    }

    if (type === 'event') {
      const eventRequest = await prisma.eventRequest.update({
        where: { id },
        data: {
          status: newStatus,
          adminNotes: adminNotes || null,
        },
        include: { member: true },
      });

      // If approved, create the actual event
      if (action === 'approve') {
        const eventData = body.eventData || {};
        const finalTitle = eventData.title || eventRequest.title;
        const finalDescription = eventData.description || eventRequest.description;
        const finalDate = eventData.date || eventRequest.date;
        const finalTime = eventData.time || eventRequest.time || '14:30';
        const finalLocation = eventData.location || 'R. Mal. Deodoro, 2413 - Alto da XV, Curitiba/PR';

        let slug = slugify(finalTitle);
        const existingSlug = await prisma.event.findUnique({ where: { slug } });
        if (existingSlug) {
          slug = `${slug}-${Date.now().toString(36)}`;
        }

        // Nasce como RASCUNHO: o admin revisa e publica na página do evento
        const created = await prisma.event.create({
          data: {
            title: finalTitle,
            slug,
            description: finalDescription,
            date: parseCalendarDate(finalDate),
            time: finalTime,
            location: finalLocation,
            responsibleName: eventRequest.member.name,
            requestedByMemberId: eventRequest.memberId,
            published: false,
            tracks: { create: { title: 'Inscrição' } },
          },
        });

        await logAudit({
          actor: adminActor(auth.user),
          action: 'EVENT_CREATE',
          entity: 'Event',
          entityId: created.id,
          eventId: created.id,
          summary: `Aprovou a solicitação de ${eventRequest.member.name}: evento "${created.title}" criado como rascunho`,
        });
      }

      revalidatePath('/admin/solicitacoes');
      revalidatePath('/admin/eventos');
      revalidatePath('/eventos');
      return apiSuccess({
        message:
          action === 'approve'
            ? 'Solicitação aprovada. O evento foi criado como rascunho: revise e publique em Eventos.'
            : 'Solicitação de evento rejeitada',
      });
    }

    return apiError('Tipo inválido', 400);
  } catch (error) {
    console.error('PATCH /api/admin/requests error:', error);
    return apiError('Erro ao processar solicitação', 500);
  }
}
