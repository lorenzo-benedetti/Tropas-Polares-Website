import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { updateEventSchema } from '@/lib/validators/event';
import { slugify } from '@/lib/utils';
import { adminActor, diffFields, logAudit } from '@/lib/audit';
import { ADMIN_ONLY_EVENT_FIELDS, requireEventManager } from '@/lib/event-access';
import { sendEventPublishedEmail } from '@/lib/event-registration';
import { ACTIVE_STATUSES, promoteFromWaitlist } from '@/lib/event-registration';
import { eventDataFromInput } from '@/lib/event-data';

const AUDITED_FIELDS = [
  'title', 'description', 'date', 'time', 'location', 'responsibleName', 'coverImage',
  'maxParticipants', 'googleFormUrl', 'published', 'featured', 'membersOnly', 'isPaid', 'price',
  'feeNote', 'recurrence', 'recurrenceDay', 'registrationEnabled', 'registrationOpensAt',
  'registrationClosesAt', 'waitlistEnabled', 'showParticipants', 'highlightOnHome', 'regulationText',
  'regulationPdfUrl',
] as const;

/**
 * GET /api/events/[id]
 * Público: evento publicado por id ou slug (sem dados de inscritos).
 */
export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const event = await prisma.event.findFirst({
      where: { OR: [{ id: params.id }, { slug: params.id }], published: true },
      include: { _count: { select: { registrations: { where: { status: { in: ACTIVE_STATUSES } } } } } },
    });
    if (!event) return apiError('Evento não encontrado', 404);
    return apiSuccess(event);
  } catch (error) {
    console.error('GET /api/events/[id] error:', error);
    return apiError('Erro ao buscar evento', 500);
  }
}

/**
 * PUT /api/events/[id]
 * Admin: atualiza o evento. Grava na auditoria o "antes → depois" de cada campo.
 */
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const manager = await requireEventManager(params.id);
    if (!manager.ok) return manager.response;

    const validation = updateEventSchema.safeParse(await request.json());
    if (!validation.success) {
      return apiError(validation.error.errors[0]?.message || 'Dados inválidos', 400);
    }
    const data = validation.data;

    const existing = await prisma.event.findUnique({ where: { id: params.id } });
    if (!existing) return apiError('Evento não encontrado', 404);

    const opens = data.registrationOpensAt !== undefined ? data.registrationOpensAt : existing.registrationOpensAt;
    const closes = data.registrationClosesAt !== undefined ? data.registrationClosesAt : existing.registrationClosesAt;
    if (opens && closes && opens > closes) {
      return apiError('A abertura das inscrições deve ser antes do encerramento', 400);
    }

    const update = eventDataFromInput(data);
    // Membro dono não publica, não destaca na Home: isso é do administrador
    if (!manager.isAdmin) {
      for (const field of ADMIN_ONLY_EVENT_FIELDS) delete (update as Record<string, unknown>)[field];
      delete data.highlightOnHome;
    }
    // Admin publicou: limpa o pedido de publicação do membro
    const publishingNow = manager.isAdmin && data.published === true && !existing.published;

    let slug = existing.slug;
    if (data.title && data.title !== existing.title) {
      slug = slugify(data.title) || existing.slug;
      const taken = await prisma.event.findFirst({ where: { slug, id: { not: params.id } } });
      if (taken) slug = `${slug}-${Date.now().toString(36)}`;
    }

    // Só um evento em destaque na Home por vez
    let unhighlighted: { id: string; title: string }[] = [];
    if (data.highlightOnHome === true && !existing.highlightOnHome) {
      unhighlighted = await prisma.event.findMany({
        where: { highlightOnHome: true, id: { not: params.id } },
        select: { id: true, title: true },
      });
      await prisma.event.updateMany({ where: { highlightOnHome: true, id: { not: params.id } }, data: { highlightOnHome: false } });
    }

    const event = await prisma.event.update({
      where: { id: params.id },
      data: { ...update, slug, ...(publishingNow ? { publishRequestedAt: null } : {}) },
    });

    // Avisa o membro dono que o evento dele foi publicado
    if (publishingNow && existing.requestedByMemberId) {
      const owner = await prisma.member.findUnique({
        where: { id: existing.requestedByMemberId },
        select: { name: true, email: true },
      });
      if (owner) await sendEventPublishedEmail(owner.email, owner.name, event.title, event.slug);
    }

    for (const other of unhighlighted) {
      await logAudit({
        actor: manager.actor,
        action: 'EVENT_UPDATE',
        entity: 'Event',
        entityId: other.id,
        eventId: other.id,
        summary: `"${other.title}" saiu do destaque da Home (substituído por "${event.title}")`,
        changes: { highlightOnHome: { de: true, para: false } },
      });
    }

    // Evento com uma só modalidade: "só membros" do evento vale para ela.
    // Com várias, cada modalidade tem o próprio controle (aba Formulário).
    if (data.membersOnly !== undefined && data.membersOnly !== existing.membersOnly) {
      const trackCount = await prisma.eventTrack.count({ where: { eventId: params.id } });
      if (trackCount === 1) {
        await prisma.eventTrack.updateMany({ where: { eventId: params.id }, data: { membersOnly: data.membersOnly } });
      }
    }

    const changes = diffFields(
      existing as unknown as Record<string, unknown>,
      update as Record<string, unknown>,
      [...AUDITED_FIELDS],
    );
    if (changes) {
      await logAudit({
        actor: manager.actor,
        action: publishingNow ? 'EVENT_PUBLISH' : 'EVENT_UPDATE',
        entity: 'Event',
        entityId: event.id,
        eventId: event.id,
        summary: publishingNow
          ? `Evento "${event.title}" publicado${existing.requestedByMemberId ? ' (evento de membro aprovado para publicação)' : ''}`
          : `Evento "${event.title}" alterado: ${Object.keys(changes).join(', ')}`,
        changes,
      });
    }

    // Aumentou o limite de vagas: libera a lista de espera
    if (data.maxParticipants !== undefined && data.maxParticipants !== existing.maxParticipants) {
      await promoteFromWaitlist(event.id);
    }

    return apiSuccess(event);
  } catch (error) {
    console.error('PUT /api/events/[id] error:', error);
    return apiError('Erro ao atualizar evento', 500);
  }
}

/**
 * DELETE /api/events/[id]
 * Admin: exclui o evento (e inscrições). O registro fica na auditoria,
 * com a quantidade de inscrições que existiam.
 */
export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const existing = await prisma.event.findUnique({
      where: { id: params.id },
      include: { _count: { select: { registrations: true } } },
    });
    if (!existing) return apiError('Evento não encontrado', 404);

    await prisma.event.delete({ where: { id: params.id } });

    await logAudit({
      actor: adminActor(auth.user),
      action: 'EVENT_DELETE',
      entity: 'Event',
      entityId: existing.id,
      eventId: existing.id,
      summary: `Evento "${existing.title}" (${existing.date.toISOString().slice(0, 10)}) excluído com ${existing._count.registrations} inscrição(ões)`,
    });

    return apiSuccess({ message: 'Evento excluído com sucesso' });
  } catch (error) {
    console.error('DELETE /api/events/[id] error:', error);
    return apiError('Erro ao excluir evento', 500);
  }
}
