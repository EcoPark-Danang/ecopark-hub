import { describe, expect, it } from 'vitest';

import {
  getBreadcrumbs,
  getNavigation,
  getNavigationSections,
  getPageTitle,
} from './navigation';

describe('navigation filtering', () => {
  it('shows the reference sections and nested routes to admins', () => {
    const adminNav = getNavigation('admin');
    expect(adminNav.map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/tra-cuu',
      '/quan-tri/doanh-nghiep',
      '/quan-tri/nguoi-dung',
      '/quan-tri/ky-bao-cao',
      '/quan-tri/khu-cong-nghiep',
      '/quan-tri/doanh-nghiep-360',
      '/quan-tri/doanh-nghiep-360/lich-su-bao-cao',
      '/quan-tri/doanh-nghiep-360/ket-qua-quan-trac',
      '/bao-cao/nop',
      '/bao-cao/duyet',
      '/bao-cao/danh-sach',
      '/tai-che-phe-pham/danh-sach',
      '/tai-che-phe-pham/goi-y',
      '/quan-tri/ho-so',
    ]);
    expect(adminNav.find((item) => item.href === '/quan-tri')?.group).toBe(
      'overview',
    );
    expect(
      adminNav.find((item) => item.href === '/quan-tri/ho-so')?.group,
    ).toBe('profile');
    expect(
      getNavigationSections('admin').map((section) => section.label),
    ).toEqual([
      'Tổng quan',
      'Admin',
      'Doanh nghiệp 360',
      'Báo cáo',
      'Tái chế & Phế phẩm',
      'Hồ sơ',
    ]);
  });

  it('filters internal sections by role permissions', () => {
    expect(getNavigation('officer').map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/tra-cuu',
      '/quan-tri/doanh-nghiep',
      '/quan-tri/doanh-nghiep-360',
      '/quan-tri/doanh-nghiep-360/lich-su-bao-cao',
      '/quan-tri/doanh-nghiep-360/ket-qua-quan-trac',
      '/bao-cao/duyet',
      '/bao-cao/danh-sach',
      '/tai-che-phe-pham/danh-sach',
      '/tai-che-phe-pham/goi-y',
      '/quan-tri/ho-so',
    ]);
    expect(getNavigation('viewer').map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/tra-cuu',
      '/quan-tri/doanh-nghiep',
      '/quan-tri/doanh-nghiep-360',
      '/quan-tri/doanh-nghiep-360/lich-su-bao-cao',
      '/quan-tri/doanh-nghiep-360/ket-qua-quan-trac',
      '/tai-che-phe-pham/danh-sach',
      '/tai-che-phe-pham/goi-y',
      '/quan-tri/ho-so',
    ]);
    expect(getNavigation('data_entry').map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/doanh-nghiep',
      '/quan-tri/ho-so',
    ]);
  });

  it('shows the shared shell projection for business users', () => {
    expect(getNavigation('business').map((item) => item.href)).toEqual([
      '/doanh-nghiep',
      '/doanh-nghiep/bao-cao/nop-bao-cao-6-buoc',
      '/doanh-nghiep/bao-cao/lich-su',
      '/doanh-nghiep/ho-so',
    ]);
    expect(
      getNavigationSections('business').map((section) => section.label),
    ).toEqual(['Tổng quan', 'Báo cáo', 'Hồ sơ']);
  });

  it('resolves correct page title based on path specificity', () => {
    expect(getPageTitle('/quan-tri')).toBe('Tổng Quan');
    expect(getPageTitle('/quan-tri/doanh-nghiep')).toBe('Doanh Nghiệp');
    expect(getPageTitle('/quan-tri/nguoi-dung')).toBe('Người Dùng');
    expect(getPageTitle('/quan-tri/ho-so')).toBe('Hồ sơ');
    expect(getPageTitle('/doanh-nghiep')).toBe('Thông Tin Doanh nghiệp');
    expect(getPageTitle('/doanh-nghiep/bao-cao/nop-bao-cao-6-buoc')).toBe(
      'Nộp báo cáo',
    );
  });

  it('resolves structured breadcrumbs for routes and nested routes', () => {
    expect(getBreadcrumbs('/quan-tri')).toEqual([
      { label: 'Quản trị', href: '/quan-tri' },
      { label: 'Tổng quan' },
    ]);
    expect(getBreadcrumbs('/quan-tri/doanh-nghiep')).toEqual([
      { label: 'Quản trị', href: '/quan-tri' },
      { label: 'Doanh nghiệp' },
    ]);
    expect(getBreadcrumbs('/quan-tri/doanh-nghiep/tao-moi')).toEqual([
      { label: 'Quản trị', href: '/quan-tri' },
      { label: 'Doanh nghiệp', href: '/quan-tri/doanh-nghiep' },
      { label: 'Thêm mới' },
    ]);
    expect(getBreadcrumbs('/quan-tri/nguoi-dung')).toEqual([
      { label: 'Quản trị', href: '/quan-tri' },
      { label: 'Người dùng' },
    ]);
    expect(getBreadcrumbs('/quan-tri/ho-so')).toEqual([
      { label: 'Quản trị', href: '/quan-tri' },
      { label: 'Hồ sơ cá nhân' },
    ]);
  });
});
