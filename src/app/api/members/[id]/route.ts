import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';

/**
 * PATCH /api/members/[id]
 * Admin only: toggle active status
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();

    const member = await prisma.member.update({
      where: { id: params.id },
      data: { active: body.active },
    });

    return apiSuccess({ member });
  } catch (error) {
    console.error('PATCH /api/members/[id] error:', error);
    return apiError('Erro ao atualizar membro', 500);
  }
}

/**
 * DELETE /api/members/[id]
 * Admin only: delete member
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    await prisma.member.delete({ where: { id: params.id } });

    return apiSuccess({ message: 'Membro removido' });
  } catch (error) {
    console.error('DELETE /api/members/[id] error:', error);
    return apiError('Erro ao remover membro', 500);
  }
}
