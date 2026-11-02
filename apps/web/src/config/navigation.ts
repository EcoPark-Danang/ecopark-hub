import { hasPermission } from '@/lib/auth/permissions';
import type { Role } from '@/types/role';

export type NavIcon = 'dashboard' | 'building' | 'user' | 'users';
export type NavGroup = 'core' | 'system';

export type NavItem = {
  href:
    | '/quan-tri'
    | '/quan-tri/doanh-nghiep'
    | '/quan-tri/nguoi-dung'
    | '/doanh-nghiep'
    | '/quan-tri/ho-so'
    | '/doanh-nghiep/ho-so';
  label: string;
  icon: NavIcon;
  group: NavGroup;
};

const NAV_ITEMS: readonly (NavItem & {
  permission: Parameters<typeof hasPermission>[1];
})[] = [
  {
    href: '/quan-tri',
    label: 'Tổng Quan',
    icon: 'dashboard',
    group: 'core',
    permission: 'dashboard:view',
  },
  {
    href: '/quan-tri/doanh-nghiep',
    label: 'Doanh Nghiệp',
    icon: 'building',
    group: 'core',
    permission: 'catalog:view',
  },
  {
    href: '/quan-tri/nguoi-dung',
    label: 'Người Dùng',
    icon: 'users',
    group: 'core',
    permission: 'users:manage',
  },
  {
    href: '/doanh-nghiep',
    label: 'Thông Tin Doanh nghiệp',
    icon: 'building',
    group: 'core',
    permission: 'portal:view',
  },
  {
    href: '/quan-tri/ho-so',
    label: 'Hồ sơ',
    icon: 'user',
    group: 'system',
    permission: 'profile:view',
  },
  {
    href: '/doanh-nghiep/ho-so',
    label: 'Hồ sơ',
    icon: 'user',
    group: 'system',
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
    group: item.group,
  }));
}

export function getPageTitle(pathname: string): string {
  // Match most specific path first
  const sorted = [...NAV_ITEMS].sort((a, b) => b.href.length - a.href.length);
  const item = sorted.find(
    (entry) => pathname === entry.href || pathname.startsWith(`${entry.href}/`),
  );
  return item?.label ?? 'Ecopark Hub';
}

export type BreadcrumbItem = {
  label: string;
  href?: NavItem['href'];
};

export function getBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const cleanPath = pathname.split('?')[0] ?? pathname;

  if (cleanPath === '/quan-tri') {
    return [{ label: 'Quản trị', href: '/quan-tri' }, { label: 'Tổng quan' }];
  }
  if (cleanPath === '/quan-tri/doanh-nghiep') {
    return [
      { label: 'Quản trị', href: '/quan-tri' },
      { label: 'Doanh nghiệp' },
    ];
  }
  if (cleanPath === '/quan-tri/doanh-nghiep/tao-moi') {
    return [
      { label: 'Quản trị', href: '/quan-tri' },
      { label: 'Doanh nghiệp', href: '/quan-tri/doanh-nghiep' },
      { label: 'Thêm mới' },
    ];
  }
  if (cleanPath === '/quan-tri/nguoi-dung') {
    return [{ label: 'Quản trị', href: '/quan-tri' }, { label: 'Người dùng' }];
  }
  if (cleanPath === '/quan-tri/ho-so') {
    return [
      { label: 'Quản trị', href: '/quan-tri' },
      { label: 'Hồ sơ cá nhân' },
    ];
  }
  if (cleanPath === '/doanh-nghiep') {
    return [
      { label: 'Doanh nghiệp', href: '/doanh-nghiep' },
      { label: 'Thông tin chung' },
    ];
  }
  if (cleanPath === '/doanh-nghiep/ho-so') {
    return [
      { label: 'Doanh nghiệp', href: '/doanh-nghiep' },
      { label: 'Hồ sơ' },
    ];
  }
  if (cleanPath === '/doanh-nghiep/xac-nhan-thong-tin') {
    return [
      { label: 'Doanh nghiệp', href: '/doanh-nghiep' },
      { label: 'Xác nhận thông tin' },
    ];
  }

  return [{ label: getPageTitle(cleanPath) }];
}
