import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { getGoogleIdentity } from '@/lib/identity';
import { ACTIVE_STATUSES } from '@/lib/event-registration';

export const dynamic = 'force-dynamic';

export type MemberEventStage = 'DRAFT' | 'AWAITING_PUBLICATION' | 'PUBLISHED' | 'FINISHED' | 'CANCELLED';

/**
 * GET /api/member/events
 * Membro: suas solicitações de evento (aguardando aprovação/recusadas) e os
 * eventos aprovados que ele gerencia, com a situação de cada um.
 */
export async function GET() {
  try {
    const identity = await getGoogleIdentity();
    if (!identity?.member) return apiError('Acesso restrito a membros', 401);
    const memberId = identity.member.id;

    const [requests, events] = await Promise.all([
      prisma.eventRequest.findMany({
        where: { memberId, status: { in: ['PENDING', 'REJECTED'] } },
        orderBy: { createdAt: 'desc' },
        select: { id: true, title: true, date: true, time: true, status: true, adminNotes: true, createdAt: true },
      }),
      prisma.event.findMany({
        where: { requestedByMemberId: memberId },
        orderBy: { date: 'desc' },
        select: {
          id: true,
          title: true,
          slug: true,
          date: true,
          time: true,
          location: true,
          published: true,
          publishRequestedAt: true,
          cancelledAt: true,
          maxParticipants: true,
          _count: { select: { registrations: { where: { status: { in: ACTIVE_STATUSES } } } } },
        },
      }),
    ]);

    const now = Date.now();
    return apiSuccess({
      requests,
      events: events.map((e) => {
        let stage: MemberEventStage = 'DRAFT';
        if (e.cancelledAt) stage = 'CANCELLED';
        else if (e.published && e.date.getTime() < now - 86400000) stage = 'FINISHED';
        else if (e.published) stage = 'PUBLISHED';
        else if (e.publishRequestedAt) stage = 'AWAITING_PUBLICATION';
        return {
          id: e.id,
          title: e.title,
          slug: e.slug,
          date: e.date,
          time: e.time,
          location: e.location,
          stage,
          registrations: e._count.registrations,
          maxParticipants: e.maxParticipants,
        };
      }),
    });
  } catch (error) {
    console.error('GET /api/member/events error:', error);
    return apiError('Erro ao buscar seus eventos', 500);
  }
}
