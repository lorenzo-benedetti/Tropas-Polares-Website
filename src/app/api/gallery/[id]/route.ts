import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { revalidatePath } from 'next/cache';

/**
 * DELETE /api/gallery/[id]
 * Admin only: delete a gallery image
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const existing = await prisma.galleryImage.findUnique({ where: { id: params.id } });
    if (!existing) {
      return apiError('Imagem não encontrada', 404);
    }

    await prisma.galleryImage.delete({ where: { id: params.id } });

    revalidatePath('/admin/galeria');
    revalidatePath('/galeria');
    return apiSuccess({ message: 'Imagem removida com sucesso' });
  } catch (error) {
    console.error('DELETE /api/gallery/[id] error:', error);
    return apiError('Erro ao remover imagem', 500);
  }
}
