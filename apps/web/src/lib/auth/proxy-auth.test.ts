import { describe, expect, it } from 'vitest';

import { resolveProxyAuth } from './proxy-auth';

describe('resolveProxyAuth', () => {
  it.each([
    {
      name: 'public route without cookies',
      input: {
        pathname: '/',
        search: '',
        hasAccessCookie: false,
        hasRefreshCookie: false,
      },
      result: { type: 'next' },
    },
    {
      name: 'protected route without cookies',
      input: {
        pathname: '/quan-tri',
        search: '?tab=users',
        hasAccessCookie: false,
        hasRefreshCookie: false,
      },
      result: {
        type: 'redirect',
        destination: '/dang-nhap?next=%2Fquan-tri%3Ftab%3Dusers',
      },
    },
    {
      name: 'protected route with only refresh cookie',
      input: {
        pathname: '/quan-tri',
        search: '',
        hasAccessCookie: false,
        hasRefreshCookie: true,
      },
      result: {
        type: 'redirect',
        destination: '/api/auth/refresh?next=%2Fquan-tri',
      },
    },
    {
      name: 'protected route with both cookies',
      input: {
        pathname: '/quan-tri',
        search: '',
        hasAccessCookie: true,
        hasRefreshCookie: true,
      },
      result: { type: 'next' },
    },
  ])('$name → expected route decision', ({ input, result }) => {
    expect(resolveProxyAuth(input)).toEqual(result);
  });

  it.each([
    { hasAccessCookie: false, hasRefreshCookie: false },
    { hasAccessCookie: true, hasRefreshCookie: false },
    { hasAccessCookie: false, hasRefreshCookie: true },
    { hasAccessCookie: true, hasRefreshCookie: true },
  ])('always allows the auth page for cookie state %#', (cookies) => {
    expect(
      resolveProxyAuth({ pathname: '/dang-nhap', search: '', ...cookies }),
    ).toEqual({ type: 'next' });
  });

  it('does not decode token claims or perform role redirects', () => {
    expect(
      resolveProxyAuth({
        pathname: '/quan-tri',
        search: '',
        hasAccessCookie: true,
        hasRefreshCookie: true,
      }),
    ).toEqual({ type: 'next' });
  });
});
