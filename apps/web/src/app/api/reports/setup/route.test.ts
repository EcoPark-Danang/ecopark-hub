import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';

import { GET } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
}));

const authenticatedFetchMock = vi.mocked(authenticatedFetch);

describe('GET /api/reports/setup', () => {
  beforeEach(() => vi.clearAllMocks());

  it('forwards the selected business to BE', async () => {
    authenticatedFetchMock.mockResolvedValue({ businesses: [], periods: [] });

    const response = await GET(
      new Request('http://localhost:3001/api/reports/setup?businessId=7'),
    );

    expect(response.status).toBe(200);
    expect(authenticatedFetchMock).toHaveBeenCalledWith(
      '/reports/setup?businessId=7',
      { method: 'GET', schema: expect.anything() },
    );
  });

  it('omits the business when none is selected', async () => {
    authenticatedFetchMock.mockResolvedValue({ businesses: [], periods: [] });

    await GET(new Request('http://localhost:3001/api/reports/setup'));

    expect(authenticatedFetchMock).toHaveBeenCalledWith('/reports/setup', {
      method: 'GET',
      schema: expect.anything(),
    });
  });

  it('rejects an invalid business id before forwarding', async () => {
    const response = await GET(
      new Request('http://localhost:3001/api/reports/setup?businessId=abc'),
    );

    expect(response.status).toBe(400);
    expect(authenticatedFetchMock).not.toHaveBeenCalled();
  });
});
