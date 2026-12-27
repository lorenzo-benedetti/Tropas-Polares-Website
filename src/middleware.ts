import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

/**
 * Protege /admin:
 * 1. Conta Google de administrador (token com `role`), e
 * 2. Segundo fator confirmado (`mfa`), via /admin/2fa.
 * Conta Google comum volta ao login do admin com aviso de "sem permissão".
 */
export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;
    const isLoginPage = path === '/admin/login';
    const isMfaPage = path === '/admin/2fa';
    const isAdmin = Boolean(token?.role);
    const mfaDone = isAdmin && token?.mfa === true;

    if (isLoginPage) {
      if (mfaDone) return NextResponse.redirect(new URL('/admin', req.url));
      if (isAdmin) return NextResponse.redirect(new URL('/admin/2fa', req.url));
      return NextResponse.next();
    }

    if (!isAdmin) {
      const url = new URL('/admin/login', req.url);
      if (token) url.searchParams.set('erro', 'sem-permissao');
      return NextResponse.redirect(url);
    }

    if (isMfaPage) {
      return mfaDone ? NextResponse.redirect(new URL('/admin', req.url)) : NextResponse.next();
    }

    if (!mfaDone) {
      return NextResponse.redirect(new URL('/admin/2fa', req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      // A decisão fica na função acima (evita a página genérica do NextAuth)
      authorized: () => true,
    },
  },
);

export const config = {
  matcher: ['/admin/:path*'],
};
