import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  authenticatedFetch,
  authenticatedFetchPaginated,
} from '@/lib/api/authenticated-fetch';
import { ApiError } from '@/lib/api/errors';

import { GET, POST } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
  authenticatedFetchPaginated: vi.fn(),
}));

const authenticatedFetchMock = vi.mocked(authenticatedFetch);
const authenticatedFetchPaginatedMock = vi.mocked(authenticatedFetchPaginated);

function request(body?: unknown): Request {
  return new Request('http://localhost:3001/api/users?page=1&limit=20', {
    ...(body === undefined
      ? {}
      : { method: 'POST', body: JSON.stringify(body) }),
  });
}

describe('/api/users', () => {
  beforeEach(() => vi.clearAllMocks());

  it('preserves a BE unauthorized response', async () => {
    authenticatedFetchPaginatedMock.mockRejectedValue(
      new ApiError({
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Unauthorized',
      }),
    );

    const response = await GET(request());

    expect(response.status).toBe(401);
    expect(authenticatedFetchPaginatedMock).toHaveBeenCalledTimes(1);
  });

  it('preserves a BE forbidden response', async () => {
    authenticatedFetchPaginatedMock.mockRejectedValue(
      new ApiError({ status: 403, code: 'FORBIDDEN', message: 'Forbidden' }),
    );

    const response = await GET(request());

    expect(response.status).toBe(403);
  });

  it('forwards pagination and returns the BE envelope', async () => {
    authenticatedFetchPaginatedMock.mockResolvedValue({
      data: {
        items: [],
        total: 0,
        stats: { total: 0, invited: 0, active: 0, disabled: 0 },
      },
      pagination: {
        type: 'offset',
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      },
      meta: {},
    });

    const response = await GET(request());

    expect(response.status).toBe(200);
    expect(authenticatedFetchPaginatedMock).toHaveBeenCalledWith(
      '/users?page=1&limit=20',
      {
        schema: expect.anything(),
      },
    );
  });

  it('validates the body before forwarding a create request', async () => {
    const response = await POST(request({ invalid: true }));

    expect(response.status).toBe(400);
    expect(authenticatedFetchMock).not.toHaveBeenCalled();
  });
});
