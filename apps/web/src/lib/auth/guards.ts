import type { HomeRoute, Role } from '@/types/role';
import { roleHome } from '@/types/role';

import { canAccessPath } from './permissions';

export function routeRedirect(
  role: Role,
  pathname: string,
  onboardingRequired = false,
): HomeRoute | '/doanh-nghiep/xac-nhan-thong-tin' | null {
  const onboardingPath = '/doanh-nghiep/xac-nhan-thong-tin';
  if (role === 'business') {
    if (onboardingRequired) {
      return pathname === onboardingPath ? null : onboardingPath;
    }
    if (pathname === onboardingPath) {
      return '/doanh-nghiep';
    }
  }

  return canAccessPath(role, pathname) ? null : roleHome(role);
}

export function loginPath(pathname: string, search = ''): string {
  const next = `${pathname}${search}`;
  return `/dang-nhap?next=${encodeURIComponent(next)}`;
}
