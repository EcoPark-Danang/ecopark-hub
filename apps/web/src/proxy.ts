import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/lib/auth/cookie-names';
import { resolveProxyAuth } from '@/lib/auth/proxy-auth';

export function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;

  const authResult = resolveProxyAuth({
    pathname,
    search,
    accessToken: request.cookies.get(ACCESS_COOKIE)?.value,
    refreshToken: request.cookies.get(REFRESH_COOKIE)?.value,
  });

  if (authResult.type === 'redirect') {
    return NextResponse.redirect(new URL(authResult.destination, request.url));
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
