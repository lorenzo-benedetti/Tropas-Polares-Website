import { type DefaultSession } from 'next-auth';

type MfaError = 'invalid' | 'locked' | 'not-configured';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      /** Só existe para administradores. */
      role?: 'ADMIN' | 'EDITOR';
      /** Login sempre pelo Google */
      kind?: 'google';
      /** true depois que o administrador confirma o código do app autenticador */
      mfa?: boolean;
      /** Resultado da última tentativa de código (para mensagem na tela) */
      mfaError?: MfaError;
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
    kind?: 'google';
    mfa?: boolean;
    mfaError?: MfaError;
    /** Última vez (ms) que o papel de admin foi conferido no banco */
    roleCheckedAt?: number;
  }
}
