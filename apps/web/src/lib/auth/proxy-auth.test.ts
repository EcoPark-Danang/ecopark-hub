import { describe, expect, it } from 'vitest';

import { resolveProxyAuth } from './proxy-auth';

const now = 1_800_000_000_000;

function createToken(payload: unknown): string {
  const encoded = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return `header.${encoded}.signature`;
}

function tokenFor(role: string, options?: { onboardingRequired?: boolean }) {
  return createToken({
    exp: now / 1000 + 60,
    role,
    onboardingRequired: options?.onboardingRequired ?? false,
  });
}

describe('resolveProxyAuth', () => {
  it('sends anonymous visitors to login with the requested path', () => {
    expect(
      resolveProxyAuth({
        pathname: '/quan-tri/nguoi-dung',
        search: '?page=2',
      }),
    ).toEqual({
      type: 'redirect',
      destination: '/dang-nhap?next=%2Fquan-tri%2Fnguoi-dung%3Fpage%3D2',
    });
    expect(
      resolveProxyAuth({ pathname: '/bao-cao/duyet', search: '' }),
    ).toEqual({
      type: 'redirect',
      destination: '/dang-nhap?next=%2Fbao-cao%2Fduyet',
    });
  });

  it('lets the server validate an expired access token', () => {
    expect(
      resolveProxyAuth({
        pathname: '/quan-tri',
        search: '',
        accessToken: createToken({
          exp: now / 1000 - 1,
          role: 'admin',
        }),
        refreshToken: 'refresh-token',
      }),
    ).toEqual({ type: 'next' });
  });

  it('lets the server validate an opaque access token', () => {
    expect(
      resolveProxyAuth({
        pathname: '/quan-tri',
        search: '',
        accessToken: 'expired-access-token',
        refreshToken: 'refresh-token',
      }),
    ).toEqual({ type: 'next' });
  });

  it('refreshes when only the refresh cookie is present', () => {
    expect(
      resolveProxyAuth({
        pathname: '/quan-tri',
        search: '',
        refreshToken: 'refresh-token',
      }),
    ).toEqual({
      type: 'redirect',
      destination: '/api/auth/refresh?next=%2Fquan-tri',
    });
  });

  it('sends visitors without a refresh cookie to login', () => {
    expect(
      resolveProxyAuth({
        pathname: '/quan-tri',
        search: '',
        accessToken: tokenFor('admin'),
      }),
    ).toEqual({
      type: 'redirect',
      destination: '/dang-nhap?next=%2Fquan-tri',
    });
  });

  it('allows a valid session to continue', () => {
    expect(
      resolveProxyAuth({
        pathname: '/quan-tri/nguoi-dung',
        search: '',
        accessToken: tokenFor('admin'),
        refreshToken: 'refresh-token',
      }),
    ).toEqual({ type: 'next' });
  });

  it('redirects business users away from internal routes', () => {
    expect(
      resolveProxyAuth({
        pathname: '/quan-tri/nguoi-dung',
        search: '',
        accessToken: tokenFor('business'),
        refreshToken: 'refresh-token',
      }),
    ).toEqual({ type: 'redirect', destination: '/doanh-nghiep' });
    expect(
      resolveProxyAuth({
        pathname: '/bao-cao/duyet',
        search: '',
        accessToken: tokenFor('business'),
        refreshToken: 'refresh-token',
      }),
    ).toEqual({ type: 'redirect', destination: '/doanh-nghiep' });
  });

  it('redirects internal users away from the business portal', () => {
    expect(
      resolveProxyAuth({
        pathname: '/doanh-nghiep',
        search: '',
        accessToken: tokenFor('officer'),
        refreshToken: 'refresh-token',
      }),
    ).toEqual({ type: 'redirect', destination: '/quan-tri' });
  });

  it('keeps a business in onboarding until it is completed', () => {
    expect(
      resolveProxyAuth({
        pathname: '/doanh-nghiep',
        search: '',
        accessToken: tokenFor('business', { onboardingRequired: true }),
        refreshToken: 'refresh-token',
      }),
    ).toEqual({
      type: 'redirect',
      destination: '/doanh-nghiep/xac-nhan-thong-tin',
    });
  });

  it('sends an onboarded business away from onboarding', () => {
    expect(
      resolveProxyAuth({
        pathname: '/doanh-nghiep/xac-nhan-thong-tin',
        search: '',
        accessToken: tokenFor('business'),
        refreshToken: 'refresh-token',
      }),
    ).toEqual({ type: 'redirect', destination: '/doanh-nghiep' });
  });

  it('redirects signed-in users away from auth pages', () => {
    expect(
      resolveProxyAuth({
        pathname: '/dang-nhap',
        search: '',
        accessToken: tokenFor('admin'),
        refreshToken: 'refresh-token',
      }),
    ).toEqual({ type: 'redirect', destination: '/' });
  });

  it('keeps auth pages reachable when the access token is unusable', () => {
    expect(
      resolveProxyAuth({
        pathname: '/dang-nhap',
        search: '',
        accessToken: 'expired-access-token',
        refreshToken: 'refresh-token',
      }),
    ).toEqual({ type: 'next' });
    expect(
      resolveProxyAuth({
        pathname: '/dang-nhap',
        search: '',
        refreshToken: 'refresh-token',
      }),
    ).toEqual({ type: 'next' });
    expect(
      resolveProxyAuth({
        pathname: '/dang-nhap',
        search: '',
        accessToken: tokenFor('admin'),
      }),
    ).toEqual({ type: 'next' });
  });

  it('does not gate public routes', () => {
    expect(
      resolveProxyAuth({
        pathname: '/',
        search: '',
        accessToken: 'expired-access-token',
      }),
    ).toEqual({ type: 'next' });
  });
});
