import type { Role } from '@/types/role';
import { isInternalRole } from '@/types/role';

export const PERMISSIONS = [
  'dashboard:view',
  'portal:view',
  'reports:create',
  'reports:review',
  'reports:submit',
  'catalog:view',
  'businesses:view',
  'businesses:create',
  'businesses:update',
  'businesses:delete',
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
    'businesses:view',
    'businesses:create',
    'businesses:update',
    'businesses:delete',
    'users:manage',
    'system:configure',
    'profile:view',
    'profile:update',
  ]),
  officer: new Set<Permission>([
    'dashboard:view',
    'reports:create',
    'reports:review',
    'catalog:view',
    'businesses:view',
    'profile:view',
    'profile:update',
  ]),
  viewer: new Set<Permission>([
    'dashboard:view',
    'catalog:view',
    'businesses:view',
    'profile:view',
  ]),
  data_entry: new Set<Permission>([
    'dashboard:view',
    'reports:create',
    'catalog:view',
    'businesses:view',
    'businesses:create',
    'businesses:update',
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
  const protectedPrefixes: readonly [
    string,
    Permission,
    'business' | 'internal',
  ][] = [
    ['/quan-tri/doanh-nghiep', 'catalog:view', 'internal'],
    ['/quan-tri/doanh-nghiep-360', 'catalog:view', 'internal'],
    ['/quan-tri/ky-bao-cao', 'system:configure', 'internal'],
    ['/quan-tri/khu-cong-nghiep', 'system:configure', 'internal'],
    ['/quan-tri/nguoi-dung', 'users:manage', 'internal'],
    ['/quan-tri/ho-so', 'profile:view', 'internal'],
    ['/bao-cao/duyet', 'reports:review', 'internal'],
    ['/bao-cao/danh-sach', 'reports:review', 'internal'],
    ['/bao-cao/nop', 'reports:review', 'internal'],
    ['/tai-che-phe-pham', 'catalog:view', 'internal'],
    ['/doanh-nghiep/bao-cao', 'reports:submit', 'business'],
    ['/doanh-nghiep/ho-so', 'profile:view', 'business'],
    ['/doanh-nghiep', 'portal:view', 'business'],
    ['/quan-tri', 'dashboard:view', 'internal'],
  ];
  const matchingPrefix = [...protectedPrefixes]
    .sort(([a], [b]) => b.length - a.length)
    .find(
      ([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );

  if (!matchingPrefix) return true;

  if (
    pathname === '/doanh-nghiep/bao-cao/nop-bao-cao' ||
    pathname.startsWith('/doanh-nghiep/bao-cao/nop-bao-cao/')
  ) {
    return (
      role === 'business' ||
      role === 'admin' ||
      (role !== 'viewer' && hasPermission(role, 'reports:create'))
    );
  }

  if (
    pathname === '/quan-tri/doanh-nghiep/tao-moi' ||
    pathname.startsWith('/quan-tri/doanh-nghiep/tao-moi/')
  ) {
    return role === 'admin' || role === 'data_entry';
  }

  const audienceMatches =
    matchingPrefix[2] === 'business'
      ? role === 'business'
      : role !== 'business';

  return audienceMatches && hasPermission(role, matchingPrefix[1]);
}

export function canEditProfile(role: Role): boolean {
  return hasPermission(role, 'profile:update');
}

type BusinessLifecycleStatus =
  'uninvited' | 'invited' | 'expired' | 'active' | 'onboarded' | 'disabled';

export function canCreateBusiness(role: Role): boolean {
  return hasPermission(role, 'businesses:create');
}

export function canUpdateBusiness(
  role: Role,
  status: BusinessLifecycleStatus,
): boolean {
  if (!hasPermission(role, 'businesses:update')) return false;
  return role === 'admin' || status === 'uninvited';
}

export function canDeleteBusiness(
  role: Role,
  status: BusinessLifecycleStatus,
): boolean {
  return hasPermission(role, 'businesses:delete') && status === 'uninvited';
}

export function shouldShowDashboardLink(role: Role): boolean {
  return isInternalRole(role);
}
