import { NextRequest } from 'next/server';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { resolveProxyAuth } from '@/lib/auth/proxy-auth';

import { proxy } from './proxy';

vi.mock('@/lib/auth/proxy-auth', () => ({
  resolveProxyAuth: vi.fn(),
}));

const resolveProxyAuthMock = vi.mocked(resolveProxyAuth);

describe('proxy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resolveProxyAuthMock.mockReturnValue({ type: 'next' });
  });

  it('does not read the current time while evaluating a request', () => {
    proxy(new NextRequest('http://localhost/quan-tri'));

    expect(resolveProxyAuthMock).toHaveBeenCalledWith(
      expect.not.objectContaining({ now: expect.anything() }),
    );
  });

  it('forwards and exposes a valid incoming request ID', () => {
    const response = proxy(
      new NextRequest('http://localhost/quan-tri', {
        headers: { 'x-request-id': 'incoming-123' },
      }),
    );

    expect(response.headers.get('x-request-id')).toBe('incoming-123');
    expect(resolveProxyAuthMock).toHaveBeenCalledWith(
      expect.objectContaining({
        hasAccessCookie: false,
        hasRefreshCookie: false,
      }),
    );
  });

  it('generates a request ID for redirects too', () => {
    resolveProxyAuthMock.mockReturnValue({
      type: 'redirect',
      destination: '/dang-nhap?next=%2Fquan-tri',
    });

    const response = proxy(new NextRequest('http://localhost/quan-tri'));

    expect(response.headers.get('x-request-id')).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });
});
