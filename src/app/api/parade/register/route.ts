import { randomInt } from 'crypto';
import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { paradeRegistrationSchema } from '@/lib/validators/parade';
import { PARADE_2027, PARADE_MODALITY_LABELS, getParadeWindows } from '@/lib/parade';

export const dynamic = 'force-dynamic';

const MAX_CODE_ATTEMPTS = 8;

/** Código de 6 dígitos (100000-999999) gerado com RNG criptográfico. */
function generateValidationCode(): string {
  return String(randomInt(100000, 1000000));
}

/**
 * POST /api/parade/register
 * Público: inscrição no Tropas Parade (MOSTRA, TROFEUS ou ABERTO).
 * Para ABERTO, devolve o código de validação de 6 dígitos (Art. 38).
 */
export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiError('Requisição inválida', 400);
    }

    // Honeypot: bots preenchem o campo oculto. Responde sucesso sem gravar nada.
    if (
      body &&
      typeof body === 'object' &&
      typeof (body as Record<string, unknown>)._gotcha === 'string' &&
      ((body as Record<string, unknown>)._gotcha as string).trim() !== ''
    ) {
      return apiSuccess({ message: 'Inscrição recebida.' }, 201);
    }

    const parsed = paradeRegistrationSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.errors[0]?.message || 'Dados inválidos', 400);
    }
    const data = parsed.data;

    // Janelas oficiais de inscrição (Art. 2º)
    if (PARADE_2027.enforceWindows) {
      const state = getParadeWindows()[data.modality];
      if (state === 'upcoming') {
        return apiError(
          data.modality === 'ABERTO'
            ? `As inscrições do Parade Aberto abrem em 1º de fevereiro de 2027.`
            : `As inscrições de ${PARADE_MODALITY_LABELS[data.modality]} ainda não abriram.`,
          403,
        );
      }
      if (state === 'closed') {
        return apiError('As inscrições do Tropas Parade 2027 foram encerradas.', 403);
      }
    }

    // Evita duplicidade por e-mail e modalidade (também freia spam repetido)
    const existing = await prisma.paradeRegistration.findMany({
      where: {
        edition: PARADE_2027.edition,
        modality: data.modality,
        email: data.email,
        status: { not: 'CANCELLED' },
      },
      select: { id: true, categories: true },
    });

    if (data.modality === 'ABERTO') {
      // Art. 35: uma inscrição por pessoa em cada categoria
      const taken = new Set(existing.flatMap((r) => r.categories));
      if (data.categories.some((c) => taken.has(c))) {
        return apiError(
          'Já existe uma inscrição com este e-mail em uma das categorias escolhidas (Art. 35).',
          409,
        );
      }
    } else if (existing.length > 0) {
      return apiError(
        `Já existe uma inscrição com este e-mail em ${PARADE_MODALITY_LABELS[data.modality]}. Para alterar, fale com a diretoria.`,
        409,
      );
    }

    const common = {
      edition: PARADE_2027.edition,
      modality: data.modality,
      name: data.name,
      email: data.email,
      whatsapp: data.whatsapp,
    } as const;

    let created: { id: string; validationCode: string | null } | null = null;

    if (data.modality === 'MOSTRA') {
      created = await prisma.paradeRegistration.create({
        data: { ...common, pieceCount: data.pieceCount, isMember: true },
        select: { id: true, validationCode: true },
      });
    } else if (data.modality === 'TROFEUS') {
      created = await prisma.paradeRegistration.create({
        data: {
          ...common,
          categories: data.categories,
          piecesDescription: data.piecesDescription,
          isMember: true,
        },
        select: { id: true, validationCode: true },
      });
    } else {
      // ABERTO: gera código único de 6 dígitos; repete se houver colisão (unique)
      for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS && !created; attempt++) {
        try {
          created = await prisma.paradeRegistration.create({
            data: {
              ...common,
              categories: data.categories,
              city: data.city,
              portfolio: data.portfolio ?? null,
              isMember: data.isMember,
              validationCode: generateValidationCode(),
            },
            select: { id: true, validationCode: true },
          });
        } catch (error) {
          const collision =
            error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
          if (!collision) throw error;
        }
      }
      if (!created) return apiError('Não foi possível gerar o código. Tente novamente.', 500);
    }

    return apiSuccess(
      {
        message: 'Inscrição recebida com sucesso!',
        id: created.id,
        modality: data.modality,
        validationCode: created.validationCode,
      },
      201,
    );
  } catch (error) {
    console.error('POST /api/parade/register error:', error);
    return apiError('Erro ao enviar inscrição', 500);
  }
}
