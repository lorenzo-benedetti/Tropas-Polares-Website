import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import {
  PARADE_2027,
  PARADE_MODALITIES,
  PARADE_MODALITY_LABELS,
  getParadeCategoryLabel,
  type ParadeModalityValue,
} from '@/lib/parade';

export const dynamic = 'force-dynamic';

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendente',
  CONFIRMED: 'Confirmada',
  CANCELLED: 'Cancelada',
};

/** Escapa uma célula CSV e neutraliza fórmulas (=, +, -, @) para planilhas. */
function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * GET /api/parade/registrations?modality=MOSTRA|TROFEUS|ABERTO&format=csv
 * Admin: lista inscrições do Parade (JSON por padrão, CSV com format=csv).
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const { searchParams } = new URL(request.url);
    const modalityParam = searchParams.get('modality');
    const modality = PARADE_MODALITIES.find((m) => m === modalityParam) as
      | ParadeModalityValue
      | undefined;
    if (modalityParam && modalityParam !== 'all' && !modality) {
      return apiError('Modalidade inválida', 400);
    }

    const registrations = await prisma.paradeRegistration.findMany({
      where: { edition: PARADE_2027.edition, ...(modality ? { modality } : {}) },
      orderBy: { createdAt: 'desc' },
    });

    if (searchParams.get('format') === 'csv') {
      const header = [
        'Data',
        'Modalidade',
        'Nome',
        'E-mail',
        'WhatsApp',
        'Associado',
        'Peças (Mostra)',
        'Categorias',
        'Descrição das peças',
        'Cidade',
        'Instagram/Portfólio',
        'Código de validação',
        'Status',
      ];
      const rows = registrations.map((r) => [
        r.createdAt.toISOString(),
        PARADE_MODALITY_LABELS[r.modality],
        r.name,
        r.email,
        r.whatsapp,
        r.isMember ? 'Sim' : 'Não',
        r.pieceCount ?? '',
        r.categories.map(getParadeCategoryLabel).join('; '),
        r.piecesDescription ?? '',
        r.city ?? '',
        r.portfolio ?? '',
        r.validationCode ?? '',
        STATUS_LABELS[r.status] ?? r.status,
      ]);
      const csv =
        '\uFEFF' + [header, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n');
      const suffix = modality ? modality.toLowerCase() : 'todas';
      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="parade-${PARADE_2027.edition}-${suffix}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    return apiSuccess({ registrations, total: registrations.length });
  } catch (error) {
    console.error('GET /api/parade/registrations error:', error);
    return apiError('Erro ao buscar inscrições', 500);
  }
}
