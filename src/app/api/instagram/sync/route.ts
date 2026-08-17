import { NextRequest } from 'next/server';
import { syncInstagramToGallery } from '@/lib/instagram-sync';
import { apiError, apiSuccess, requireAuth } from '@/lib/auth-helpers';

/**
 * POST /api/instagram/sync
 * Admin only: sincroniza manualmente posts do Instagram para a galeria
 */
export async function POST(request: NextRequest) {
  try {
    // Verificar se é admin
    const auth = await requireAuth();

    if (!auth.authenticated || auth.user.role !== 'ADMIN') {
      return auth.response || apiError('Acesso negado', 401);
    }

    const result = await syncInstagramToGallery();

    if (!result.success) {
      return apiError(result.message || 'Erro ao sincronizar', 500);
    }

    return apiSuccess({
      message: 'Sincronização concluída',
      syncedCount: result.syncedCount,
      errors: result.errors,
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('POST /api/instagram/sync error:', errorMsg);
    return apiError(errorMsg, 500);
  }
}
