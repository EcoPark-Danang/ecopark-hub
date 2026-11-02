import { beforeEach, describe, expect, it, vi } from 'vitest';

import { serverFetch } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import type * as SessionModule from '@/lib/auth/session';
import type { SessionUser } from '@/types/session';

import { PATCH } from './route';

vi.mock('@/lib/auth/session', async (importOriginal) => {
  const actual = await importOriginal<typeof SessionModule>();
  return { ...actual, getSession: vi.fn() };
});
vi.mock('@/lib/api/server', () => ({ serverFetch: vi.fn() }));

const getSessionMock = vi.mocked(getSession);
const serverFetchMock = vi.mocked(serverFetch);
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

describe('PATCH /api/users/[id]', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 403 for a non-admin session', async () => {
    getSessionMock.mockResolvedValue({
      status: 'authenticated',
      user: { ...admin, role: 'officer' },
      accessToken: 'access-token',
    });

    const response = await PATCH(
      new Request('http://localhost:3001/api/users/7', {
        method: 'PATCH',
        body: JSON.stringify({ fullName: 'Tên mới', phone: null }),
      }),
      { params: Promise.resolve({ id: '7' }) },
    );

    expect(response.status).toBe(403);
    expect(serverFetchMock).not.toHaveBeenCalled();
  });

  it('validates and forwards an admin update to the API', async () => {
    getSessionMock.mockResolvedValue({
      status: 'authenticated',
      user: admin,
      accessToken: 'access-token',
    });
    serverFetchMock.mockResolvedValue({
      id: 7,
      email: 'officer@example.com',
      fullName: 'Tên mới',
      role: 'viewer',
      status: 'active',
      phone: null,
      zoneIds: [],
      invitedAt: null,
      onboardedAt: null,
      lastLoginAt: null,
      invitationExpired: false,
      createdAt: '2026-01-01T00:00:00.000Z',
    });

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
    expect(serverFetchMock).toHaveBeenCalledWith('/users/7', {
      method: 'PATCH',
      body: { fullName: 'Tên mới', phone: null, role: 'viewer' },
      token: 'access-token',
      schema: expect.anything(),
    });
  });

  it('rejects email changes before calling the API', async () => {
    getSessionMock.mockResolvedValue({
      status: 'authenticated',
      user: admin,
      accessToken: 'access-token',
    });

    const response = await PATCH(
      new Request('http://localhost:3001/api/users/7', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: 'Tên mới',
          phone: null,
          email: 'changed@example.com',
        }),
      }),
      { params: Promise.resolve({ id: '7' }) },
    );

    expect(response.status).toBe(400);
    expect(serverFetchMock).not.toHaveBeenCalled();
  });
});
