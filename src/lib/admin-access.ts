import { randomBytes } from 'crypto';
import { hash } from 'bcryptjs';
import { prisma } from '@/lib/db';
import { decryptTotpSecret, verifyTotp } from '@/lib/totp';

/**
 * Administradores principais (permanentes).
 * - BOOTSTRAP_ADMIN_EMAILS: sempre administradores, definidos no código.
 * - ADMIN_GOOGLE_EMAILS (Vercel, opcional): mais e-mails, separados por vírgula.
 * Eles SEMPRE recebem acesso ADMIN ao entrar com Google (o registro em `users`
 * é recriado se for apagado) e não podem ser removidos pelo painel.
 * Outros administradores são adicionados pelo painel (Membros > Administradores).
 */
const BOOTSTRAP_ADMIN_EMAILS = ['yummibenedetti@gmail.com'];

export function getSuperAdminEmails(): string[] {
  const fromEnv = (process.env.ADMIN_GOOGLE_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return Array.from(new Set([...BOOTSTRAP_ADMIN_EMAILS, ...fromEnv]));
}

export function isSuperAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return getSuperAdminEmails().includes(email.trim().toLowerCase());
}

export interface AdminAccess {
  id: string;
  role: 'ADMIN' | 'EDITOR';
}

/**
 * Acesso administrativo de uma conta Google (e-mail já verificado pelo Google):
 * - administrador principal: garante um registro ADMIN em `users`;
 * - e-mail cadastrado em `users` (adicionado pelo painel): devolve esse registro;
 * - caso contrário: null (sem acesso ao /admin).
 */
export async function resolveGoogleAdmin(email: string, name: string): Promise<AdminAccess | null> {
  const normalized = email.trim().toLowerCase();

  const existing = await prisma.user.findFirst({
    where: { email: { equals: normalized, mode: 'insensitive' } },
    select: { id: true, role: true },
  });

  if (isSuperAdminEmail(normalized)) {
    if (existing) {
      if (existing.role !== 'ADMIN') {
        await prisma.user.update({ where: { id: existing.id }, data: { role: 'ADMIN' } });
      }
      return { id: existing.id, role: 'ADMIN' };
    }
    const created = await prisma.user.create({
      data: {
        name: name || normalized,
        email: normalized,
        // Sem login por senha: valor aleatório, nunca usado
        passwordHash: await hash(randomBytes(32).toString('hex'), 10),
        role: 'ADMIN',
      },
      select: { id: true, role: true },
    });
    return { id: created.id, role: created.role };
  }

  if (!existing) return null;
  // Para ser administrador, precisa ser membro ativo
  if (!(await isActiveMember(normalized))) return null;
  return { id: existing.id, role: existing.role };
}

/** O e-mail é de um membro ativo? */
export async function isActiveMember(email: string): Promise<boolean> {
  const member = await prisma.member.findFirst({
    where: { email: { equals: email.trim(), mode: 'insensitive' }, active: true },
    select: { id: true },
  });
  return Boolean(member);
}

/**
 * Ainda é administrador? Usado a cada ação no painel para revogar o acesso de
 * quem foi removido da lista de administradores ou deixou de ser membro ativo.
 * Administradores principais não dependem do cadastro de membro (evita ficar trancado fora).
 */
export async function getAdminRole(userId: string): Promise<'ADMIN' | 'EDITOR' | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, email: true } });
  if (!user) return null;
  if (isSuperAdminEmail(user.email)) return user.role;
  return (await isActiveMember(user.email)) ? user.role : null;
}

/* ------------------------------ Segundo fator ------------------------------ */

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

export type SecondFactorResult = 'ok' | 'invalid' | 'locked' | 'not-configured';

/**
 * Confere o código do app autenticador de um administrador.
 * - Na primeira verificação bem-sucedida, ativa o 2FA (conclui o cadastro).
 * - 5 erros seguidos bloqueiam novas tentativas por 15 minutos.
 */
export async function verifyAdminSecondFactor(userId: string, code: string): Promise<SecondFactorResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { totpSecret: true, totpEnabledAt: true, totpFailedCount: true, totpLockedUntil: true },
  });
  if (!user?.totpSecret) return 'not-configured';

  if (user.totpLockedUntil && user.totpLockedUntil.getTime() > Date.now()) return 'locked';

  let valid = false;
  try {
    valid = verifyTotp(decryptTotpSecret(user.totpSecret), code);
  } catch {
    valid = false;
  }

  if (!valid) {
    const failed = user.totpFailedCount + 1;
    const lock = failed >= MAX_FAILED_ATTEMPTS;
    await prisma.user.update({
      where: { id: userId },
      data: {
        totpFailedCount: lock ? 0 : failed,
        totpLockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
      },
    });
    return lock ? 'locked' : 'invalid';
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      totpFailedCount: 0,
      totpLockedUntil: null,
      ...(user.totpEnabledAt ? {} : { totpEnabledAt: new Date() }),
    },
  });
  return 'ok';
}
