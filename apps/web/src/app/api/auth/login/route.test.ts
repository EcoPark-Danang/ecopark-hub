import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loginWithCredentials } from '@/features/auth/server';

import { POST } from './route';

vi.mock('@/features/auth/server', () => ({
  loginWithCredentials: vi.fn(),
}));

const loginMock = vi.mocked(loginWithCredentials);

describe('POST /api/auth/login', () => {
  beforeEach(() => {
    loginMock.mockReset();
  });

  it('returns safe user data', async () => {
    loginMock.mockResolvedValue({
      user: {
        id: 1,
        email: 'admin@ecopark.local',
        fullName: 'Quản trị viên',
        role: 'admin',
        status: 'active',
        businessId: null,
        zoneIds: [],
        onboardingRequired: false,
      },
    });

    const response = await POST(
      new Request('http://localhost:3001/api/auth/login', {
        method: 'POST',
        headers: { Origin: 'http://localhost:3001' },
        body: JSON.stringify({
          type: 'staff',
          email: 'admin@ecopark.local',
          password: 'Admin@12345',
        }),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      data: {
        user: {
          id: 1,
          email: 'admin@ecopark.local',
          fullName: 'Quản trị viên',
          role: 'admin',
          status: 'active',
          businessId: null,
          zoneIds: [],
          onboardingRequired: false,
        },
      },
    });
  });

  it('returns a validation envelope for a bad body', async () => {
    const response = await POST(
      new Request('http://localhost:3001/api/auth/login', {
        method: 'POST',
        headers: { Origin: 'http://localhost:3001' },
        body: JSON.stringify({ type: 'staff', email: 'bad' }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(loginMock).not.toHaveBeenCalled();
  });
});
