import { randomBytes } from 'crypto';
import { hash } from 'bcryptjs';
import { prisma } from '@/lib/db';

/**
 * Administradores permanentes via Google.
 * Defina na Vercel: ADMIN_GOOGLE_EMAILS="email1@gmail.com,email2@gmail.com"
 * Esses e-mails SEMPRE recebem acesso ADMIN ao entrar com Google, mesmo que a
 * tabela `users` seja apagada (o registro é recriado no login).
 */
export function getSuperAdminEmails(): string[] {
  return (process.env.ADMIN_GOOGLE_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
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
 * - e-mail em ADMIN_GOOGLE_EMAILS: garante um registro ADMIN em `users` e o devolve;
 * - e-mail cadastrado em `users` (Administradores no painel): devolve esse registro;
 * - caso contrário: null (sem acesso ao /admin).
 */
export async function resolveGoogleAdmin(email: string, name: string): Promise<AdminAccess | null> {
  const normalized = email.trim().toLowerCase();

  if (isSuperAdminEmail(normalized)) {
    const existing = await prisma.user.findFirst({
      where: { email: { equals: normalized, mode: 'insensitive' } },
      select: { id: true, role: true },
    });
    if (existing) {
      if (existing.role !== 'ADMIN') {
        await prisma.user.update({ where: { id: existing.id }, data: { role: 'ADMIN' } });
      }
      return { id: existing.id, role: 'ADMIN' };
    }
    // Senha aleatória e nunca usada: o acesso desse admin é pelo Google
    const created = await prisma.user.create({
      data: {
        name: name || normalized,
        email: normalized,
        passwordHash: await hash(randomBytes(32).toString('hex'), 10),
        role: 'ADMIN',
      },
      select: { id: true, role: true },
    });
    return { id: created.id, role: created.role };
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: normalized, mode: 'insensitive' } },
    select: { id: true, role: true },
  });
  return user ? { id: user.id, role: user.role } : null;
}
