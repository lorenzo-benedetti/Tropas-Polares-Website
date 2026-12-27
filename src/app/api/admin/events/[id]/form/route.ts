import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { requireEventManager } from '@/lib/event-access';
import { logAudit } from '@/lib/audit';
import { FIELD_TYPE_VALUES, fieldHasOptions } from '@/lib/form-fields';
import { promoteFromWaitlist } from '@/lib/event-registration';

export const dynamic = 'force-dynamic';

const trackSchema = z.object({
  id: z.string().min(1), // id existente ou temporário ("new-...")
  title: z.string().trim().min(2, 'Nome da modalidade muito curto').max(120),
  description: z.string().trim().max(2000).optional().nullable(),
  membersOnly: z.boolean(),
  capacity: z.number().int().positive('Vagas da modalidade deve ser maior que zero').nullable(),
  requiresApproval: z.boolean(),
  generateCode: z.boolean(),
  registrationOpensAt: z
    .string()
    .nullable()
    .optional()
    .refine((v) => !v || !isNaN(Date.parse(v)), 'Data de abertura inválida'),
  registrationClosesAt: z
    .string()
    .nullable()
    .optional()
    .refine((v) => !v || !isNaN(Date.parse(v)), 'Data de encerramento inválida'),
  // Taxa só desta modalidade (null = sem taxa própria; vale a do evento, se houver)
  feeAmount: z.number().min(0, 'Taxa inválida').max(100000).nullable().optional(),
  feeNote: z.string().trim().max(300).nullable().optional(),
});

const fieldSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(2, 'Pergunta muito curta').max(300),
  type: z.enum(FIELD_TYPE_VALUES),
  options: z.array(z.string().trim().min(1).max(200)).max(60),
  required: z.boolean(),
  helpText: z.string().trim().max(500).optional().nullable(),
  trackIds: z.array(z.string().min(1)).max(20), // vazio = todas as modalidades
});

const formSchema = z.object({
  tracks: z.array(trackSchema).min(1, 'O evento precisa de pelo menos uma modalidade').max(20),
  fields: z.array(fieldSchema).max(60),
});

const isTemp = (id: string) => id.startsWith('new-');

/**
 * GET /api/admin/events/[id]/form
 * Admin: modalidades e campos livres do evento.
 */
export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Administrador ou membro dono do evento
    const manager = await requireEventManager(params.id);
    if (!manager.ok) return manager.response;

    const event = await prisma.event.findUnique({
      where: { id: params.id },
      include: {
        tracks: {
          orderBy: { sortOrder: 'asc' },
          include: { _count: { select: { registrations: true } } },
        },
        formFields: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!event) return apiError('Evento não encontrado', 404);

    return apiSuccess({
      tracks: event.tracks.map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        membersOnly: t.membersOnly,
        capacity: t.capacity,
        requiresApproval: t.requiresApproval,
        generateCode: t.generateCode,
        registrationOpensAt: t.registrationOpensAt,
        registrationClosesAt: t.registrationClosesAt,
        feeAmount: t.feeAmount,
        feeNote: t.feeNote,
        registrations: t._count.registrations,
      })),
      fields: event.formFields.map((f) => ({
        id: f.id,
        label: f.label,
        type: f.type,
        options: f.options,
        required: f.required,
        helpText: f.helpText,
        // Só ids que ainda existem (lista vazia = todas)
        trackIds: f.trackIds.filter((id) => event.tracks.some((t) => t.id === id)),
      })),
    });
  } catch (error) {
    console.error('GET /api/admin/events/[id]/form error:', error);
    return apiError('Erro ao carregar formulário', 500);
  }
}

/**
 * PUT /api/admin/events/[id]/form
 * Admin: salva o formulário inteiro (cria, altera e remove modalidades e campos).
 */
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Administrador ou membro dono do evento
    const manager = await requireEventManager(params.id);
    if (!manager.ok) return manager.response;

    const parsed = formSchema.safeParse(await request.json());
    if (!parsed.success) return apiError(parsed.error.errors[0]?.message || 'Formulário inválido', 400);
    const { tracks, fields } = parsed.data;

    for (const f of fields) {
      if (fieldHasOptions(f.type) && f.options.length < 2) {
        return apiError(`A pergunta "${f.label}" precisa de pelo menos 2 opções`, 400);
      }
      if (f.trackIds.some((id) => !tracks.some((t) => t.id === id))) {
        return apiError(`A pergunta "${f.label}" aponta para uma modalidade que não existe`, 400);
      }
    }

    const event = await prisma.event.findUnique({
      where: { id: params.id },
      include: {
        tracks: { include: { _count: { select: { registrations: true } } } },
        formFields: true,
      },
    });
    if (!event) return apiError('Evento não encontrado', 404);

    const existingTrackIds = new Set(event.tracks.map((t) => t.id));
    const existingFieldIds = new Set(event.formFields.map((f) => f.id));

    for (const t of tracks) {
      if (!isTemp(t.id) && !existingTrackIds.has(t.id)) return apiError('Modalidade inválida', 400);
    }
    for (const f of fields) {
      if (!isTemp(f.id) && !existingFieldIds.has(f.id)) return apiError('Pergunta inválida', 400);
    }

    const keptTrackIds = new Set(tracks.filter((t) => !isTemp(t.id)).map((t) => t.id));
    const removedTracks = event.tracks.filter((t) => !keptTrackIds.has(t.id));
    const blocked = removedTracks.find((t) => t._count.registrations > 0);
    if (blocked) {
      return apiError(
        `A modalidade "${blocked.title}" tem ${blocked._count.registrations} inscrição(ões) e não pode ser apagada.`,
        409,
      );
    }

    const keptFieldIds = new Set(fields.filter((f) => !isTemp(f.id)).map((f) => f.id));
    const removedFields = event.formFields.filter((f) => !keptFieldIds.has(f.id));

    const created: string[] = [];
    const changed: string[] = [];

    await prisma.$transaction(async (tx) => {
      // Modalidades
      const idMap = new Map<string, string>();
      for (let index = 0; index < tracks.length; index++) {
        const t = tracks[index]!;
        const data = {
          title: t.title,
          description: t.description || null,
          membersOnly: t.membersOnly,
          capacity: t.capacity,
          requiresApproval: t.requiresApproval,
          generateCode: t.generateCode,
          registrationOpensAt: t.registrationOpensAt ? new Date(t.registrationOpensAt) : null,
          registrationClosesAt: t.registrationClosesAt ? new Date(t.registrationClosesAt) : null,
          feeAmount: t.feeAmount ?? null,
          feeNote: t.feeAmount !== null && t.feeAmount !== undefined ? t.feeNote || null : null,
          sortOrder: index,
        };
        if (isTemp(t.id)) {
          const row = await tx.eventTrack.create({ data: { ...data, eventId: event.id } });
          idMap.set(t.id, row.id);
          created.push(`modalidade "${t.title}"`);
        } else {
          const before = event.tracks.find((x) => x.id === t.id)!;
          const diff = (Object.keys(data) as (keyof typeof data)[]).filter(
            (k) => k !== 'sortOrder' && JSON.stringify(before[k]) !== JSON.stringify(data[k]),
          );
          if (diff.length) changed.push(`modalidade "${t.title}" (${diff.join(', ')})`);
          await tx.eventTrack.update({ where: { id: t.id }, data });
          idMap.set(t.id, t.id);
        }
      }

      // Campos livres
      for (let index = 0; index < fields.length; index++) {
        const f = fields[index]!;
        const data = {
          label: f.label,
          type: f.type,
          options: fieldHasOptions(f.type) ? f.options : [],
          required: f.type === 'ACCEPT' ? true : f.required,
          helpText: f.helpText || null,
          // Todas as modalidades marcadas = lista vazia (vale também para modalidades criadas depois)
          trackIds:
            f.trackIds.length >= tracks.length
              ? []
              : Array.from(new Set(f.trackIds.map((id) => idMap.get(id)).filter((id): id is string => Boolean(id)))),
          sortOrder: index,
        };
        if (isTemp(f.id)) {
          await tx.eventFormField.create({ data: { ...data, eventId: event.id } });
          created.push(`pergunta "${f.label}"`);
        } else {
          const before = event.formFields.find((x) => x.id === f.id)!;
          const diff = (['label', 'type', 'options', 'required', 'helpText', 'trackIds'] as const).filter(
            (k) => JSON.stringify(before[k]) !== JSON.stringify(data[k]),
          );
          if (diff.length) changed.push(`pergunta "${f.label}" (${diff.join(', ')})`);
          await tx.eventFormField.update({ where: { id: f.id }, data });
        }
      }

      if (removedFields.length) await tx.eventFormField.deleteMany({ where: { id: { in: removedFields.map((f) => f.id) } } });
      if (removedTracks.length) await tx.eventTrack.deleteMany({ where: { id: { in: removedTracks.map((t) => t.id) } } });
    });

    const parts = [
      created.length && `criou ${created.join(', ')}`,
      changed.length && `alterou ${changed.join(', ')}`,
      removedTracks.length && `removeu modalidade(s) ${removedTracks.map((t) => `"${t.title}"`).join(', ')}`,
      removedFields.length && `removeu pergunta(s) ${removedFields.map((f) => `"${f.label}"`).join(', ')}`,
    ].filter(Boolean);

    if (parts.length) {
      await logAudit({
        actor: manager.actor,
        action: 'EVENT_FORM_UPDATE',
        entity: 'Event',
        entityId: event.id,
        eventId: event.id,
        summary: `Formulário de "${event.title}": ${parts.join('; ')}`,
      });
    }

    // Vagas de modalidade podem ter aumentado
    await promoteFromWaitlist(event.id);

    return apiSuccess({ message: 'Formulário salvo' });
  } catch (error) {
    console.error('PUT /api/admin/events/[id]/form error:', error);
    return apiError('Erro ao salvar formulário', 500);
  }
}
