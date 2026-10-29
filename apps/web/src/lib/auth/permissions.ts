import type { Role } from '@/types/role';
import { isInternalRole } from '@/types/role';

export const PERMISSIONS = [
  'dashboard:view',
  'portal:view',
  'reports:review',
  'reports:submit',
  'catalog:view',
  'users:manage',
  'system:configure',
  'profile:view',
  'profile:update',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const MATRIX: Record<Role, ReadonlySet<Permission>> = {
  admin: new Set<Permission>([
    'dashboard:view',
    'reports:review',
    'catalog:view',
    'users:manage',
    'system:configure',
    'profile:view',
    'profile:update',
  ]),
  officer: new Set<Permission>([
    'dashboard:view',
    'reports:review',
    'catalog:view',
    'profile:view',
    'profile:update',
  ]),
  viewer: new Set<Permission>([
    'dashboard:view',
    'catalog:view',
    'profile:view',
  ]),
  data_entry: new Set<Permission>([
    'dashboard:view',
    'catalog:view',
    'profile:view',
    'profile:update',
  ]),
  business: new Set<Permission>([
    'portal:view',
    'reports:submit',
    'catalog:view',
    'profile:view',
    'profile:update',
  ]),
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return MATRIX[role].has(permission);
}

export function canAccessPath(role: Role, pathname: string): boolean {
  if (pathname.startsWith('/quan-tri/nguoi-dung')) {
    return hasPermission(role, 'users:manage');
  }

  if (pathname.startsWith('/quan-tri')) {
    return hasPermission(role, 'dashboard:view');
  }

  if (pathname.startsWith('/doanh-nghiep')) {
    return hasPermission(role, 'portal:view');
  }

  if (
    pathname.startsWith('/quan-tri/ho-so') ||
    pathname.startsWith('/doanh-nghiep/ho-so')
  ) {
    return hasPermission(role, 'profile:view');
  }

  return true;
}

export function canEditProfile(role: Role): boolean {
  return hasPermission(role, 'profile:update');
}

export function shouldShowDashboardLink(role: Role): boolean {
  return isInternalRole(role);
}
