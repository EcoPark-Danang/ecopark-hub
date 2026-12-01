import { describe, expect, it, vi } from 'vitest';

import { serverFetchForPage } from '@/lib/api/server';

import { getBusinessDetail } from './business-detail.server';

vi.mock('@/lib/api/server', () => ({
  serverFetchForPage: vi.fn(),
}));

describe('business detail server API', () => {
  it('loads business detail by the report business id with the access token', async () => {
    const detail = {
      id: 1,
      name: 'Công ty TNHH Minh Phát',
      taxCode: '0401234567',
      email: null,
      phone: null,
      address: 'Đường số 3, KCN Hòa Khánh',
      zone: { id: 1, name: 'Khu công nghiệp Hòa Khánh' },
      operatingStatus: 'active' as const,
      isFdi: false,
      reportCycleTypeId: null,
      reportCycleLockedYear: null,
    };
    vi.mocked(serverFetchForPage).mockResolvedValueOnce(detail);

    await expect(getBusinessDetail('access-token', 1)).resolves.toEqual(detail);
    expect(serverFetchForPage).toHaveBeenCalledWith(
      '/businesses/1',
      expect.objectContaining({ method: 'GET', token: 'access-token' }),
    );
  });
});
