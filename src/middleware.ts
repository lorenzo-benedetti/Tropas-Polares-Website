import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

/**
 * Protege /admin. Só tokens com `role` (administradores) entram.
 * - Admin por e-mail/senha, ou conta Google listada como administrador.
 * - Conta Google comum é levada ao login do admin com aviso de "sem permissão".
 */
export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const isAdmin = Boolean(token?.role);
    const isAdminRoute = req.nextUrl.pathname.startsWith('/admin');
    const isLoginPage = req.nextUrl.pathname === '/admin/login';

    if (isAdminRoute && !isLoginPage && !isAdmin) {
      const url = new URL('/admin/login', req.url);
      if (token) url.searchParams.set('erro', 'sem-permissao');
      return NextResponse.redirect(url);
    }

    // Admin já logado na página de login: vai para o painel
    if (isLoginPage && isAdmin) {
      return NextResponse.redirect(new URL('/admin', req.url));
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
