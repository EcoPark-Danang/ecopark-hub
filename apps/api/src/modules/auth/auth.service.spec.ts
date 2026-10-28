import { describe, expect, it, vi } from 'vitest';

import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  it('logs in a business user by tax code and creates a refresh session', async () => {
    const prisma = {
      user: {
        findFirst: vi.fn().mockResolvedValue({
          id: 7,
          email: 'contact@example.com',
          passwordHash: 'stored-hash',
          fullName: 'Example Company',
          role: 'business',
          status: 'active',
          businessId: 12,
          onboardedAt: null,
          failedLoginCount: 0,
          lockedUntil: null,
          lastLoginAt: null,
          deletedAt: null,
          business: { taxCode: '0401234567', zoneId: 3 },
          officerAssignments: [],
        }),
        update: vi.fn().mockResolvedValue(undefined),
      },
      authSession: {
        create: vi.fn().mockResolvedValue({ id: 1 }),
      },
    };
    const passwords = { verify: vi.fn().mockResolvedValue(true) };
    const jwt = { signAsync: vi.fn().mockResolvedValue('access-token') };
    const config = {
      getOrThrow: vi.fn().mockReturnValue('3600'),
    };
    const service = new AuthService(
      prisma as never,
      passwords as never,
      jwt as never,
      config as never,
      { preview: vi.fn(), consume: vi.fn() } as never,
      { send: vi.fn() } as never,
    );

    const result = await service.login({
      type: 'business',
      taxCode: '0401234567',
      password: 'Strong-password-123!',
    });

    expect(result.user).toMatchObject({
      id: 7,
      role: 'business',
      businessId: 12,
      zoneIds: [3],
      onboardingRequired: true,
    });
    expect(result.accessToken).toBe('access-token');
    expect(prisma.authSession.create).toHaveBeenCalledOnce();
  });

  it('uses the same invalid-credentials error for an unknown account', async () => {
    const prisma = {
      user: { findFirst: vi.fn().mockResolvedValue(null) },
    };
    const service = new AuthService(
      prisma as never,
      { verify: vi.fn() } as never,
      { signAsync: vi.fn() } as never,
      { getOrThrow: vi.fn() } as never,
      { preview: vi.fn(), consume: vi.fn() } as never,
      { send: vi.fn() } as never,
    );

    await expect(
      service.login({
        type: 'staff',
        email: 'unknown@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS', status: 401 });
  });

  it('sends a password reset link without exposing the token in the response', async () => {
    const prisma = {
      user: {
        findFirst: vi.fn().mockResolvedValue({
          id: 9,
          email: 'officer@ecopark.local',
          role: 'officer',
          status: 'active',
        }),
      },
    };
    const accountTokens = {
      issuePasswordResetToken: vi.fn().mockResolvedValue('reset-token'),
    };
    const mailer = { send: vi.fn().mockResolvedValue(undefined) };
    const config = {
      get: vi.fn().mockReturnValue('http://localhost:3001'),
    };
    const service = new AuthService(
      prisma as never,
      {} as never,
      {} as never,
      config as never,
      accountTokens as never,
      mailer as never,
    );

    await service.requestPasswordReset({
      type: 'staff',
      email: 'officer@ecopark.local',
    });

    expect(mailer.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'officer@ecopark.local',
        text: expect.stringContaining(
          'http://localhost:3001/dat-lai-mat-khau?token=reset-token',
        ),
      }),
    );
  });
});
