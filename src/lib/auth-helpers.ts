import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { getAdminRole } from '@/lib/admin-access';

/**
 * Get current session on the server side (API routes / Server Components)
 */
export async function getSession() {
  return await getServerSession(authOptions);
}

const unauthorized = () => ({
  authenticated: false as const,
  response: NextResponse.json({ error: 'Não autorizado' }, { status: 401 }),
});

/**
 * Exige um ADMINISTRADOR com login Google E segundo fator confirmado.
 * O papel é reconferido no banco a cada chamada: admin removido perde acesso na hora.
 */
export async function requireAuth() {
  const session = await getSession();
  const user = session?.user;

  if (!user?.role || user.mfa !== true || !user.id) return unauthorized();

  try {
    const role = await getAdminRole(user.id);
    if (!role) return unauthorized();
    user.role = role;
  } catch {
    return {
      authenticated: false as const,
      response: NextResponse.json({ error: 'Serviço indisponível' }, { status: 503 }),
    };
  }

  return {
    authenticated: true as const,
    session: session!,
    user,
    // Mantém compatibilidade com rotas que usam `auth.response || apiError(...)`
    response: undefined,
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
