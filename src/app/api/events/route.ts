import { NextRequest } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { createEventSchema } from '@/lib/validators/event';
import { eventDataFromInput } from '@/lib/event-data';
import { parseCalendarDate, slugify } from '@/lib/utils';
import { adminActor, logAudit } from '@/lib/audit';
import { ACTIVE_STATUSES } from '@/lib/event-registration';

/**
 * GET /api/events
 * Público: eventos publicados. ?all=true (rascunhos incluídos) exige admin.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all') === 'true';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '12') || 12));
    const filter = searchParams.get('filter'); // upcoming, past

    if (all) {
      const auth = await requireAuth();
      if (!auth.authenticated) return auth.response;
    }

    const now = new Date();
    const where: Prisma.EventWhereInput = {};
    if (!all) where.published = true;
    if (filter === 'upcoming') where.date = { gte: now };
    else if (filter === 'past') where.date = { lt: now };

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: { date: filter === 'past' ? 'desc' : 'asc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          _count: { select: { registrations: { where: { status: { in: ACTIVE_STATUSES } } } } },
        },
      }),
      prisma.event.count({ where }),
    ]);

    return apiSuccess({
      events,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('GET /api/events error:', error);
    return apiError('Erro ao buscar eventos', 500);
  }
}

async function uniqueSlug(base: string): Promise<string> {
  const slug = slugify(base) || 'evento';
  const exists = await prisma.event.findUnique({ where: { slug } });
  return exists ? `${slug}-${Date.now().toString(36)}` : slug;
}

/**
 * POST /api/events
 * Admin: cria evento (e ocorrências, se recorrente). Cada evento nasce com a
 * modalidade padrão "Inscrição".
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const validation = createEventSchema.safeParse(await request.json());
    if (!validation.success) {
      return apiError(validation.error.errors[0]?.message || 'Dados inválidos', 400);
    }
    const data = validation.data;
    if (data.registrationOpensAt && data.registrationClosesAt && data.registrationOpensAt > data.registrationClosesAt) {
      return apiError('A abertura das inscrições deve ser antes do encerramento', 400);
    }

    const slug = await uniqueSlug(data.title);
    const base = eventDataFromInput(data);
    const actor = adminActor(auth.user);

    // Só um evento em destaque na Home por vez (ocorrências recorrentes não entram)
    if (data.highlightOnHome) {
      await prisma.event.updateMany({ where: { highlightOnHome: true }, data: { highlightOnHome: false } });
    }

    const create = (extra: { slug: string; date: Date; featured: boolean; highlightOnHome?: boolean }) =>
      prisma.event.create({
        data: {
          ...base,
          title: data.title,
          description: data.description,
          time: data.time,
          location: data.location,
          responsibleName: data.responsibleName,
          ...extra,
          tracks: { create: { title: 'Inscrição', membersOnly: data.membersOnly } },
        },
      });

    const firstDate = parseCalendarDate(data.date);
    const event = await create({ slug, date: firstDate, featured: data.featured });
    await logAudit({
      actor,
      action: 'EVENT_CREATE',
      entity: 'Event',
      entityId: event.id,
      eventId: event.id,
      summary: `Evento "${event.title}" criado (${event.published ? 'publicado' : 'rascunho'})`,
    });

    // Recorrente: cria mais 7 ocorrências (8 no total)
    if (data.recurrence) {
      // Contas em UTC (meio-dia): o dia da semana não muda com o fuso do servidor
      const interval = data.recurrence === 'WEEKLY' ? 7 : 14;
      for (let i = 1; i <= 7; i++) {
        const nextDate = new Date(firstDate);
        if (data.recurrence === 'MONTHLY') {
          nextDate.setUTCMonth(nextDate.getUTCMonth() + i);
          // Dia 29-31 em mês curto: fica no último dia do mês (e não pula para o seguinte)
          if (nextDate.getUTCDate() !== firstDate.getUTCDate()) nextDate.setUTCDate(0);
        } else nextDate.setUTCDate(nextDate.getUTCDate() + interval * i);
        try {
          const occ = await create({ slug: `${slug}-${i + 1}`, date: nextDate, featured: false, highlightOnHome: false });
          await logAudit({
            actor,
            action: 'EVENT_CREATE',
            entity: 'Event',
            entityId: occ.id,
            eventId: occ.id,
            summary: `Ocorrência ${i + 1} de "${occ.title}" criada`,
          });
        } catch {
          // conflito de slug: ignora esta ocorrência
        }
      }
    }

    return apiSuccess(event, 201);
  } catch (error) {
    console.error('POST /api/events error:', error);
    return apiError('Erro ao criar evento', 500);
  }
}
