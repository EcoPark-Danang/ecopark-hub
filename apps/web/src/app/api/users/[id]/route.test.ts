import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';

import { PATCH } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
}));

const authenticatedFetchMock = vi.mocked(authenticatedFetch);

describe('PATCH /api/users/[id]', () => {
  beforeEach(() => vi.clearAllMocks());

  it('validates the body before forwarding', async () => {
    const response = await PATCH(
      new Request('http://localhost:3001/api/users/7', {
        method: 'PATCH',
        body: JSON.stringify({ email: 'changed@example.com' }),
      }),
      { params: Promise.resolve({ id: '7' }) },
    );

    expect(response.status).toBe(400);
    expect(authenticatedFetchMock).not.toHaveBeenCalled();
  });

  it('forwards a valid update to BE without a web role check', async () => {
    authenticatedFetchMock.mockResolvedValue({ id: 7, fullName: 'Tên mới' });

    const response = await PATCH(
      new Request('http://localhost:3001/api/users/7', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: 'Tên mới',
          phone: null,
          role: 'viewer',
        }),
      }),
      { params: Promise.resolve({ id: '7' }) },
    );

    expect(response.status).toBe(200);
    expect(authenticatedFetchMock).toHaveBeenCalledWith('/users/7', {
      method: 'PATCH',
      body: { fullName: 'Tên mới', phone: null, role: 'viewer' },
      schema: expect.anything(),
    });
  });
});
