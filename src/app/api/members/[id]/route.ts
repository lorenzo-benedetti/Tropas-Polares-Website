import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { revalidatePath } from 'next/cache';

/**
 * PATCH /api/members/[id]
 * Admin only: toggle active status or change role
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();

    // Promover membro a admin foi desativado: membros entram só pelo Google e o painel admin usa e-mail/senha.
    // Crie o administrador na lista de Administradores.
    if (body.action === 'promote') {
      return apiError('Promoção desativada. Crie o administrador diretamente na lista de administradores.', 400);
    }

    // Toggle active status or change role
    const updateData: any = {};
    if (body.active !== undefined) updateData.active = body.active;
    if (body.role) updateData.role = body.role;

    const member = await prisma.member.update({
      where: { id: params.id },
      data: updateData,
    });

    revalidatePath('/admin/membros');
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

    revalidatePath('/admin/membros');
    return apiSuccess({ message: 'Membro removido' });
  } catch (error) {
    console.error('DELETE /api/members/[id] error:', error);
    return apiError('Erro ao remover membro', 500);
  }
}
