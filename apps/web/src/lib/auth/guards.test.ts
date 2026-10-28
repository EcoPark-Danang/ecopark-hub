import { describe, expect, it } from 'vitest';

import { loginPath, routeRedirect } from './guards';

describe('routeRedirect', () => {
  it('sends business users away from the internal dashboard', () => {
    expect(routeRedirect('business', '/quan-tri')).toBe('/doanh-nghiep');
  });

  it('sends internal users away from the business portal', () => {
    expect(routeRedirect('admin', '/doanh-nghiep')).toBe('/quan-tri');
    expect(routeRedirect('officer', '/doanh-nghiep')).toBe('/quan-tri');
    expect(routeRedirect('viewer', '/doanh-nghiep')).toBe('/quan-tri');
  });

  it('allows users to open routes they can access', () => {
    expect(routeRedirect('admin', '/quan-tri')).toBeNull();
    expect(routeRedirect('business', '/doanh-nghiep')).toBeNull();
    expect(routeRedirect('viewer', '/quan-tri/ho-so')).toBeNull();
  });

  it('keeps a business in onboarding until information is confirmed', () => {
    expect(routeRedirect('business', '/doanh-nghiep', true)).toBe(
      '/doanh-nghiep/xac-nhan-thong-tin',
    );
    expect(
      routeRedirect('business', '/doanh-nghiep/xac-nhan-thong-tin', true),
    ).toBeNull();
  });

  it('sends an onboarded business away from the onboarding page', () => {
    expect(
      routeRedirect('business', '/doanh-nghiep/xac-nhan-thong-tin', false),
    ).toBe('/doanh-nghiep');
  });
});

describe('loginPath', () => {
  it('preserves the requested path for the login redirect', () => {
    expect(loginPath('/quan-tri', '?page=2')).toBe(
      '/dang-nhap?next=%2Fquan-tri%3Fpage%3D2',
    );
  });
});
