import { NextRequest, NextResponse } from 'next/server';
import type { Prisma, RegistrationStatus } from '@prisma/client';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { requireEventManager } from '@/lib/event-access';
import { logAudit } from '@/lib/audit';
import { buildCsv, csvFileName } from '@/lib/csv';
import { REGISTRATION_STATUS_LABELS } from '@/lib/event-registration';
import { effectiveFee } from '@/lib/event-fee';
import { emailConfigured } from '@/lib/email';

export const dynamic = 'force-dynamic';

const STATUSES: RegistrationStatus[] = ['PENDING', 'CONFIRMED', 'REJECTED', 'WAITLIST', 'CANCELLED', 'REMOVED'];

function formatAnswer(value: unknown): string {
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
  return value === null || value === undefined ? '' : String(value);
}

/**
 * GET /api/admin/events/[id]/registrations?status=&trackId=&q=&format=csv
 * Admin: inscritos do evento (JSON ou CSV). A exportação fica na auditoria.
 */
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Administrador ou membro dono do evento
    const manager = await requireEventManager(params.id);
    if (!manager.ok) return manager.response;

    const event = await prisma.event.findUnique({
      where: { id: params.id },
      include: {
        tracks: { orderBy: { sortOrder: 'asc' } },
        formFields: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!event) return apiError('Evento não encontrado', 404);

    const { searchParams } = new URL(request.url);
    const status = STATUSES.find((s) => s === searchParams.get('status'));
    const trackId = searchParams.get('trackId') || undefined;
    const q = searchParams.get('q')?.trim();

    const where: Prisma.EventRegistrationWhereInput = {
      eventId: event.id,
      ...(status ? { status } : {}),
      ...(trackId ? { trackId } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
              { phone: { contains: q } },
              { validationCode: { contains: q } },
            ],
          }
        : {}),
    };

    const registrations = await prisma.eventRegistration.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      include: { track: { select: { id: true, title: true, feeAmount: true, feeNote: true } }, member: { select: { id: true } } },
    });

    // Taxa: da modalidade ou do evento (informativa)
    const feeOf = (r: (typeof registrations)[number]) => effectiveFee(event, r.track);
    const anyFee = event.isPaid || event.tracks.some((t) => t.feeAmount !== null);
    const feeColumns = (r: (typeof registrations)[number]) => {
      const fee = feeOf(r);
      if (!fee) return ['Sem taxa', ''];
      return [fee.amount !== null ? fee.amount.toFixed(2).replace('.', ',') : 'Sim', r.feePaid ? 'Sim' : 'Não'];
    };

    if (searchParams.get('format') === 'csv') {
      const fields = event.formFields;
      const header = [
        'Nº', 'Nome', 'E-mail', 'Celular', 'Membro', 'Modalidade', 'Status', 'Data da inscrição',
        ...(anyFee ? ['Taxa', 'Taxa paga'] : []),
        'Código', 'Motivo (retirada/recusa)', 'Retirado/recusado por', 'Retirado/recusado em',
        ...fields.map((f) => f.label),
      ];
      const rows = registrations.map((r, i) => {
        const answers = (r.answers ?? {}) as Record<string, unknown>;
        return [
          i + 1,
          r.name,
          r.email,
          r.phone ?? '',
          r.member ? 'Sim' : 'Não',
          r.track.title,
          REGISTRATION_STATUS_LABELS[r.status],
          r.createdAt.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
          ...(anyFee ? feeColumns(r) : []),
          r.validationCode ?? '',
          r.removedReason ?? '',
          r.removedBy ?? '',
          r.removedAt ? r.removedAt.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '',
          ...fields.map((f) => formatAnswer(answers[f.id])),
        ];
      });

      await logAudit({
        actor: manager.actor,
        action: 'REGISTRATIONS_EXPORT',
        entity: 'Event',
        entityId: event.id,
        eventId: event.id,
        summary: `Exportou ${registrations.length} inscrição(ões) de "${event.title}" em CSV`,
      });

      return new NextResponse(buildCsv(header, rows), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${csvFileName(event.title)}"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    // Contadores (todas as inscrições, sem filtro)
    const grouped = await prisma.eventRegistration.groupBy({
      by: ['status'],
      where: { eventId: event.id },
      _count: { _all: true },
    });
    const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<RegistrationStatus, number>;
    for (const g of grouped) counts[g.status] = g._count._all;

    return apiSuccess({
      emailConfigured: emailConfigured(),
      event: {
        id: event.id,
        title: event.title,
        maxParticipants: event.maxParticipants,
        isPaid: anyFee,
        waitlistEnabled: event.waitlistEnabled,
        tracks: event.tracks.map((t) => ({ id: t.id, title: t.title, capacity: t.capacity })),
        formFields: event.formFields.map((f) => ({ id: f.id, label: f.label, type: f.type })),
      },
      counts,
      registrations: registrations.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        phone: r.phone,
        status: r.status,
        isMember: Boolean(r.member),
        track: r.track,
        answers: r.answers,
        validationCode: r.validationCode,
        feePaid: r.feePaid,
        hasFee: Boolean(feeOf(r)),
        feePaidAt: r.feePaidAt,
        removedReason: r.removedReason,
        removedBy: r.removedBy,
        removedAt: r.removedAt,
        cancelledAt: r.cancelledAt,
        createdAt: r.createdAt,
      })),
    });
  } catch (error) {
    console.error('GET /api/admin/events/[id]/registrations error:', error);
    return apiError('Erro ao buscar inscrições', 500);
  }
}
