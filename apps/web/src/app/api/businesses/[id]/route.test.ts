import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { ApiError } from '@/lib/api/errors';

import { DELETE, PATCH } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
}));

const authenticatedFetchMock = vi.mocked(authenticatedFetch);

function routeRequest(body?: unknown): Request {
  return new Request('http://localhost:3001/api/businesses/7', {
    method: 'PATCH',
    body: JSON.stringify(body ?? { name: 'Tên mới' }),
  });
}

describe('business mutation BFF route', () => {
  beforeEach(() => vi.clearAllMocks());

  it('preserves a BE forbidden response', async () => {
    authenticatedFetchMock.mockRejectedValue(
      new ApiError({ status: 403, code: 'FORBIDDEN', message: 'Forbidden' }),
    );

    const response = await PATCH(routeRequest(), {
      params: Promise.resolve({ id: '7' }),
    });

    expect(response.status).toBe(403);
  });

  it('rejects an invalid business ID before forwarding', async () => {
    const response = await DELETE(
      new Request('http://localhost:3001/api/businesses/nope', {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ id: 'nope' }) },
    );

    expect(response.status).toBe(400);
    expect(authenticatedFetchMock).not.toHaveBeenCalled();
  });

  it('forwards a valid update without doing a web role check', async () => {
    authenticatedFetchMock.mockResolvedValue({ id: 7, name: 'Tên mới' });

    const response = await PATCH(routeRequest(), {
      params: Promise.resolve({ id: '7' }),
    });

    expect(response.status).toBe(200);
    expect(authenticatedFetchMock).toHaveBeenCalledWith('/businesses/7', {
      method: 'PATCH',
      body: { name: 'Tên mới' },
      schema: expect.anything(),
    });
  });

  it('forwards delete and preserves its response', async () => {
    authenticatedFetchMock.mockResolvedValue({
      id: 7,
      deletedAt: '2026-11-09T00:00:00.000Z',
    });

    const response = await DELETE(
      new Request('http://localhost:3001/api/businesses/7', {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ id: '7' }) },
    );

    expect(response.status).toBe(200);
    expect(authenticatedFetchMock).toHaveBeenCalledWith('/businesses/7', {
      method: 'DELETE',
      schema: expect.anything(),
    });
  });
});
