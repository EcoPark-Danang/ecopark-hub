import { beforeEach, describe, expect, it, vi } from 'vitest';

import { serverFetch } from '@/lib/api/server';
import { readAccessToken } from '@/lib/auth/cookies';

import { PUT } from './route';

vi.mock('@/lib/api/server', () => ({ serverFetch: vi.fn() }));
vi.mock('@/lib/auth/cookies', () => ({ readAccessToken: vi.fn() }));

const serverFetchMock = vi.mocked(serverFetch);
const readAccessTokenMock = vi.mocked(readAccessToken);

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
  beforeEach(() => {
    serverFetchMock.mockReset();
    readAccessTokenMock.mockResolvedValue('access-token');
  });

  it('forwards validated editable fields with the access token', async () => {
    serverFetchMock.mockResolvedValue({ ...body, id: 8 });

    const response = await PUT(
      new Request('http://localhost:3001/api/portal/business/onboarding', {
        method: 'PUT',
        body: JSON.stringify(body),
      }),
    );

    expect(response.status).toBe(200);
    expect(serverFetchMock).toHaveBeenCalledWith(
      '/portal/business/onboarding',
      {
        method: 'PUT',
        body,
        token: 'access-token',
        schema: expect.anything(),
      },
    );
  });

  it('rejects immutable fields before calling the API', async () => {
    const response = await PUT(
      new Request('http://localhost:3001/api/portal/business/onboarding', {
        method: 'PUT',
        body: JSON.stringify({ ...body, taxCode: '0409999999' }),
      }),
    );

    expect(response.status).toBe(400);
    expect(serverFetchMock).not.toHaveBeenCalled();
  });
});
