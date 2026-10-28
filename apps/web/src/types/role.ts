export const ROLES = [
  'admin',
  'officer',
  'viewer',
  'data_entry',
  'business',
] as const;

export type Role = (typeof ROLES)[number];

const INTERNAL_ROLE_SET: ReadonlySet<Role> = new Set<Role>([
  'admin',
  'officer',
  'viewer',
  'data_entry',
]);

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Quản trị viên',
  officer: 'Cán bộ quản lý',
  viewer: 'Người xem',
  data_entry: 'Nhập dữ liệu',
  business: 'Doanh nghiệp',
};

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && ROLES.includes(value as Role);
}

export function isInternalRole(role: Role): boolean {
  return INTERNAL_ROLE_SET.has(role);
}

export type HomeRoute = '/quan-tri' | '/doanh-nghiep';

export function roleHome(role: Role): HomeRoute {
  return role === 'business' ? '/doanh-nghiep' : '/quan-tri';
}
