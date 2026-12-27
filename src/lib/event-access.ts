import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth-helpers';
import { getAdminRole } from '@/lib/admin-access';
import { getGoogleIdentity } from '@/lib/identity';
import { adminActor, type AuditActor } from '@/lib/audit';

/**
 * Quem pode gerenciar um evento:
 * - administrador (login Google + 2FA), qualquer evento;
 * - membro DONO (quem solicitou o evento e teve a solicitação aprovada), só o dele.
 */
export type EventManager =
  | { ok: true; isAdmin: true; actor: AuditActor; userId: string }
  | { ok: true; isAdmin: false; actor: AuditActor; memberId: string }
  | { ok: false; response: NextResponse };

const deny = (status = 401) =>
  ({ ok: false as const, response: NextResponse.json({ error: 'Não autorizado' }, { status }) });

/** Campos que só o administrador pode alterar. */
export const ADMIN_ONLY_EVENT_FIELDS = ['published', 'featured', 'highlightOnHome'] as const;

export async function requireEventManager(eventId: string): Promise<EventManager> {
  // 1) Administrador
  const session = await getSession();
  const user = session?.user;
  if (user?.role && user.mfa === true && user.id) {
    const role = await getAdminRole(user.id).catch(() => null);
    if (role) return { ok: true, isAdmin: true, actor: adminActor(user), userId: user.id };
  }

  // 2) Membro dono do evento
  const identity = await getGoogleIdentity();
  if (!identity?.member) return deny(401);

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { requestedByMemberId: true },
  });
  if (!event) return deny(404);
  if (event.requestedByMemberId !== identity.member.id) return deny(403);

  return {
    ok: true,
    isAdmin: false,
    memberId: identity.member.id,
    actor: { type: 'MEMBER', id: identity.member.id, name: identity.member.name, email: identity.member.email },
  };
}
