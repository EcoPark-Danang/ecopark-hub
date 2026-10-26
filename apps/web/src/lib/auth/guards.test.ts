import { describe, expect, it } from 'vitest';

import { loginPath, routeRedirect } from './guards';

describe('routeRedirect', () => {
  it('sends business users away from the internal dashboard', () => {
    expect(routeRedirect('business', '/tong-quan')).toBe('/doanh-nghiep');
  });

  it('sends internal users away from the business portal', () => {
    expect(routeRedirect('admin', '/doanh-nghiep')).toBe('/tong-quan');
    expect(routeRedirect('officer', '/doanh-nghiep')).toBe('/tong-quan');
    expect(routeRedirect('viewer', '/doanh-nghiep')).toBe('/tong-quan');
  });

  it('allows users to open routes they can access', () => {
    expect(routeRedirect('admin', '/tong-quan')).toBeNull();
    expect(routeRedirect('business', '/doanh-nghiep')).toBeNull();
    expect(routeRedirect('viewer', '/ho-so')).toBeNull();
  });
});

describe('loginPath', () => {
  it('preserves the requested path for the login redirect', () => {
    expect(loginPath('/tong-quan', '?page=2')).toBe(
      '/dang-nhap?next=%2Ftong-quan%3Fpage%3D2',
    );
  });
});
