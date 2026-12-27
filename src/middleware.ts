import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

/**
 * Protege /admin. Só administradores (token com `role`) entram.
 * Contas Google de membros/visitantes não possuem role e são redirecionadas ao login do admin.
 */
export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const isAdmin = Boolean(token?.role);
    const isAdminRoute = req.nextUrl.pathname.startsWith('/admin');
    const isLoginPage = req.nextUrl.pathname === '/admin/login';

    // Sem permissão de admin: login do admin
    if (isAdminRoute && !isLoginPage && !isAdmin) {
      return NextResponse.redirect(new URL('/admin/login', req.url));
    }

    // Admin já logado na página de login: vai para o painel
    if (isLoginPage && isAdmin) {
      return NextResponse.redirect(new URL('/admin', req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const isLoginPage = req.nextUrl.pathname === '/admin/login';

        // Allow login page access without auth
        if (isLoginPage) return true;

        // Require an admin token for all other admin routes
        return Boolean(token?.role);
      },
    },
  },
);

export const config = {
  matcher: ['/admin/:path*'],
};
