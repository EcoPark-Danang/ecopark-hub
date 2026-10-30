import { beforeEach, describe, expect, it, vi } from 'vitest';

import { serverFetchPaginated } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import type * as SessionModule from '@/lib/auth/session';
import type { SessionUser } from '@/types/session';

import { GET } from './route';

vi.mock('@/lib/auth/session', async (importOriginal) => {
  const actual = await importOriginal<typeof SessionModule>();
  return { ...actual, getSession: vi.fn() };
});
vi.mock('@/lib/api/server', () => ({
  serverFetch: vi.fn(),
  serverFetchPaginated: vi.fn(),
}));

const getSessionMock = vi.mocked(getSession);
const serverFetchPaginatedMock = vi.mocked(serverFetchPaginated);

const admin: SessionUser = {
  id: 1,
  email: 'admin@ecopark.local',
  fullName: 'Quản trị viên',
  role: 'admin',
  status: 'active',
  businessId: null,
  zoneIds: [],
  onboardingRequired: false,
};

function request(): Request {
  return new Request('http://localhost:3001/api/users?page=1&limit=20');
}

describe('GET /api/users', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 for an expired session so the client can refresh', async () => {
    getSessionMock.mockResolvedValue({ status: 'expired' });

    const response = await GET(request());

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'UNAUTHORIZED' },
    });
    expect(serverFetchPaginatedMock).not.toHaveBeenCalled();
  });

  it('returns 403 when an authenticated user is not an admin', async () => {
    getSessionMock.mockResolvedValue({
      status: 'authenticated',
      user: { ...admin, role: 'officer' },
      accessToken: 'access-token',
    });

    const response = await GET(request());

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'FORBIDDEN' },
    });
    expect(serverFetchPaginatedMock).not.toHaveBeenCalled();
  });

  it('returns the paginated users for an admin', async () => {
    getSessionMock.mockResolvedValue({
      status: 'authenticated',
      user: admin,
      accessToken: 'access-token',
    });
    serverFetchPaginatedMock.mockResolvedValue({
      data: {
        items: [],
        total: 0,
        stats: { total: 0, invited: 0, active: 0, disabled: 0 },
      },
      pagination: {
        type: 'offset',
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      },
      meta: {},
    });

    const response = await GET(request());

    expect(response.status).toBe(200);
    expect(serverFetchPaginatedMock).toHaveBeenCalledWith(
      '/users?page=1&limit=20',
      {
        token: 'access-token',
        schema: expect.anything(),
      },
    );
  });
});
