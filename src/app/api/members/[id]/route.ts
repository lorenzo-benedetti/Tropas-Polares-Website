import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { hash } from 'bcryptjs';
import { revalidatePath } from 'next/cache';

/**
 * PATCH /api/members/[id]
 * Admin only: toggle active status or promote to admin
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    const body = await request.json();

    // Promote member to admin
    if (body.action === 'promote') {
      if (auth.user?.role !== 'ADMIN') {
        return apiError('Apenas administradores podem promover membros', 403);
      }

      const member = await prisma.member.findUnique({ where: { id: params.id } });
      if (!member) {
        return apiError('Membro não encontrado', 404);
      }

      // Check if user with this email already exists
      const existingUser = await prisma.user.findUnique({ where: { email: member.email } });
      if (existingUser) {
        return apiError('Este email já está cadastrado como administrador', 400);
      }

      // Create admin user from member data
      const tempPassword = `Tropas${Date.now().toString(36)}!`;
      const passwordHash = await hash(tempPassword, 12);

      const newAdmin = await prisma.user.create({
        data: {
          name: member.name,
          email: member.email,
          passwordHash,
          role: 'ADMIN',
        },
      });

      // Log action
      await prisma.adminLog.create({
        data: {
          adminId: auth.user?.id || 'system',
          adminName: auth.user?.name || 'Sistema',
          action: 'CREATE',
          entity: 'User',
          entityId: newAdmin.id,
          details: JSON.stringify({
            promotedFromMember: member.id,
            name: member.name,
            email: member.email,
          }),
        },
      });

      return apiSuccess({
        message: `${member.name} promovido a administrador`,
        admin: { id: newAdmin.id, name: newAdmin.name, email: newAdmin.email },
        tempPassword,
      });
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
