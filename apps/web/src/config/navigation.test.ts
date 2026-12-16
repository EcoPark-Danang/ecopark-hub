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
      '/bao-cao/nop',
      '/bao-cao/danh-sach',
      '/bao-cao/duyet',
      '/tai-che-phe-pham/danh-sach',
      '/tai-che-phe-pham/goi-y',
      '/quan-tri/nguoi-dung',
      '/quan-tri/ky-bao-cao',
      '/quan-tri/khu-cong-nghiep',
    ]);
    expect(adminNav.find((item) => item.href === '/quan-tri')?.group).toBe(
      'overview',
    );
    expect(
      getNavigationSections('admin').map((section) => section.label),
    ).toEqual([
      'Tổng quan',
      'Doanh nghiệp',
      'Báo cáo',
      'Tái chế & Phế phẩm',
      'Quản trị hệ thống',
    ]);
  });

  it('filters internal sections by role permissions', () => {
    expect(getNavigation('officer').map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/tra-cuu',
      '/quan-tri/doanh-nghiep',
      '/bao-cao/nop',
      '/bao-cao/danh-sach',
      '/bao-cao/duyet',
      '/tai-che-phe-pham/danh-sach',
      '/tai-che-phe-pham/goi-y',
    ]);
    expect(getNavigation('viewer').map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/tra-cuu',
      '/quan-tri/doanh-nghiep',
      '/tai-che-phe-pham/danh-sach',
      '/tai-che-phe-pham/goi-y',
    ]);
    expect(getNavigation('data_entry').map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/doanh-nghiep',
      '/bao-cao/nop',
      '/bao-cao/danh-sach',
    ]);
    expect(
      getNavigationSections('viewer').map((section) => section.label),
    ).toEqual(['Tổng quan', 'Doanh nghiệp', 'Tái chế & Phế phẩm']);
  });

  it('shows the shared shell projection for business users', () => {
    expect(getNavigation('business').map((item) => item.href)).toEqual([
      '/doanh-nghiep',
      '/doanh-nghiep/thong-tin',
      '/doanh-nghiep/quan-trac',
      '/doanh-nghiep/bao-cao/nop-bao-cao',
      '/doanh-nghiep/bao-cao/lich-su',
      '/doanh-nghiep/phe-pham',
      '/doanh-nghiep/phe-pham/goi-y',
    ]);
    expect(
      getNavigationSections('business').map((section) => section.label),
    ).toEqual([
      'Tổng quan',
      'Doanh nghiệp 360',
      'Báo cáo',
      'Tái chế & Phế phẩm',
    ]);
  });

  it('keeps the enterprise 360 section out of internal sidebars', () => {
    for (const role of ['admin', 'officer', 'viewer', 'data_entry'] as const) {
      expect(
        getNavigationSections(role).map((section) => section.key),
      ).not.toContain('enterprise360');
    }
  });

  it('resolves correct page title based on path specificity', () => {
    expect(getPageTitle('/quan-tri')).toBe('Tổng Quan');
    expect(getPageTitle('/quan-tri/doanh-nghiep')).toBe('Doanh Nghiệp');
    expect(getPageTitle('/quan-tri/nguoi-dung')).toBe('Người Dùng');
    expect(getPageTitle('/quan-tri/ho-so')).toBe('Hồ sơ');
    expect(getPageTitle('/doanh-nghiep')).toBe('Tổng quan');
    expect(getPageTitle('/doanh-nghiep/ho-so')).toBe('Hồ sơ');
    expect(getPageTitle('/doanh-nghiep/thong-tin')).toBe(
      'Thông tin doanh nghiệp',
    );
    expect(getPageTitle('/doanh-nghiep/thong-tin/chinh-sua')).toBe(
      'Chỉnh sửa thông tin doanh nghiệp',
    );
    expect(getPageTitle('/doanh-nghiep/xac-nhan-thong-tin')).toBe(
      'Xác nhận thông tin doanh nghiệp',
    );
    expect(getPageTitle('/doanh-nghiep/bao-cao/nop-bao-cao')).toBe(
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
    expect(getBreadcrumbs('/doanh-nghiep/quan-trac')).toEqual([
      { label: 'Doanh nghiệp 360', href: '/doanh-nghiep' },
      { label: 'Kết quả quan trắc' },
    ]);
    expect(getBreadcrumbs('/doanh-nghiep/thong-tin/chinh-sua')).toEqual([
      { label: 'Doanh nghiệp 360', href: '/doanh-nghiep' },
      { label: 'Thông tin doanh nghiệp', href: '/doanh-nghiep/thong-tin' },
      { label: 'Chỉnh sửa thông tin' },
    ]);
    expect(getBreadcrumbs('/doanh-nghiep/ho-so')).toEqual([
      { label: 'Doanh nghiệp', href: '/doanh-nghiep' },
      { label: 'Hồ sơ cá nhân' },
    ]);
    expect(getBreadcrumbs('/quan-tri/ho-so')).toEqual([
      { label: 'Quản trị', href: '/quan-tri' },
      { label: 'Hồ sơ cá nhân' },
    ]);
  });
});
