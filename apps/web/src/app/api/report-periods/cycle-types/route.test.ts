import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';

import { GET } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
}));

const fetchMock = vi.mocked(authenticatedFetch);
const options = [
  { id: 1, code: 'monthly', name: 'Hàng tháng', monthCount: 1 },
  { id: 9, code: 'supplementary', name: 'Bổ sung', monthCount: null },
];

describe('report period cycle types BFF route', () => {
  beforeEach(() => vi.clearAllMocks());

  it('forwards the upstream list validated by the contract schema', async () => {
    fetchMock.mockResolvedValue(options);

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ data: options });
    expect(fetchMock).toHaveBeenCalledWith('/report-periods/cycle-types', {
      method: 'GET',
      schema: expect.anything(),
    });
  });

  it('maps upstream failures to an error response', async () => {
    fetchMock.mockRejectedValue(new Error('boom'));

    const response = await GET();

    expect(response.status).toBeGreaterThanOrEqual(500);
  });
});
