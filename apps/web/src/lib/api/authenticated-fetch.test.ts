import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { readAccessToken } from '@/lib/auth/cookies';

import {
  authenticatedFetch,
  authenticatedFetchPaginated,
  authenticatedFetchWithStatus,
} from './authenticated-fetch';
import { ApiError } from './errors';
import {
  serverFetch,
  serverFetchPaginated,
  serverFetchWithStatus,
} from './server';

vi.mock('@/lib/auth/cookies', () => ({
  readAccessToken: vi.fn(),
}));

vi.mock('./server', () => ({
  serverFetch: vi.fn(),
  serverFetchPaginated: vi.fn(),
  serverFetchWithStatus: vi.fn(),
}));

const readAccessTokenMock = vi.mocked(readAccessToken);
const serverFetchMock = vi.mocked(serverFetch);
const serverFetchWithStatusMock = vi.mocked(serverFetchWithStatus);
const serverFetchPaginatedMock = vi.mocked(serverFetchPaginated);
const responseSchema = z.object({ id: z.number() });

describe('authenticatedFetch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('forwards the access token through serverFetch', async () => {
    readAccessTokenMock.mockResolvedValue('access-token');
    serverFetchMock.mockResolvedValue({ id: 1 });

    await expect(
      authenticatedFetch('/profile', { schema: responseSchema }),
    ).resolves.toEqual({ id: 1 });

    expect(serverFetchMock).toHaveBeenCalledWith('/profile', {
      schema: responseSchema,
      token: 'access-token',
    });
  });

  it('returns canonical unauthorized when the access token is missing', async () => {
    readAccessTokenMock.mockResolvedValue(null);

    await expect(
      authenticatedFetch('/profile', { schema: responseSchema }),
    ).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' });
    expect(serverFetchMock).not.toHaveBeenCalled();
  });

  it('does not refresh or perform a session lookup', async () => {
    readAccessTokenMock.mockResolvedValue('access-token');
    serverFetchMock.mockRejectedValue(
      new ApiError({
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Phiên đăng nhập đã hết hạn.',
      }),
    );

    await expect(
      authenticatedFetch('/profile', { schema: responseSchema }),
    ).rejects.toMatchObject({ status: 401 });
    expect(serverFetchMock).toHaveBeenCalledTimes(1);
  });

  it('preserves paginated responses through the same access-token boundary', async () => {
    readAccessTokenMock.mockResolvedValue('access-token');
    const paginated = {
      data: { id: 1 },
      pagination: {
        type: 'offset' as const,
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
      },
      meta: {},
    };
    serverFetchPaginatedMock.mockResolvedValue(paginated);

    await expect(
      authenticatedFetchPaginated('/users', { schema: responseSchema }),
    ).resolves.toEqual(paginated);

    expect(serverFetchPaginatedMock).toHaveBeenCalledWith('/users', {
      schema: responseSchema,
      token: 'access-token',
    });
  });

  it('uses the same unauthorized policy for paginated requests', async () => {
    readAccessTokenMock.mockResolvedValue(null);

    await expect(
      authenticatedFetchPaginated('/users', { schema: responseSchema }),
    ).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' });
    expect(serverFetchPaginatedMock).not.toHaveBeenCalled();
  });
});

describe('authenticatedFetchWithStatus', () => {
  beforeEach(() => vi.clearAllMocks());

  it('forwards the token and returns the upstream status', async () => {
    readAccessTokenMock.mockResolvedValue('access-token');
    serverFetchWithStatusMock.mockResolvedValue({
      data: { id: 1 },
      status: 201,
    });

    await expect(
      authenticatedFetchWithStatus('/x', { schema: responseSchema }),
    ).resolves.toEqual({ data: { id: 1 }, status: 201 });
    expect(serverFetchWithStatusMock).toHaveBeenCalledWith('/x', {
      schema: responseSchema,
      token: 'access-token',
    });
  });

  it('returns unauthorized when the access token is missing', async () => {
    readAccessTokenMock.mockResolvedValue(null);

    await expect(
      authenticatedFetchWithStatus('/x', { schema: responseSchema }),
    ).rejects.toMatchObject({ status: 401 });
  });
});
