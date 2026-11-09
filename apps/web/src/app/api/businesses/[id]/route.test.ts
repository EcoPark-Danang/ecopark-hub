import { beforeEach, describe, expect, it, vi } from 'vitest';

import { serverFetch } from '@/lib/api/server';
import { getSession } from '@/lib/auth/session';
import type * as SessionModule from '@/lib/auth/session';
import type { SessionUser } from '@/types/session';

import { DELETE, PATCH } from './route';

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

describe('business mutation BFF route', () => {
  beforeEach(() => vi.clearAllMocks());

  it('rejects a viewer update without calling the API', async () => {
    getSessionMock.mockResolvedValue({
      status: 'authenticated',
      user: { ...admin, role: 'viewer' },
      accessToken: 'access-token',
    });

    const response = await PATCH(
      new Request('http://localhost:3001/api/businesses/7', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Tên mới' }),
      }),
      { params: Promise.resolve({ id: '7' }) },
    );

    expect(response.status).toBe(403);
    expect(serverFetchMock).not.toHaveBeenCalled();
  });

  it('returns unauthorized for an anonymous update', async () => {
    getSessionMock.mockResolvedValue({ status: 'anonymous' });

    const response = await PATCH(
      new Request('http://localhost:3001/api/businesses/7', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Tên mới' }),
      }),
      { params: Promise.resolve({ id: '7' }) },
    );

    expect(response.status).toBe(401);
    expect(serverFetchMock).not.toHaveBeenCalled();
  });

  it('rejects an invalid business id before calling the API', async () => {
    getSessionMock.mockResolvedValue({
      status: 'authenticated',
      user: admin,
      accessToken: 'access-token',
    });

    const response = await DELETE(
      new Request('http://localhost:3001/api/businesses/nope', {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ id: 'nope' }) },
    );

    expect(response.status).toBe(400);
    expect(serverFetchMock).not.toHaveBeenCalled();
  });

  it('forwards a valid admin update with the session token', async () => {
    getSessionMock.mockResolvedValue({
      status: 'authenticated',
      user: admin,
      accessToken: 'access-token',
    });
    serverFetchMock.mockResolvedValue({
      id: 7,
      name: 'Tên mới',
      taxCode: '0401234567',
      email: 'new@example.com',
      phone: '0900000000',
      address: 'Đà Nẵng',
      zoneId: 1,
      zoneName: 'KCN Hòa Khánh',
      operatingStatus: 'active',
      isFdi: false,
      invitationStatus: 'uninvited',
      createdAt: '2026-01-01T00:00:00.000Z',
    });

    const response = await PATCH(
      new Request('http://localhost:3001/api/businesses/7', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Tên mới' }),
      }),
      { params: Promise.resolve({ id: '7' }) },
    );

    expect(response.status).toBe(200);
    expect(serverFetchMock).toHaveBeenCalledWith('/businesses/7', {
      method: 'PATCH',
      body: { name: 'Tên mới' },
      token: 'access-token',
      schema: expect.anything(),
    });
  });

  it('rejects malformed update input before calling the API', async () => {
    getSessionMock.mockResolvedValue({
      status: 'authenticated',
      user: admin,
      accessToken: 'access-token',
    });

    const response = await PATCH(
      new Request('http://localhost:3001/api/businesses/7', {
        method: 'PATCH',
        body: JSON.stringify({ taxCode: '0409999999' }),
      }),
      { params: Promise.resolve({ id: '7' }) },
    );

    expect(response.status).toBe(400);
    expect(serverFetchMock).not.toHaveBeenCalled();
  });

  it('forwards an admin delete and parses the deletion result', async () => {
    getSessionMock.mockResolvedValue({
      status: 'authenticated',
      user: admin,
      accessToken: 'access-token',
    });
    serverFetchMock.mockResolvedValue({
      id: 7,
      deletedAt: '2026-11-09T00:00:00.000Z',
    });

    const response = await DELETE(
      new Request('http://localhost:3001/api/businesses/7', {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ id: '7' }) },
    );

    expect(response.status).toBe(200);
    expect(serverFetchMock).toHaveBeenCalledWith('/businesses/7', {
      method: 'DELETE',
      token: 'access-token',
      schema: expect.anything(),
    });
  });
});
