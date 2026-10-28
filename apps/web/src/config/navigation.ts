import { hasPermission } from '@/lib/auth/permissions';
import type { Role } from '@/types/role';

export type NavIcon = 'dashboard' | 'building' | 'user';

export type NavItem = {
  href:
    '/quan-tri' | '/doanh-nghiep' | '/quan-tri/ho-so' | '/doanh-nghiep/ho-so';
  label: string;
  icon: NavIcon;
};

const NAV_ITEMS: readonly (NavItem & {
  permission: Parameters<typeof hasPermission>[1];
})[] = [
  {
    href: '/quan-tri',
    label: 'Quản trị',
    icon: 'dashboard',
    permission: 'dashboard:view',
  },
  {
    href: '/doanh-nghiep',
    label: 'Doanh nghiệp',
    icon: 'building',
    permission: 'portal:view',
  },
  {
    href: '/quan-tri/ho-so',
    label: 'Hồ sơ',
    icon: 'user',
    permission: 'profile:view',
  },
  {
    href: '/doanh-nghiep/ho-so',
    label: 'Hồ sơ',
    icon: 'user',
    permission: 'profile:view',
  },
];

export function getNavigation(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => {
    if (item.href === '/doanh-nghiep' || item.href === '/doanh-nghiep/ho-so') {
      return role === 'business' && hasPermission(role, item.permission);
    }

    return role !== 'business' && hasPermission(role, item.permission);
  }).map((item) => ({
    href: item.href,
    icon: item.icon,
    label: item.label,
  }));
}

export function getPageTitle(pathname: string): string {
  const item = NAV_ITEMS.find((entry) => pathname.startsWith(entry.href));
  return item?.label ?? 'Ecopark Hub';
}
