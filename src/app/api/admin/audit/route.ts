import { NextRequest, NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess, requireAuth } from '@/lib/auth-helpers';
import { requireEventManager } from '@/lib/event-access';
import { requireCampaignManager } from '@/lib/campaign-access';
import { AUDIT_ACTION_LABELS } from '@/lib/audit';
import { buildCsv } from '@/lib/csv';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/audit?eventId=&q=&action=&from=&to=&limit=&format=csv
 * Admin: consulta (somente leitura) da auditoria.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const eventId = searchParams.get('eventId') || undefined;
    const campaignId = searchParams.get('campaignId') || undefined;

    // Auditoria geral: só administrador. De um evento/campanha: administrador ou o membro dono
    if (eventId) {
      const manager = await requireEventManager(eventId);
      if (!manager.ok) return manager.response;
    } else if (campaignId) {
      const manager = await requireCampaignManager(campaignId);
      if (!manager.ok) return manager.response;
    } else {
      const auth = await requireAuth();
      if (!auth.authenticated) return auth.response;
    }
    const action = searchParams.get('action') || undefined;
    const q = searchParams.get('q')?.trim();
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const isCsv = searchParams.get('format') === 'csv';
    const limit = isCsv ? 5000 : Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '200') || 200));

    const where: Prisma.AuditLogWhereInput = {
      ...(eventId ? { eventId } : {}),
      ...(campaignId ? { campaignId } : {}),
      ...(action ? { action } : {}),
      ...(q
        ? {
            OR: [
              { actorName: { contains: q, mode: 'insensitive' } },
              { actorEmail: { contains: q, mode: 'insensitive' } },
              { summary: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from && !isNaN(Date.parse(from)) ? { gte: new Date(from) } : {}),
              ...(to && !isNaN(Date.parse(to)) ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
            },
          }
        : {}),
    };

    const logs = await prisma.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, take: limit });

    if (isCsv) {
      const header = ['Data', 'Quem', 'E-mail', 'Tipo', 'Ação', 'Resumo', 'Alterações'];
      const rows = logs.map((l) => [
        l.createdAt.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
        l.actorName,
        l.actorEmail ?? '',
        l.actorType,
        AUDIT_ACTION_LABELS[l.action] ?? l.action,
        l.summary,
        l.changes ? JSON.stringify(l.changes) : '',
      ]);
      return new NextResponse(buildCsv(header, rows), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="auditoria${eventId ? '-evento' : campaignId ? '-campanha' : ''}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    return apiSuccess({ logs, labels: AUDIT_ACTION_LABELS });
  } catch (error) {
    console.error('GET /api/admin/audit error:', error);
    return apiError('Erro ao consultar auditoria', 500);
  }
}
