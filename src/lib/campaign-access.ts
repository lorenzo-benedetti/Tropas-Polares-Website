import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth-helpers';
import { getAdminRole } from '@/lib/admin-access';
import { getGoogleIdentity } from '@/lib/identity';
import { adminActor, type AuditActor } from '@/lib/audit';

/**
 * Quem pode gerenciar uma campanha/liga:
 * - administrador (com 2FA) — sempre, inclusive em emergência;
 * - o membro mestre (leaderId), depois que a proposta foi aprovada.
 */
export type CampaignManager =
  | { ok: true; isAdmin: true; actor: AuditActor; userId: string }
  | { ok: true; isAdmin: false; actor: AuditActor; memberId: string }
  | { ok: false; response: NextResponse };

const deny = (status: number, error = 'Não autorizado') => ({
  ok: false as const,
  response: NextResponse.json({ error }, { status }),
});

/** Campos que só o administrador altera. */
export const ADMIN_ONLY_CAMPAIGN_FIELDS = ['published', 'approvalStatus', 'leaderId', 'slug'] as const;

/** Sessão de administrador válida (2FA + papel no banco), ou null. */
export async function getAdminActor(): Promise<{ actor: AuditActor; userId: string } | null> {
  const session = await getSession();
  const user = session?.user;
  if (!user?.role || user.mfa !== true || !user.id) return null;
  const role = await getAdminRole(user.id).catch(() => null);
  return role ? { actor: adminActor(user), userId: user.id } : null;
}

export function memberActor(member: { id: string; name: string; email: string }): AuditActor {
  return { type: 'MEMBER', id: member.id, name: member.name, email: member.email };
}

export async function requireCampaignManager(campaignId: string): Promise<CampaignManager> {
  const admin = await getAdminActor();
  if (admin) return { ok: true, isAdmin: true, ...admin };

  const identity = await getGoogleIdentity();
  if (!identity?.member) return deny(401);
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    select: { leaderId: true, approvalStatus: true },
  });
  if (!campaign) return deny(404, 'Campanha não encontrada');
  if (campaign.leaderId !== identity.member.id) return deny(403);
  if (campaign.approvalStatus !== 'APPROVED') {
    return deny(403, 'A proposta ainda não foi aprovada pela administração.');
  }
  return { ok: true, isAdmin: false, memberId: identity.member.id, actor: memberActor(identity.member) };
}

/** Membro ativo logado (Google), ou null. */
export async function getCurrentMember() {
  const identity = await getGoogleIdentity().catch(() => null);
  return identity?.member ?? null;
}
