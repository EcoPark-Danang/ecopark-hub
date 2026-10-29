import { describe, expect, it } from 'vitest';

import { getBreadcrumbs, getNavigation, getPageTitle } from './navigation';

describe('navigation filtering', () => {
  it('shows dashboard, businesses, users, and profile to admins with appropriate groups', () => {
    const adminNav = getNavigation('admin');
    expect(adminNav.map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/doanh-nghiep',
      '/quan-tri/nguoi-dung',
      '/quan-tri/ho-so',
    ]);
    expect(adminNav.find((item) => item.href === '/quan-tri')?.group).toBe(
      'core',
    );
    expect(
      adminNav.find((item) => item.href === '/quan-tri/ho-so')?.group,
    ).toBe('system');
  });

  it('shows dashboard, businesses, and profile to officers and viewers', () => {
    expect(getNavigation('officer').map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/doanh-nghiep',
      '/quan-tri/ho-so',
    ]);
    expect(getNavigation('viewer').map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/doanh-nghiep',
      '/quan-tri/ho-so',
    ]);
    expect(getNavigation('data_entry').map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/doanh-nghiep',
      '/quan-tri/ho-so',
    ]);
  });

  it('shows the portal and profile to business users', () => {
    expect(getNavigation('business').map((item) => item.href)).toEqual([
      '/doanh-nghiep',
      '/doanh-nghiep/ho-so',
    ]);
  });

  it('resolves correct page title based on path specificity', () => {
    expect(getPageTitle('/quan-tri')).toBe('Tổng Quan');
    expect(getPageTitle('/quan-tri/doanh-nghiep')).toBe('Doanh Nghiệp');
    expect(getPageTitle('/quan-tri/nguoi-dung')).toBe('Người Dùng');
    expect(getPageTitle('/quan-tri/ho-so')).toBe('Hồ sơ');
    expect(getPageTitle('/doanh-nghiep')).toBe('Thông Tin Doanh nghiệp');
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
