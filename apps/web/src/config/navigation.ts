import { hasPermission } from '@/lib/auth/permissions';
import type { Role } from '@/types/role';

export type NavIcon = 'dashboard' | 'building' | 'user';

export type NavItem = {
  href: '/tong-quan' | '/doanh-nghiep' | '/ho-so';
  label: string;
  icon: NavIcon;
};

const NAV_ITEMS: readonly (NavItem & {
  permission: Parameters<typeof hasPermission>[1];
})[] = [
  {
    href: '/tong-quan',
    label: 'Tổng quan',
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
    href: '/ho-so',
    label: 'Hồ sơ',
    icon: 'user',
    permission: 'profile:view',
  },
];

export function getNavigation(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => hasPermission(role, item.permission)).map(
    (item) => ({
      href: item.href,
      icon: item.icon,
      label: item.label,
    }),
  );
}

export function getPageTitle(pathname: string): string {
  const item = NAV_ITEMS.find((entry) => pathname.startsWith(entry.href));
  return item?.label ?? 'Ecopark Hub';
}
