import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { apiFetch, apiFetchPaginated } from './client';

const schema = z.object({ user: z.object({ id: z.number() }) });
const paginatedListSchema = z.object({
  items: z.array(z.object({ id: z.number() })),
  total: z.number(),
});

describe('apiFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('unwraps the envelope data', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ data: { user: { id: 1 } } }), {
          status: 200,
        }),
      ),
    );

    await expect(apiFetch('/api/profile', {}, schema)).resolves.toEqual({
      user: { id: 1 },
    });
  });

  it('refreshes once after a 401 and retries the original request', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { user: { id: 2 } } }), {
          status: 200,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/api/profile', {}, schema)).resolves.toEqual({
      user: { id: 2 },
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/auth/refresh');
  });

  it('shares one refresh request across concurrent 401s', async () => {
    let releaseRefresh: () => void = () => undefined;
    const refreshGate = new Promise<void>((resolve) => {
      releaseRefresh = resolve;
    });
    let refreshed = false;
    let initialFailures = 0;
    let bothFailed: () => void = () => undefined;
    const failedTwice = new Promise<void>((resolve) => {
      bothFailed = resolve;
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === '/api/auth/refresh') {
        await refreshGate;
        refreshed = true;
        return new Response(null, { status: 200 });
      }

      if (!refreshed) {
        initialFailures += 1;
        if (initialFailures === 2) {
          bothFailed();
        }
        return new Response(null, { status: 401 });
      }

      return new Response(JSON.stringify({ data: { user: { id: 3 } } }), {
        status: 200,
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const first = apiFetch('/api/profile', {}, schema);
    const second = apiFetch('/api/profile', {}, schema);

    await failedTwice;
    releaseRefresh();

    await expect(Promise.all([first, second])).resolves.toEqual([
      { user: { id: 3 } },
      { user: { id: 3 } },
    ]);

    const refreshCalls = fetchMock.mock.calls.filter(
      ([input]) => String(input) === '/api/auth/refresh',
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it('does not try to refresh a failed login', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Email hoặc mật khẩu không đúng.',
          },
        }),
        { status: 401 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      apiFetch('/api/auth/login', { method: 'POST', body: {} }, schema),
    ).rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    '/api/auth/logout',
    '/api/auth/activation',
    '/api/auth/password-reset/request',
    '/api/auth/password-reset',
  ])('does not refresh a 401 from %s', async (path) => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Phiên đăng nhập đã hết hạn.',
          },
        }),
        { status: 401 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch(path, {}, schema)).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('surfaces a retryable refresh failure without converting it to logout', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'SERVICE_UNAVAILABLE',
              message: 'Không thể kết nối tới máy chủ.',
            },
          }),
          { status: 503 },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/api/profile', {}, schema)).rejects.toMatchObject({
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('maps an aborted request to TIMEOUT', async () => {
    const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      return new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('timed out', 'AbortError'));
        });
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      apiFetch('/api/profile', { timeoutMs: 1 }, schema),
    ).rejects.toMatchObject({ status: 504, code: 'TIMEOUT' });
  });

  it('uses the default timeout when timeoutMs is omitted', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      return new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('timed out', 'AbortError'));
        });
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = expect(
      apiFetch('/api/profile', {}, schema),
    ).rejects.toMatchObject({
      status: 504,
      code: 'TIMEOUT',
      details: { timeoutMs: 10_000 },
    });
    await vi.advanceTimersByTimeAsync(10_000);
    await result;

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/profile',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    vi.useRealTimers();
  });

  it('surfaces a refresh network failure without converting it to logout', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockRejectedValueOnce(new TypeError('network unavailable'));
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/api/profile', {}, schema)).rejects.toMatchObject({
      status: 503,
      code: 'NETWORK_ERROR',
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('unwraps paginated envelope data and validates offset pagination metadata', async () => {
    const pagination = {
      type: 'offset',
      page: 1,
      limit: 20,
      total: 100,
      totalPages: 5,
    };
    const mockResponse = {
      data: {
        items: [{ id: 1 }, { id: 2 }],
        total: 100,
      },
      meta: {
        pagination,
      },
    };

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    const result = await apiFetchPaginated(
      '/api/items?page=1&limit=20',
      {},
      paginatedListSchema,
    );

    expect(result.data).toEqual(mockResponse.data);
    expect(result.pagination).toEqual(pagination);
  });

  it('throws ApiError when pagination metadata is missing or invalid in paginated response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: { items: [], total: 0 },
            meta: {}, // missing pagination
          }),
          { status: 200 },
        ),
      ),
    );

    await expect(
      apiFetchPaginated('/api/items', {}, paginatedListSchema),
    ).rejects.toMatchObject({
      status: 502,
      code: 'INVALID_RESPONSE',
    });
  });
});
