import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { requireMemberAuth } from '@/lib/member-auth';
import { compare, hash } from 'bcryptjs';

/**
 * POST /api/member/change-password
 * Member: change own password
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireMemberAuth(request);
    if (!auth.authenticated) return apiError('Não autorizado', 401);

    const body = await request.json();
    const { currentPassword, newPassword } = body;

    if (!currentPassword || !newPassword) {
      return apiError('Senha atual e nova senha são obrigatórias', 400);
    }

    if (newPassword.length < 6) {
      return apiError('Nova senha deve ter pelo menos 6 caracteres', 400);
    }

    const member = await prisma.member.findUnique({ where: { id: auth.member.id } });
    if (!member) return apiError('Membro não encontrado', 404);

    const isValid = await compare(currentPassword, member.passwordHash);
    if (!isValid) return apiError('Senha atual incorreta', 400);

    const newHash = await hash(newPassword, 12);
    await prisma.member.update({
      where: { id: auth.member.id },
      data: { passwordHash: newHash },
    });

    return apiSuccess({ message: 'Senha alterada com sucesso!' });
  } catch (error) {
    console.error('POST /api/member/change-password error:', error);
    return apiError('Erro ao alterar senha', 500);
  }
}
