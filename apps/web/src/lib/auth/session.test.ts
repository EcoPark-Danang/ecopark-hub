import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import type { SessionUser } from '@/types/session';

import { readAccessToken, readRefreshToken } from './cookies';
import { getSession, requireAuthenticatedSession } from './session';

vi.mock('./cookies', () => ({
  readAccessToken: vi.fn(),
  readRefreshToken: vi.fn(),
}));

vi.mock('@/lib/api/server', () => ({
  serverFetch: vi.fn(),
}));

const readAccessTokenMock = vi.mocked(readAccessToken);
const readRefreshTokenMock = vi.mocked(readRefreshToken);
const serverFetchMock = vi.mocked(serverFetch);

const user: SessionUser = {
  id: 1,
  email: 'admin@ecopark.local',
  fullName: 'Quản trị viên',
  role: 'admin',
  status: 'active',
  businessId: null,
  zoneIds: [],
  onboardingRequired: false,
};

describe('getSession', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    readAccessTokenMock.mockResolvedValue('access-token');
    readRefreshTokenMock.mockResolvedValue('refresh-token');
  });

  it('returns anonymous without an access or refresh token', async () => {
    readAccessTokenMock.mockResolvedValue(null);
    readRefreshTokenMock.mockResolvedValue(null);

    await expect(getSession()).resolves.toEqual({ status: 'anonymous' });
    expect(serverFetchMock).not.toHaveBeenCalled();
  });

  it('returns expired when only the refresh token remains', async () => {
    readAccessTokenMock.mockResolvedValue(null);

    await expect(getSession()).resolves.toEqual({ status: 'expired' });
    expect(serverFetchMock).not.toHaveBeenCalled();
  });

  it('returns the authenticated session with its access token', async () => {
    serverFetchMock.mockResolvedValue(user);

    await expect(getSession()).resolves.toEqual({
      status: 'authenticated',
      user,
      accessToken: 'access-token',
    });
  });

  it('maps a 401 response to an expired session', async () => {
    serverFetchMock.mockRejectedValue(
      new ApiError({
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Phiên đăng nhập đã hết hạn.',
      }),
    );

    await expect(getSession()).resolves.toEqual({ status: 'expired' });
  });

  it.each([429, 500, 502, 503])(
    'maps a %i response to an unavailable session',
    async (status) => {
      serverFetchMock.mockRejectedValue(
        new ApiError({
          status,
          code:
            status === 429 ? 'SERVICE_UNAVAILABLE' : 'INTERNAL_SERVER_ERROR',
          message: 'Tạm thời không khả dụng.',
        }),
      );

      await expect(getSession()).resolves.toEqual({ status: 'unavailable' });
    },
  );

  it('rethrows non-transient API errors', async () => {
    const error = new ApiError({
      status: 403,
      code: 'FORBIDDEN',
      message: 'Không có quyền.',
    });
    serverFetchMock.mockRejectedValue(error);

    await expect(getSession()).rejects.toBe(error);
  });
});

describe('requireAuthenticatedSession', () => {
  it('returns the authenticated session', () => {
    const session = {
      status: 'authenticated' as const,
      user,
      accessToken: 'access-token',
    };

    expect(requireAuthenticatedSession(session)).toBe(session);
  });

  it('returns 401 for an expired session so the client can refresh', () => {
    expect.assertions(2);

    try {
      requireAuthenticatedSession({ status: 'expired' });
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        status: 401,
        code: 'UNAUTHORIZED',
      });
    }
  });

  it('returns 401 for an anonymous session', () => {
    expect.assertions(2);

    try {
      requireAuthenticatedSession({ status: 'anonymous' });
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        status: 401,
        code: 'UNAUTHORIZED',
      });
    }
  });

  it('returns 503 when the session API is unavailable', () => {
    expect.assertions(2);

    try {
      requireAuthenticatedSession({ status: 'unavailable' });
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        status: 503,
        code: 'SERVICE_UNAVAILABLE',
      });
    }
  });
});
