const AUTH_PATHS = ['/dang-nhap'] as const;
const PROTECTED_PATHS = [
  '/bao-cao',
  '/doanh-nghiep',
  '/quan-tri',
  '/tai-che-phe-pham',
] as const;

export type ProxyAuthInput = {
  pathname: string;
  search: string;
  hasAccessCookie: boolean;
  hasRefreshCookie: boolean;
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

function loginPath(pathname: string, search: string): string {
  return `/dang-nhap?next=${encodeURIComponent(`${pathname}${search}`)}`;
}

function refreshPath(pathname: string, search: string): string {
  return `/api/auth/refresh?next=${encodeURIComponent(`${pathname}${search}`)}`;
}

export function resolveProxyAuth({
  pathname,
  search,
  hasAccessCookie,
  hasRefreshCookie,
}: ProxyAuthInput): ProxyAuthResult {
  if (isAuthPath(pathname)) {
    return { type: 'next' };
  }

  if (!isProtectedPath(pathname)) {
    return { type: 'next' };
  }

  if (!hasRefreshCookie) {
    return {
      type: 'redirect',
      destination: loginPath(pathname, search),
    };
  }

  if (!hasAccessCookie) {
    return {
      type: 'redirect',
      destination: refreshPath(pathname, search),
    };
  }

  return { type: 'next' };
}
