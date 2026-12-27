import { type NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { getAdminRole, resolveGoogleAdmin, verifyAdminSecondFactor } from '@/lib/admin-access';

/** O login com Google só é oferecido quando as chaves OAuth estão configuradas. */
export const googleAuthConfigured = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
);

/** De quanto em quanto tempo o papel de admin é reconferido no banco. */
const ROLE_RECHECK_MS = 5 * 60 * 1000;

/**
 * Login ÚNICO pelo Google, para membros, visitantes e administradores.
 * Administradores precisam ainda de um 2º fator (código do app autenticador)
 * antes de acessar o /admin.
 */
export const authOptions: NextAuthOptions = {
  providers: googleAuthConfigured
    ? [
        GoogleProvider({
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        }),
      ]
    : [],
  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  pages: {
    signIn: '/admin/login',
    error: '/membros/login',
  },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== 'google') return false;
      // Só aceita contas Google com e-mail verificado
      const google = profile as { email?: string; email_verified?: boolean } | undefined;
      return Boolean(google?.email) && google?.email_verified === true;
    },

    async jwt({ token, account, trigger, session }) {
      // 1) Login: define se a conta Google é de administrador. 2FA começa pendente.
      if (account?.provider === 'google') {
        token.kind = 'google';
        token.id = token.sub ?? '';
        delete token.role;
        token.mfa = false;
        delete token.mfaError;
        if (token.email) {
          try {
            const admin = await resolveGoogleAdmin(token.email, token.name ?? '');
            if (admin) {
              token.id = admin.id;
              token.role = admin.role;
              token.roleCheckedAt = Date.now();
            }
          } catch (error) {
            // Sem banco: entra sem acesso admin, mas o login não quebra
            console.error('resolveGoogleAdmin error:', error);
          }
        }
        return token;
      }

      // 2) Confirmação do 2º fator: o código é conferido AQUI, no servidor
      if (trigger === 'update' && token.role && token.id) {
        const code = (session as { totpCode?: unknown } | undefined)?.totpCode;
        if (typeof code === 'string') {
          try {
            const result = await verifyAdminSecondFactor(token.id, code);
            if (result === 'ok') {
              token.mfa = true;
              delete token.mfaError;
            } else {
              token.mfaError = result;
            }
          } catch (error) {
            console.error('verifyAdminSecondFactor error:', error);
            token.mfaError = 'invalid';
          }
        }
        return token;
      }

      // 3) Admin removido do painel perde o acesso em até 5 minutos
      if (token.role && token.id && Date.now() - (token.roleCheckedAt ?? 0) > ROLE_RECHECK_MS) {
        try {
          const role = await getAdminRole(token.id);
          if (role) {
            token.role = role;
          } else {
            delete token.role;
            token.mfa = false;
          }
          token.roleCheckedAt = Date.now();
        } catch {
          // Banco indisponível: mantém o estado e tenta de novo depois
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id ?? '';
        session.user.role = token.role;
        session.user.kind = token.kind;
        session.user.mfa = token.mfa === true;
        session.user.mfaError = token.mfaError;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
