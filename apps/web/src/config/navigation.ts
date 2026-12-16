import type { Route } from 'next';

import { hasPermission } from '@/lib/auth/permissions';
import type { Permission } from '@/lib/auth/permissions';
import type { Role } from '@/types/role';

export type NavIcon =
  | 'assignment'
  | 'building'
  | 'dashboard'
  | 'factory'
  | 'fileCheck'
  | 'phone'
  | 'recycle'
  | 'search'
  | 'settings'
  | 'user'
  | 'users';

export type NavGroup =
  | 'businesses'
  | 'enterprise360'
  | 'overview'
  | 'recycling'
  | 'reports'
  | 'system';

export type NavAudience = 'business' | 'internal';
export type NavItem = {
  href: Route;
  label: string;
  icon: NavIcon;
  group: NavGroup;
  sectionLabel: string;
  permission: Permission;
  audience: NavAudience;
  roles?: readonly Role[];
};

export type NavSection = {
  key: NavGroup;
  label: string;
  icon: NavIcon;
  items: NavItem[];
};

type NavigationSectionDefinition = Omit<NavSection, 'items'> & {
  items: readonly Omit<NavItem, 'group' | 'sectionLabel'>[];
};

const SECTION_DEFINITIONS: readonly NavigationSectionDefinition[] = [
  {
    key: 'overview',
    label: 'Tổng quan',
    icon: 'dashboard',
    items: [
      {
        href: '/quan-tri',
        label: 'Thống kê',
        icon: 'dashboard',
        permission: 'dashboard:view',
        audience: 'internal',
      },
      {
        href: '/quan-tri/tra-cuu',
        label: 'Tra cứu tổng hợp',
        icon: 'search',
        permission: 'dashboard:view',
        audience: 'internal',
        roles: ['admin', 'officer', 'viewer'],
      },
      {
        href: '/doanh-nghiep',
        label: 'Bảng điều khiển',
        icon: 'dashboard',
        permission: 'portal:view',
        audience: 'business',
      },
    ],
  },
  {
    // Internal staff reach one business's 360 view from this list.
    key: 'businesses',
    label: 'Doanh nghiệp',
    icon: 'building',
    items: [
      {
        href: '/quan-tri/doanh-nghiep',
        label: 'Danh sách doanh nghiệp',
        icon: 'building',
        permission: 'businesses:view',
        audience: 'internal',
      },
    ],
  },
  {
    // The signed-in business's own 360 view.
    key: 'enterprise360',
    label: 'Doanh nghiệp 360',
    icon: 'factory',
    items: [
      {
        href: '/doanh-nghiep/thong-tin',
        label: 'Thông tin doanh nghiệp',
        icon: 'building',
        permission: 'portal:view',
        audience: 'business',
      },
      {
        href: '/doanh-nghiep/quan-trac',
        label: 'Kết quả quan trắc',
        icon: 'search',
        permission: 'portal:view',
        audience: 'business',
      },
    ],
  },
  {
    key: 'reports',
    label: 'Báo cáo',
    icon: 'assignment',
    items: [
      {
        href: '/bao-cao/nop',
        label: 'Nộp báo cáo',
        icon: 'fileCheck',
        permission: 'reports:create',
        audience: 'internal',
      },
      {
        // Staff see the reports they created (creator-scoped history).
        href: '/bao-cao/danh-sach',
        label: 'Danh sách báo cáo',
        icon: 'assignment',
        permission: 'reports:create',
        audience: 'internal',
      },
      {
        href: '/bao-cao/duyet',
        label: 'Duyệt báo cáo',
        icon: 'fileCheck',
        permission: 'reports:review',
        audience: 'internal',
      },
      {
        href: '/doanh-nghiep/bao-cao/nop-bao-cao',
        label: 'Nộp báo cáo',
        icon: 'fileCheck',
        permission: 'reports:submit',
        audience: 'business',
      },
      {
        href: '/doanh-nghiep/bao-cao/lich-su',
        label: 'Lịch sử báo cáo',
        icon: 'assignment',
        permission: 'reports:submit',
        audience: 'business',
      },
    ],
  },
  {
    key: 'recycling',
    label: 'Tái chế & Phế phẩm',
    icon: 'recycle',
    items: [
      {
        href: '/tai-che-phe-pham/danh-sach',
        label: 'Danh sách & tìm kiếm',
        icon: 'search',
        permission: 'catalog:view',
        audience: 'internal',
        roles: ['admin', 'officer', 'viewer'],
      },
      {
        href: '/tai-che-phe-pham/goi-y',
        label: 'Gợi ý cho Doanh nghiệp',
        icon: 'recycle',
        permission: 'catalog:view',
        audience: 'internal',
        roles: ['admin', 'officer', 'viewer'],
      },
      {
        href: '/doanh-nghiep/phe-pham',
        label: 'Sàn cung – cầu phế phẩm',
        icon: 'search',
        permission: 'catalog:view',
        audience: 'business',
      },
      {
        href: '/doanh-nghiep/phe-pham/goi-y',
        label: 'Gợi ý kết nối',
        icon: 'recycle',
        permission: 'catalog:view',
        audience: 'business',
      },
    ],
  },
  {
    key: 'system',
    label: 'Quản trị hệ thống',
    icon: 'settings',
    items: [
      {
        href: '/quan-tri/nguoi-dung',
        label: 'Người Dùng',
        icon: 'users',
        permission: 'users:manage',
        audience: 'internal',
      },
      {
        href: '/quan-tri/ky-bao-cao',
        label: 'Quản lý kỳ báo cáo',
        icon: 'assignment',
        permission: 'system:configure',
        audience: 'internal',
      },
      {
        href: '/quan-tri/khu-cong-nghiep',
        label: 'Khu công nghiệp',
        icon: 'factory',
        permission: 'system:configure',
        audience: 'internal',
      },
    ],
  },
];

const ALL_NAV_ITEMS: readonly NavItem[] = SECTION_DEFINITIONS.flatMap(
  (section) =>
    section.items.map((item) => ({
      ...item,
      group: section.key,
      sectionLabel: section.label,
    })),
);

function isVisible(item: NavItem, role: Role) {
  const audienceMatches =
    item.audience === 'business' ? role === 'business' : role !== 'business';
  const roleMatches = !item.roles || item.roles.includes(role);

  return audienceMatches && roleMatches && hasPermission(role, item.permission);
}

export function getNavigation(role: Role): NavItem[] {
  return ALL_NAV_ITEMS.filter((item) => isVisible(item, role));
}

export function getNavigationSections(role: Role): NavSection[] {
  return SECTION_DEFINITIONS.map((section) => ({
    ...section,
    items: getNavigation(role).filter((item) => item.group === section.key),
  })).filter((section) => section.items.length > 0);
}

function findNavigationItem(pathname: string) {
  return [...ALL_NAV_ITEMS]
    .sort((a, b) => b.href.length - a.href.length)
    .find(
      (entry) =>
        pathname === entry.href || pathname.startsWith(`${entry.href}/`),
    );
}

export function getPageTitle(pathname: string): string {
  if (pathname === '/quan-tri') return 'Tổng Quan';
  if (pathname === '/quan-tri/doanh-nghiep') return 'Doanh Nghiệp';
  if (pathname === '/quan-tri/nguoi-dung') return 'Người Dùng';
  if (pathname === '/quan-tri/ho-so') return 'Hồ sơ';
  if (pathname === '/doanh-nghiep') return 'Tổng quan';
  if (pathname === '/doanh-nghiep/ho-so') return 'Hồ sơ';
  if (pathname === '/doanh-nghiep/thong-tin/chinh-sua') {
    return 'Chỉnh sửa thông tin doanh nghiệp';
  }
  if (pathname === '/doanh-nghiep/xac-nhan-thong-tin') {
    return 'Xác nhận thông tin doanh nghiệp';
  }

  return findNavigationItem(pathname)?.label ?? 'Ecopark Hub';
}

export type BreadcrumbItem = {
  label: string;
  href?: Route;
};

export function getBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const cleanPath = pathname.split('?')[0] ?? pathname;
  const item = findNavigationItem(cleanPath);

  if (cleanPath === '/quan-tri') {
    return [{ label: 'Quản trị', href: '/quan-tri' }, { label: 'Tổng quan' }];
  }
  if (cleanPath === '/doanh-nghiep') {
    return [
      { label: 'Doanh nghiệp', href: '/doanh-nghiep' },
      { label: 'Tổng quan' },
    ];
  }
  if (cleanPath === '/doanh-nghiep/ho-so') {
    return [
      { label: 'Doanh nghiệp', href: '/doanh-nghiep' },
      { label: 'Hồ sơ cá nhân' },
    ];
  }
  if (cleanPath === '/doanh-nghiep/thong-tin/chinh-sua') {
    return [
      { label: 'Doanh nghiệp 360', href: '/doanh-nghiep' },
      { label: 'Thông tin doanh nghiệp', href: '/doanh-nghiep/thong-tin' },
      { label: 'Chỉnh sửa thông tin' },
    ];
  }
  if (cleanPath === '/quan-tri/doanh-nghiep') {
    return [
      { label: 'Quản trị', href: '/quan-tri' },
      { label: 'Doanh nghiệp' },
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
  if (cleanPath === '/quan-tri/doanh-nghiep/tao-moi') {
    return [
      { label: 'Quản trị', href: '/quan-tri' },
      { label: 'Doanh nghiệp', href: '/quan-tri/doanh-nghiep' },
      { label: 'Thêm mới' },
    ];
  }
  if (item) {
    const rootHref =
      item.audience === 'business' ? '/doanh-nghiep' : '/quan-tri';
    return [
      { label: item.sectionLabel, href: rootHref },
      { label: item.label },
    ];
  }

  return [{ label: getPageTitle(cleanPath) }];
}
