import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import {
  clearAuthCookies,
  readRefreshToken,
  setAuthCookies,
} from '@/lib/auth/cookies';

import { refreshAuthSession } from './auth.server';

vi.mock('@/lib/api/server', () => ({
  serverFetch: vi.fn(),
}));

vi.mock('@/lib/auth/cookies', () => ({
  clearAuthCookies: vi.fn(),
  readRefreshToken: vi.fn(),
  setAuthCookies: vi.fn(),
}));

const serverFetchMock = vi.mocked(serverFetch);
const clearAuthCookiesMock = vi.mocked(clearAuthCookies);
const readRefreshTokenMock = vi.mocked(readRefreshToken);
const setAuthCookiesMock = vi.mocked(setAuthCookies);

const authResult = {
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  user: {
    id: 7,
    email: 'officer@ecopark.local',
    fullName: 'Cán bộ quản lý',
    role: 'officer' as const,
    status: 'active' as const,
    businessId: null,
    zoneIds: [3],
    onboardingRequired: false,
  },
};

describe('refreshAuthSession', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    readRefreshTokenMock.mockResolvedValue('old-refresh-token');
  });

  it('clears cookies when the refresh token is definitively invalid', async () => {
    serverFetchMock.mockRejectedValue(
      new ApiError({
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Phiên đăng nhập đã hết hạn.',
      }),
    );

    await expect(refreshAuthSession()).rejects.toMatchObject({ status: 401 });

    expect(clearAuthCookiesMock).toHaveBeenCalledOnce();
    expect(setAuthCookiesMock).not.toHaveBeenCalled();
  });

  it('preserves cookies when the refresh backend is temporarily unavailable', async () => {
    serverFetchMock.mockRejectedValue(
      new ApiError({
        status: 503,
        code: 'SERVICE_UNAVAILABLE',
        message: 'Không thể kết nối tới máy chủ.',
      }),
    );

    await expect(refreshAuthSession()).rejects.toMatchObject({ status: 503 });

    expect(clearAuthCookiesMock).not.toHaveBeenCalled();
    expect(setAuthCookiesMock).not.toHaveBeenCalled();
  });

  it('updates cookies after a successful officer refresh', async () => {
    serverFetchMock.mockResolvedValue(authResult);

    await expect(refreshAuthSession()).resolves.toEqual({
      user: authResult.user,
    });

    expect(setAuthCookiesMock).toHaveBeenCalledWith(authResult);
    expect(clearAuthCookiesMock).not.toHaveBeenCalled();
  });
});
