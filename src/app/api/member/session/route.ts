import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { apiError } from '@/lib/auth-helpers';

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || 'fallback-secret',
);

/**
 * GET /api/member/session
 * Check current member session from cookie
 */
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('member_session')?.value;

    if (!token) {
      return apiError('Não autenticado', 401);
    }

    const { payload } = await jwtVerify(token, JWT_SECRET);

    if (payload.type !== 'member') {
      return apiError('Token inválido', 401);
    }

    return NextResponse.json({
      member: {
        id: payload.id,
        name: payload.name,
        email: payload.email,
        role: payload.role || 'MEMBRO',
      },
    });
  } catch {
    return apiError('Sessão expirada', 401);
  }
}

/**
 * DELETE /api/member/session
 * Logout - clear the session cookie
 */
export async function DELETE() {
  const response = NextResponse.json({ message: 'Logout realizado' });

  response.cookies.set('member_session', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  });

  return response;
}
