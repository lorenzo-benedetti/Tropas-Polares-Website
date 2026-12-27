import { type NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import { compare } from 'bcryptjs';
import { prisma } from '@/lib/db';
import { resolveGoogleAdmin } from '@/lib/admin-access';

/** O login com Google só é oferecido quando as chaves OAuth estão configuradas. */
export const googleAuthConfigured = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
);

export const authOptions: NextAuthOptions = {
  providers: [
    // Administradores do painel: e-mail e senha (tabela users)
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Senha', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Email e senha são obrigatórios');
        }

        const normalizedEmail = credentials.email.trim().toLowerCase();

        const user = await prisma.user.findFirst({
          where: {
            email: {
              equals: normalizedEmail,
              mode: 'insensitive',
            },
          },
        });

        if (!user) {
          throw new Error('Credenciais inválidas');
        }

        const isPasswordValid = await compare(credentials.password, user.passwordHash);

        if (!isPasswordValid) {
          throw new Error('Credenciais inválidas');
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
    // Membros e visitantes: conta Google (identidade verificada)
    ...(googleAuthConfigured
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
          }),
        ]
      : []),
  ],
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
      if (account?.provider === 'google') {
        // Só aceita contas Google com e-mail verificado
        const google = profile as { email?: string; email_verified?: boolean } | undefined;
        return Boolean(google?.email) && google?.email_verified === true;
      }
      return true;
    },
    async jwt({ token, user, account }) {
      if (account?.provider === 'google') {
        // Conta Google: membro/visitante. Só recebe role se o e-mail for de
        // administrador (ADMIN_GOOGLE_EMAILS ou cadastrado em Administradores).
        token.kind = 'google';
        token.id = token.sub ?? '';
        delete token.role;
        if (token.email) {
          try {
            const admin = await resolveGoogleAdmin(token.email, token.name ?? '');
            if (admin) {
              token.id = admin.id;
              token.role = admin.role;
            }
          } catch (error) {
            // Sem banco: entra sem acesso admin, mas o login não quebra
            console.error('resolveGoogleAdmin error:', error);
          }
        }
      } else if (user) {
        token.kind = 'admin';
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id ?? '';
        session.user.role = token.role;
        session.user.kind = token.kind;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
