import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth, apiError, apiSuccess } from '@/lib/auth-helpers';
import { isSuperAdminEmail } from '@/lib/admin-access';
import { revalidatePath } from 'next/cache';

/**
 * GET /api/admin/users/[id]
 * Get specific admin user
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    if (auth.user?.role !== 'ADMIN') {
      return apiError('Acesso negado', 403);
    }

    const user = await prisma.user.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return apiError('Administrador não encontrado', 404);
    }

    return apiSuccess(user);
  } catch (error) {
    console.error('GET /api/admin/users/[id] error:', error);
    return apiError('Erro ao buscar administrador', 500);
  }
}

/**
 * PUT /api/admin/users/[id]
 * Update admin user
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    if (auth.user?.role !== 'ADMIN') {
      return apiError('Acesso negado', 403);
    }

    const body = await request.json();

    // Redefinir o 2FA (celular perdido/trocado): só administradores principais
    if (body?.action === 'reset2fa') {
      if (!isSuperAdminEmail(auth.user?.email)) {
        return apiError('Apenas um administrador principal pode redefinir o 2FA', 403);
      }
      const target = await prisma.user.update({
        where: { id: params.id },
        data: { totpSecret: null, totpEnabledAt: null, totpFailedCount: 0, totpLockedUntil: null },
        select: { id: true, name: true, email: true },
      });
      await prisma.adminLog.create({
        data: {
          adminId: auth.user?.id || 'system',
          adminName: auth.user?.name || 'Sistema',
          action: 'UPDATE',
          entity: 'User',
          entityId: target.id,
          details: JSON.stringify({ reset2fa: true, email: target.email }),
        },
      });
      revalidatePath('/admin/membros');
      return apiSuccess({ message: `2FA de ${target.name} redefinido. No próximo login ele cadastra o app de novo.` });
    }

    // Cannot edit self role to non-admin
    if (params.id === auth.user?.id) {
      return apiError('Não é possível alterar sua própria permissão', 400);
    }

    const { name, email, role } = body;

    // Build update data (sem senha: o acesso é pelo Google + 2FA)
    const updateData: { name?: string; email?: string; role?: 'ADMIN' | 'EDITOR' } = {};
    if (typeof name === 'string' && name.trim()) updateData.name = name.trim();
    if (typeof email === 'string' && email.trim()) updateData.email = email.trim().toLowerCase();
    if (role === 'ADMIN' || role === 'EDITOR') updateData.role = role;

    const user = await prisma.user.update({
      where: { id: params.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    // Log action
    await prisma.adminLog.create({
      data: {
        adminId: auth.user?.id || 'system',
        adminName: auth.user?.name || 'Sistema',
        action: 'UPDATE',
        entity: 'User',
        entityId: user.id,
        details: JSON.stringify(updateData),
      },
    });

    return apiSuccess(user, 200);
  } catch (error: any) {
    console.error('PUT /api/admin/users/[id] error:', error);
    if (error.code === 'P2025') {
      return apiError('Administrador não encontrado', 404);
    }
    return apiError(error.message || 'Erro ao atualizar administrador', 500);
  }
}

/**
 * DELETE /api/admin/users/[id]
 * Delete admin user
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAuth();
    if (!auth.authenticated) return auth.response;

    if (auth.user?.role !== 'ADMIN') {
      return apiError('Acesso negado', 403);
    }

    // Only chief admins (administradores principais) can delete other admins
    const isChief = (email?: string | null) => isSuperAdminEmail(email);

    if (!isChief(auth.user?.email)) {
      return apiError('Apenas o administrador principal pode remover outros administradores', 403);
    }

    // Cannot delete self
    if (params.id === auth.user?.id) {
      return apiError('Não é possível deletar sua própria conta', 400);
    }

    // Cannot delete chief admin
    const targetUser = await prisma.user.findUnique({ where: { id: params.id } });
    if (isChief(targetUser?.email)) {
      return apiError('Não é possível remover o administrador principal', 400);
    }

    const user = await prisma.user.delete({
      where: { id: params.id },
    });

    // Log action
    await prisma.adminLog.create({
      data: {
        adminId: auth.user?.id || 'system',
        adminName: auth.user?.name || 'Sistema',
        action: 'DELETE',
        entity: 'User',
        entityId: user.id,
        details: JSON.stringify({
          name: user.name,
          email: user.email,
        }),
      },
    });

    revalidatePath('/admin/membros');
    return apiSuccess(null, 200);
  } catch (error: any) {
    console.error('DELETE /api/admin/users/[id] error:', error);
    if (error.code === 'P2025') {
      return apiError('Administrador não encontrado', 404);
    }
    return apiError('Erro ao deletar administrador', 500);
  }
}
