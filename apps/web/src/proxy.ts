import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/lib/auth/cookie-names';

const AUTH_PATHS = ['/dang-nhap', '/dang-ky'] as const;
const PROTECTED_PATHS = ['/tong-quan', '/doanh-nghiep', '/ho-so'] as const;

export function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const accessCookie = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshCookie = request.cookies.get(REFRESH_COOKIE)?.value;
  const hasSessionCookie = Boolean(accessCookie || refreshCookie);
  const isAuthPath = AUTH_PATHS.some((path) => pathname === path);
  const isProtectedPath = PROTECTED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (isAuthPath && hasSessionCookie) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  if (isProtectedPath && !hasSessionCookie) {
    const loginUrl = new URL('/dang-nhap', request.url);
    loginUrl.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-ecopark-pathname', `${pathname}${search}`);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
