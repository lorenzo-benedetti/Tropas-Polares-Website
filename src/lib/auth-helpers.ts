import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { NextResponse } from 'next/server';

/**
 * Get current session on the server side (API routes / Server Components)
 */
export async function getSession() {
  return await getServerSession(authOptions);
}

/**
 * Exige um ADMINISTRADOR autenticado (login por e-mail/senha no /admin/login).
 * Contas Google (membros e visitantes) não possuem role e são recusadas.
 * Retorna a sessão ou uma resposta 401 pronta.
 */
export async function requireAuth() {
  const session = await getSession();

  if (!session?.user || !session.user.role) {
    return {
      authenticated: false as const,
      response: NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 },
      ),
    };
  }

  return {
    authenticated: true as const,
    session,
    user: session.user,
  };
}

/**
 * Standard API error response
 */
export function apiError(message: string, status: number = 400) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * Standard API success response
 */
export function apiSuccess<T>(data: T, status: number = 200) {
  return NextResponse.json(data, { status });
}
