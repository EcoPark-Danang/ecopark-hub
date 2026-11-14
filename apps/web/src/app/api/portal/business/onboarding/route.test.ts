import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';

import { PUT } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
}));

const authenticatedFetchMock = vi.mocked(authenticatedFetch);
const body = {
  name: 'Công ty Example',
  email: 'contact@example.com',
  phone: '0900000000',
  address: 'Đà Nẵng',
  operatingStatus: 'active',
  isFdi: false,
  reportCycleTypeId: 1,
};

describe('PUT /api/portal/business/onboarding', () => {
  beforeEach(() => vi.clearAllMocks());

  it('forwards validated editable fields to BE', async () => {
    authenticatedFetchMock.mockResolvedValue({ ...body, id: 8 });

    const response = await PUT(
      new Request('http://localhost:3001/api/portal/business/onboarding', {
        method: 'PUT',
        body: JSON.stringify(body),
      }),
    );

    expect(response.status).toBe(200);
    expect(authenticatedFetchMock).toHaveBeenCalledWith(
      '/portal/business/onboarding',
      {
        method: 'PUT',
        body,
        schema: expect.anything(),
      },
    );
  });

  it('rejects immutable fields before forwarding', async () => {
    const response = await PUT(
      new Request('http://localhost:3001/api/portal/business/onboarding', {
        method: 'PUT',
        body: JSON.stringify({ ...body, taxCode: '0409999999' }),
      }),
    );

    expect(response.status).toBe(400);
    expect(authenticatedFetchMock).not.toHaveBeenCalled();
  });
});
