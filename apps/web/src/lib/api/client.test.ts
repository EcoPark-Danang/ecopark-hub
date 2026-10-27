import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { apiFetch } from './client';

const schema = z.object({ user: z.object({ id: z.number() }) });

describe('apiFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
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

    await expect(apiFetch('/api/auth/me', {}, schema)).resolves.toEqual({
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

  it('does not try to refresh a failed login', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' },
        }),
        { status: 401 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      apiFetch('/api/auth/login', { method: 'POST', body: {} }, schema),
    ).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
