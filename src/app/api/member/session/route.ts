import { NextResponse } from 'next/server';
import { apiError } from '@/lib/auth-helpers';
import { getGoogleIdentity } from '@/lib/identity';

export const dynamic = 'force-dynamic';

/**
 * GET /api/member/session
 * 200: conta Google cadastrada como membro ativo
 * 403: logado no Google, mas o e-mail não é de um membro cadastrado
 * 401: sem login
 */
export async function GET() {
  try {
    const identity = await getGoogleIdentity();

    if (!identity) {
      return apiError('Não autenticado', 401);
    }

    if (!identity.member) {
      return NextResponse.json(
        {
          error: 'Este e-mail não está cadastrado como membro.',
          notMember: true,
          email: identity.email,
        },
        { status: 403 },
      );
    }

    return NextResponse.json({
      member: {
        id: identity.member.id,
        name: identity.member.name,
        email: identity.member.email,
        role: identity.member.role || 'MEMBRO',
      },
    });
  } catch {
    return apiError('Sessão expirada', 401);
  }
}
