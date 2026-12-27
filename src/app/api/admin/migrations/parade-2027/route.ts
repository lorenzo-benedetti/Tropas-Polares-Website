import { apiError, apiSuccess, requireAuth } from '@/lib/auth-helpers';
import { adminActor } from '@/lib/audit';
import { migrateParade2027 } from '@/lib/migrations/parade-2027';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/migrations/parade-2027
 * Admin: cria o evento "Tropas Parade 2027" a partir do formato antigo e copia as
 * inscrições. Idempotente (se já existir, não faz nada).
 */
export async function POST() {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const result = await migrateParade2027(adminActor(auth.user));
    return apiSuccess({
      ...result,
      message: result.created
        ? `Parade 2027 criado em Eventos com ${result.copied} inscrição(ões) copiada(s).`
        : 'O Parade 2027 já estava em Eventos.',
    });
  } catch (error) {
    console.error('POST /api/admin/migrations/parade-2027 error:', error);
    return apiError('Erro ao migrar o Parade 2027', 500);
  }
}
