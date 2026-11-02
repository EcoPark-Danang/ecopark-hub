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

describe('PATCH /api/users/[id]/enable', () => {
  beforeEach(() => vi.clearAllMocks());

  it('rejects a non-admin session', async () => {
    getSessionMock.mockResolvedValue({
      status: 'authenticated',
      user: { ...admin, role: 'officer' },
      accessToken: 'access-token',
    });

    const response = await PATCH(
      new Request('http://localhost:3001/api/users/7/enable', {
        method: 'PATCH',
      }),
      { params: Promise.resolve({ id: '7' }) },
    );

    expect(response.status).toBe(403);
    expect(serverFetchMock).not.toHaveBeenCalled();
  });

  it('forwards enablement for an admin', async () => {
    getSessionMock.mockResolvedValue({
      status: 'authenticated',
      user: admin,
      accessToken: 'access-token',
    });
    serverFetchMock.mockResolvedValue({
      id: 7,
      email: 'officer@example.com',
      fullName: 'Nguyễn Văn An',
      role: 'officer',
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
      new Request('http://localhost:3001/api/users/7/enable', {
        method: 'PATCH',
      }),
      { params: Promise.resolve({ id: '7' }) },
    );

    expect(response.status).toBe(200);
    expect(serverFetchMock).toHaveBeenCalledWith('/users/7/enable', {
      method: 'PATCH',
      token: 'access-token',
      schema: expect.anything(),
    });
  });
});
