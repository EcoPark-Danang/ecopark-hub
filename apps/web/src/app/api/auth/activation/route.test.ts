import { beforeEach, describe, expect, it, vi } from 'vitest';

import { activateAccount } from '@/features/auth/server';

import { POST } from './route';

vi.mock('@/features/auth/server', () => ({
  activateAccount: vi.fn(),
}));

const activateMock = vi.mocked(activateAccount);

describe('POST /api/auth/activation', () => {
  beforeEach(() => {
    activateMock.mockReset();
  });

  it('accepts the activation API payload without the form confirmation field', async () => {
    activateMock.mockResolvedValue({
      user: {
        id: 1,
        email: 'user@example.com',
        fullName: 'Nguyễn Văn A',
        role: 'business',
        status: 'active',
        businessId: 7,
        zoneIds: [],
        onboardingRequired: true,
      },
    });

    const response = await POST(
      new Request('http://localhost:3001/api/auth/activation', {
        method: 'POST',
        headers: { Origin: 'http://localhost:3001' },
        body: JSON.stringify({
          token: 'a'.repeat(43),
          password: '12345678',
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(activateMock).toHaveBeenCalledWith('a'.repeat(43), '12345678');
  });

  it('still rejects an invalid activation payload', async () => {
    const response = await POST(
      new Request('http://localhost:3001/api/auth/activation', {
        method: 'POST',
        headers: { Origin: 'http://localhost:3001' },
        body: JSON.stringify({ token: 'short', password: '12345678' }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(activateMock).not.toHaveBeenCalled();
  });
});
