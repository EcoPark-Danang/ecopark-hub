import { NextRequest } from 'next/server';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { refreshAuthSession } from '@/features/auth/server';
import { ApiError } from '@/lib/api/errors';

import { GET } from './route';

vi.mock('@/features/auth/server', () => ({
  refreshAuthSession: vi.fn(),
}));

const refreshAuthSessionMock = vi.mocked(refreshAuthSession);

describe('GET /api/auth/refresh', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('keeps the user on a retryable error instead of redirecting to login', async () => {
    refreshAuthSessionMock.mockRejectedValue(
      new ApiError({
        status: 503,
        code: 'SERVICE_UNAVAILABLE',
        message: 'Không thể kết nối tới máy chủ.',
      }),
    );

    const response = await GET(
      new NextRequest(
        'http://localhost:3001/api/auth/refresh?next=%2Fquan-tri',
        { headers: { Origin: 'http://localhost:3001' } },
      ),
    );

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'SERVICE_UNAVAILABLE' },
    });
  });

  it('redirects to login when the refresh session is invalid', async () => {
    refreshAuthSessionMock.mockRejectedValue(
      new ApiError({
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Phiên đăng nhập đã hết hạn.',
      }),
    );

    const response = await GET(
      new NextRequest(
        'http://localhost:3001/api/auth/refresh?next=%2Fquan-tri',
        { headers: { Origin: 'http://localhost:3001' } },
      ),
    );

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toContain('/dang-nhap');
  });
});
