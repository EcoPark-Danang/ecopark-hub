import { loginPath, routeRedirect } from './guards';
import { readAccessTokenClaims } from './token-claims';

const AUTH_PATHS = ['/dang-nhap'] as const;
const PROTECTED_PATHS = [
  '/bao-cao',
  '/doanh-nghiep',
  '/quan-tri',
  '/tai-che-phe-pham',
] as const;

type ProxyAuthInput = {
  pathname: string;
  search: string;
  accessToken?: string | undefined;
  refreshToken?: string | undefined;
};

export type ProxyAuthResult =
  { type: 'next' } | { type: 'redirect'; destination: string };

function matchesPath(pathname: string, paths: readonly string[]): boolean {
  return paths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function isAuthPath(pathname: string): boolean {
  return matchesPath(pathname, AUTH_PATHS);
}

export function isProtectedPath(pathname: string): boolean {
  return matchesPath(pathname, PROTECTED_PATHS);
}

function refreshPath(pathname: string, search: string): string {
  return `/api/auth/refresh?next=${encodeURIComponent(`${pathname}${search}`)}`;
}

export function resolveProxyAuth({
  pathname,
  search,
  accessToken,
  refreshToken,
}: ProxyAuthInput): ProxyAuthResult {
  const claims = accessToken ? readAccessTokenClaims(accessToken) : null;
  const hasSession = claims !== null && Boolean(refreshToken);

  if (isAuthPath(pathname)) {
    return hasSession
      ? { type: 'redirect', destination: '/' }
      : { type: 'next' };
  }

  if (!isProtectedPath(pathname)) {
    return { type: 'next' };
  }

  if (!refreshToken) {
    return {
      type: 'redirect',
      destination: loginPath(`${pathname}${search}`),
    };
  }

  if (!accessToken) {
    return {
      type: 'redirect',
      destination: refreshPath(pathname, search),
    };
  }

  // Proxy cannot assume every access token is a JWT. Opaque tokens and
  // malformed tokens must be validated by the server-side session boundary.
  if (claims === null) {
    return { type: 'next' };
  }

  const redirectTo = routeRedirect(
    claims.role,
    pathname,
    claims.onboardingRequired,
  );

  if (redirectTo) {
    return { type: 'redirect', destination: redirectTo };
  }

  return { type: 'next' };
}
