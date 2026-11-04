import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Next.js 16 "proxy" (formerly middleware). Protects the /admin area and the
// /orders page: the JWT itself is verified by the Express API, here we only do
// an optimistic check on the presence of the cookies set at login.
export function proxy(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const role = request.cookies.get('role')?.value;
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/admin')) {
    if (!token || role !== 'admin') {
      const url = new URL('/login', request.url);
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }
  }

  if (pathname.startsWith('/orders') && !token) {
    const url = new URL('/login', request.url);
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/orders'],
};
