import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/logs
 * Get admin activity logs
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    if (auth.user?.role !== 'ADMIN') {
      return apiError('Acesso negado', 403);
    }

    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const adminId = searchParams.get('adminId');
    const action = searchParams.get('action');

    const where: any = {};
    if (adminId) where.adminId = adminId;
    if (action) where.action = action;

    const logs = await prisma.adminLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });

    const total = await prisma.adminLog.count({ where });

    return apiSuccess({
      logs,
      total,
      limit,
      offset,
    });
  } catch (error) {
    console.error('GET /api/admin/logs error:', error);
    return apiError('Erro ao listar logs', 500);
  }
}
