import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiError, apiSuccess } from '@/lib/auth-helpers';
import { jwtVerify } from 'jose';
import { hash } from 'bcryptjs';

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || 'fallback-secret',
);

/**
 * POST /api/member/reset-password
 * Public: reset password with token
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, newPassword } = body;

    if (!token || !newPassword) {
      return apiError('Token e nova senha são obrigatórios', 400);
    }

    if (newPassword.length < 6) {
      return apiError('Senha deve ter pelo menos 6 caracteres', 400);
    }

    // Verify token
    let payload;
    try {
      const result = await jwtVerify(token, JWT_SECRET);
      payload = result.payload;
    } catch {
      return apiError('Link expirado ou inválido. Solicite um novo.', 400);
    }

    if (payload.type !== 'reset') {
      return apiError('Token inválido', 400);
    }

    const memberId = payload.id as string;
    const member = await prisma.member.findUnique({ where: { id: memberId } });
    if (!member) return apiError('Membro não encontrado', 404);

    const newHash = await hash(newPassword, 12);
    await prisma.member.update({
      where: { id: memberId },
      data: { passwordHash: newHash },
    });

    return apiSuccess({ message: 'Senha redefinida com sucesso! Faça login com a nova senha.' });
  } catch (error) {
    console.error('POST /api/member/reset-password error:', error);
    return apiError('Erro ao redefinir senha', 500);
  }
}
