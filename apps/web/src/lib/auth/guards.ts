import type { HomeRoute, Role } from '@/types/role';
import { roleHome } from '@/types/role';

import { canAccessPath } from './permissions';

export function routeRedirect(role: Role, pathname: string): HomeRoute | null {
  return canAccessPath(role, pathname) ? null : roleHome(role);
}

export function loginPath(pathname: string, search = ''): string {
  const next = `${pathname}${search}`;
  return `/dang-nhap?next=${encodeURIComponent(next)}`;
}
