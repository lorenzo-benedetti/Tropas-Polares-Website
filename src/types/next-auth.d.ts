import { type DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      /** Só existe para administradores (login por e-mail/senha). Contas Google não têm role. */
      role?: 'ADMIN' | 'EDITOR';
      /** admin = painel; google = visitante/membro autenticado pelo Google */
      kind?: 'admin' | 'google';
    } & DefaultSession['user'];
  }

  interface User {
    role?: 'ADMIN' | 'EDITOR';
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
    role?: 'ADMIN' | 'EDITOR';
    kind?: 'admin' | 'google';
  }
}
