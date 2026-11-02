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
});
