import { randomInt } from 'crypto';
import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { getGoogleIdentity } from '@/lib/identity';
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
 * Exige login com conta Google (e-mail verificado):
 *  - MOSTRA e TROFEUS: só membros cadastrados e ativos.
 *  - ABERTO: qualquer conta Google. A condição de associado vem do cadastro de membros.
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

    // Identidade: conta Google verificada
    const identity = await getGoogleIdentity();
    if (!identity) {
      return apiError('Entre com a sua conta Google para se inscrever.', 401);
    }

    const parsed = paradeRegistrationSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.errors[0]?.message || 'Dados inválidos', 400);
    }
    const data = parsed.data;

    // Mostra e Troféus são exclusivos de membros (Arts. 9 e 12)
    if (data.modality !== 'ABERTO' && !identity.member) {
      return apiError(
        `${PARADE_MODALITY_LABELS[data.modality]} é exclusivo para membros. O e-mail ${identity.email} não está cadastrado como membro ativo.`,
        403,
      );
    }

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

    const email = identity.email;
    const isMember = Boolean(identity.member);

    // Evita duplicidade por e-mail e modalidade
    const existing = await prisma.paradeRegistration.findMany({
      where: {
        edition: PARADE_2027.edition,
        modality: data.modality,
        email,
        status: { not: 'CANCELLED' },
      },
      select: { id: true, categories: true },
    });

    if (data.modality === 'ABERTO') {
      // Art. 35: uma inscrição por pessoa em cada categoria
      const taken = new Set(existing.flatMap((r) => r.categories));
      if (data.categories.some((c) => taken.has(c))) {
        return apiError(
          'Já existe uma inscrição desta conta em uma das categorias escolhidas (Art. 35).',
          409,
        );
      }
    } else if (existing.length > 0) {
      return apiError(
        `Já existe uma inscrição desta conta em ${PARADE_MODALITY_LABELS[data.modality]}. Para alterar, fale com a diretoria.`,
        409,
      );
    }

    const common = {
      edition: PARADE_2027.edition,
      modality: data.modality,
      name: data.name,
      email,
      whatsapp: data.whatsapp,
    } as const;

    let created: { id: string; validationCode: string | null } | null = null;

    if (data.modality === 'MOSTRA') {
      created = await prisma.paradeRegistration.create({
        data: { ...common, pieceCount: data.pieceCount, isMember },
        select: { id: true, validationCode: true },
      });
    } else if (data.modality === 'TROFEUS') {
      created = await prisma.paradeRegistration.create({
        data: {
          ...common,
          categories: data.categories,
          piecesDescription: data.piecesDescription,
          isMember,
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
              isMember,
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
        isMember,
        validationCode: created.validationCode,
      },
      201,
    );
  } catch (error) {
    console.error('POST /api/parade/register error:', error);
    return apiError('Erro ao enviar inscrição', 500);
  }
}
