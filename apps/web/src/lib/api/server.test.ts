import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ApiError } from './errors';
import {
  serverFetch,
  serverFetchPaginated,
  serverFetchPaginatedForPage,
  serverFetchWithStatus,
} from './server';

vi.mock('next/headers', () => ({
  headers: vi.fn(
    async () =>
      new Headers([['x-ecopark-pathname', '/doanh-nghiep/bao-cao/lich-su']]),
  ),
}));

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

const userSchema = z.object({ id: z.number(), email: z.email() });
const usersListSchema = z.object({
  items: z.array(userSchema),
  total: z.number(),
});

describe('serverFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it('forwards a safe request ID to the API', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ data: { id: 1, email: 'admin@ecopark.local' } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('API_INTERNAL_URL', 'http://localhost:3000/api');

    await serverFetch('/auth/me', { schema: userSchema });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/api/auth/me',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-request-id': expect.stringMatching(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
          ),
        }),
      }),
    );
  });

  it('throws ApiError for an error envelope', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: 'NOT_FOUND', message: 'Not found' },
          }),
          { status: 404 },
        ),
      ),
    );

    await expect(
      serverFetch('/profile', { schema: userSchema }),
    ).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });

  it('throws ApiError when the response shape is invalid', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ data: { id: 'wrong' } }), {
          status: 200,
        }),
      ),
    );

    await expect(
      serverFetch('/profile', { schema: userSchema }),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it('maps an upstream network failure to NETWORK_ERROR', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    vi.stubEnv('API_INTERNAL_URL', 'http://localhost:3000/api');

    await expect(
      serverFetch('/profile', { schema: userSchema }),
    ).rejects.toMatchObject({ status: 503, code: 'NETWORK_ERROR' });
  });

  it('maps an upstream abort to TIMEOUT', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new DOMException('timed out', 'AbortError'));
            });
          }),
      ),
    );
    vi.stubEnv('API_INTERNAL_URL', 'http://localhost:3000/api');

    await expect(
      serverFetch('/profile', { schema: userSchema, timeoutMs: 1 }),
    ).rejects.toMatchObject({ status: 504, code: 'TIMEOUT' });
  });

  it('uses the default timeout when timeoutMs is omitted', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new DOMException('timed out', 'AbortError'));
            });
          }),
      ),
    );
    vi.stubEnv('API_INTERNAL_URL', 'http://localhost:3000/api');

    const result = expect(
      serverFetch('/profile', { schema: userSchema }),
    ).rejects.toMatchObject({
      status: 504,
      code: 'TIMEOUT',
      details: { timeoutMs: 10_000 },
    });
    await vi.advanceTimersByTimeAsync(10_000);
    await result;
    vi.useRealTimers();
  });

  it('unwraps paginated envelope data and validates pagination meta', async () => {
    const pagination = {
      type: 'offset',
      page: 2,
      limit: 10,
      total: 50,
      totalPages: 5,
    };
    const mockEnvelope = {
      data: {
        items: [{ id: 1, email: 'user1@ecopark.local' }],
        total: 50,
      },
      meta: { pagination },
    };

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(mockEnvelope), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
    vi.stubEnv('API_INTERNAL_URL', 'http://localhost:3000/api');

    const result = await serverFetchPaginated('/users?page=2&limit=10', {
      schema: usersListSchema,
    });

    expect(result.data).toEqual(mockEnvelope.data);
    expect(result.pagination).toEqual(pagination);
  });

  it('throws ApiError when serverFetchPaginated receives invalid or missing pagination meta', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: { items: [], total: 0 },
            // missing meta.pagination
          }),
          { status: 200 },
        ),
      ),
    );
    vi.stubEnv('API_INTERNAL_URL', 'http://localhost:3000/api');

    await expect(
      serverFetchPaginated('/users', { schema: usersListSchema }),
    ).rejects.toMatchObject({
      status: 502,
      code: 'INVALID_RESPONSE',
    });
  });

  it('redirects through auth refresh when a paginated page receives 401', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: 'UNAUTHORIZED', message: 'Unauthorized' },
          }),
          { status: 401 },
        ),
      ),
    );
    vi.stubEnv('API_INTERNAL_URL', 'http://localhost:3000/api');

    await expect(
      serverFetchPaginatedForPage('/reports/history', {
        schema: usersListSchema,
      }),
    ).rejects.toThrow(
      'REDIRECT:/api/auth/refresh?next=%2Fdoanh-nghiep%2Fbao-cao%2Flich-su',
    );
  });
});

describe('serverFetchWithStatus', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('returns validated data together with the upstream status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ data: { id: 1, email: 'a@b.co' } }), {
          status: 201,
        }),
      ),
    );
    vi.stubEnv('API_INTERNAL_URL', 'http://localhost:3000/api');

    await expect(
      serverFetchWithStatus('/x', { method: 'POST', schema: userSchema }),
    ).resolves.toEqual({ data: { id: 1, email: 'a@b.co' }, status: 201 });
  });
});
