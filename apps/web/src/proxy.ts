import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/lib/auth/cookie-names';
import { resolveProxyAuth } from '@/lib/auth/proxy-auth';
import { normalizeRequestId } from '@/lib/observability/request-id';

export function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const requestId = normalizeRequestId(request.headers.get('x-request-id'));

  const authResult = resolveProxyAuth({
    pathname,
    search,
    hasAccessCookie: request.cookies.has(ACCESS_COOKIE),
    hasRefreshCookie: request.cookies.has(REFRESH_COOKIE),
  });

  if (authResult.type === 'redirect') {
    const response = NextResponse.redirect(
      new URL(authResult.destination, request.url),
    );
    response.headers.set('x-request-id', requestId);
    return response;
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-ecopark-pathname', `${pathname}${search}`);
  requestHeaders.set('x-request-id', requestId);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set('x-request-id', requestId);
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
