import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

export interface IdentityMember {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface GoogleIdentity {
  /** E-mail verificado pelo Google, em minúsculas. É a identidade usada nas inscrições. */
  email: string;
  name: string;
  /** Preenchido só se o e-mail estiver cadastrado como membro ATIVO. */
  member: IdentityMember | null;
}

/**
 * Identidade de quem está logado com Google (membro ou visitante).
 * - Retorna null se não houver sessão Google (administradores não contam).
 * - A condição de membro é consultada no banco a cada chamada, então desativar
 *   um membro no admin vale imediatamente, sem esperar a sessão expirar.
 */
export async function getGoogleIdentity(): Promise<GoogleIdentity | null> {
  const session = await getServerSession(authOptions);
  const user = session?.user;

  if (!user || user.kind !== 'google' || !user.email) return null;

  const email = user.email.trim().toLowerCase();

  const member = await prisma.member.findFirst({
    where: { email: { equals: email, mode: 'insensitive' }, active: true },
    select: { id: true, name: true, email: true, role: true },
  });

  return { email, name: user.name?.trim() || member?.name || email, member };
}
