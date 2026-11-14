import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';

import { PATCH } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
}));

const authenticatedFetchMock = vi.mocked(authenticatedFetch);

describe('PATCH /api/users/[id]/enable', () => {
  beforeEach(() => vi.clearAllMocks());

  it('forwards enablement to BE', async () => {
    authenticatedFetchMock.mockResolvedValue({ id: 7, status: 'active' });

    const response = await PATCH(
      new Request('http://localhost:3001/api/users/7/enable', {
        method: 'PATCH',
      }),
      {
        params: Promise.resolve({ id: '7' }),
      },
    );

    expect(response.status).toBe(200);
    expect(authenticatedFetchMock).toHaveBeenCalledWith('/users/7/enable', {
      method: 'PATCH',
      schema: expect.anything(),
    });
  });
});
