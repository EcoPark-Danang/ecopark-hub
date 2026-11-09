import { afterEach, describe, expect, it, vi } from 'vitest';

import { deleteBusiness, updateBusiness } from './businesses.api';

describe('businesses API client', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends an update payload and parses the business response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            id: 7,
            name: 'Tên mới',
            taxCode: '0401234567',
            email: 'new@example.com',
            phone: '0900000000',
            address: 'Đà Nẵng',
            zoneId: 1,
            operatingStatus: 'active',
            isFdi: false,
            createdAt: '2026-11-09T00:00:00.000Z',
          },
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(updateBusiness(7, { name: 'Tên mới' })).resolves.toMatchObject(
      { id: 7, name: 'Tên mới' },
    );

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/businesses/7',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ name: 'Tên mới' }),
      }),
    );
  });

  it('sends a delete request and parses the soft-delete result', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: { id: 7, deletedAt: '2026-11-09T00:00:00.000Z' },
          }),
          { status: 200 },
        ),
      ),
    );

    await expect(deleteBusiness(7)).resolves.toEqual({
      id: 7,
      deletedAt: '2026-11-09T00:00:00.000Z',
    });
  });
});
