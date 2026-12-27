import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { getGoogleIdentity } from '@/lib/identity';

export const dynamic = 'force-dynamic';

/**
 * GET /api/member/registrations
 * Inscrições da conta Google logada (membro ou visitante), da mais recente para a mais antiga.
 */
export async function GET() {
  try {
    const identity = await getGoogleIdentity();
    if (!identity) return apiError('Não autenticado', 401);

    const registrations = await prisma.eventRegistration.findMany({
      where: { email: identity.email },
      orderBy: { event: { date: 'desc' } },
      take: 100,
      select: {
        id: true,
        status: true,
        validationCode: true,
        createdAt: true,
        feePaid: true,
        removedReason: true,
        track: { select: { id: true, title: true } },
        event: {
          select: { id: true, title: true, slug: true, date: true, time: true, location: true, published: true, isPaid: true },
        },
      },
    });

    return apiSuccess({ registrations: registrations.filter((r) => r.event.published) });
  } catch (error) {
    console.error('GET /api/member/registrations error:', error);
    return apiError('Erro ao buscar inscrições', 500);
  }
}
