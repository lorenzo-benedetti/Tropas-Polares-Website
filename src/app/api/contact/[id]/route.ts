import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';

/**
 * PATCH /api/contact/[id]
 * Admin only: mark as read
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();

    await prisma.contactMessage.update({
      where: { id: params.id },
      data: { read: body.read ?? true },
    });

    return apiSuccess({ message: 'Atualizado' });
  } catch (error) {
    console.error('PATCH /api/contact/[id] error:', error);
    return apiError('Erro ao atualizar', 500);
  }
}

/**
 * DELETE /api/contact/[id]
 * Admin only: delete message
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    await prisma.contactMessage.delete({ where: { id: params.id } });

    return apiSuccess({ message: 'Mensagem excluída' });
  } catch (error) {
    console.error('DELETE /api/contact/[id] error:', error);
    return apiError('Erro ao excluir', 500);
  }
}
