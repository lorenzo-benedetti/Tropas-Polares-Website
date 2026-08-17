import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const isAdminRoute = req.nextUrl.pathname.startsWith('/admin');
    const isLoginPage = req.nextUrl.pathname === '/admin/login';

    // If accessing admin routes without proper role, redirect to login
    if (isAdminRoute && !isLoginPage && !token) {
      return NextResponse.redirect(new URL('/admin/login', req.url));
    }

    // If already logged in and accessing login page, redirect to dashboard
    if (isLoginPage && token) {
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
        // Require auth for all other admin routes
        return !!token;
      },
    },
  },
);

export const config = {
  matcher: ['/admin/:path*'],
};
