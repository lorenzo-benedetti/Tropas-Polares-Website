import { NextRequest } from 'next/server';
import { getGoogleIdentity } from '@/lib/identity';

interface MemberPayload {
  id: string;
  name: string;
  email: string;
  role: string;
  type: 'member';
}

/**
 * Retorna o membro logado (conta Google cujo e-mail está cadastrado e ativo)
 * ou null. O parâmetro `request` é mantido por compatibilidade com as rotas existentes.
 */
export async function verifyMemberToken(_request?: NextRequest): Promise<MemberPayload | null> {
  try {
    const identity = await getGoogleIdentity();
    if (!identity?.member) return null;

    return {
      id: identity.member.id,
      name: identity.member.name,
      email: identity.member.email,
      role: identity.member.role || 'MEMBRO',
      type: 'member',
    };
  } catch {
    return null;
  }
}

/**
 * Require member authentication for API routes
 */
export async function requireMemberAuth(request?: NextRequest) {
  const member = await verifyMemberToken(request);

  if (!member) {
    return { authenticated: false as const, member: null };
  }

  return { authenticated: true as const, member };
}
