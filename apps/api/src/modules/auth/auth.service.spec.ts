import { describe, expect, it, vi } from 'vitest';

import { AuthMapper } from './auth.mapper.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  it('logs in a business user by tax code and creates a refresh session', async () => {
    const repository = {
      findLoginUser: vi.fn().mockResolvedValue({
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
      updateLoginSuccess: vi.fn().mockResolvedValue(undefined),
      createSession: vi.fn().mockResolvedValue({ id: 1 }),
    };
    const passwords = { verify: vi.fn().mockResolvedValue(true) };
    const jwt = { signAsync: vi.fn().mockResolvedValue('access-token') };
    const config = {
      getOrThrow: vi.fn().mockReturnValue('3600'),
    };
    const service = new AuthService(
      repository as never,
      passwords as never,
      jwt as never,
      config as never,
      { preview: vi.fn(), consume: vi.fn() } as never,
      { send: vi.fn() } as never,
      {} as never,
      new AuthMapper(),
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
    expect(repository.createSession).toHaveBeenCalledOnce();
  });

  it('uses the same invalid-credentials error for an unknown account', async () => {
    const repository = { findLoginUser: vi.fn().mockResolvedValue(null) };
    const service = new AuthService(
      repository as never,
      { verify: vi.fn() } as never,
      { signAsync: vi.fn() } as never,
      { getOrThrow: vi.fn() } as never,
      { preview: vi.fn(), consume: vi.fn() } as never,
      { send: vi.fn() } as never,
      {} as never,
      new AuthMapper(),
    );

    await expect(
      service.login({
        type: 'staff',
        email: 'unknown@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS', status: 401 });
  });

  it('previews a business activation with the recipient business metadata', async () => {
    const repository = {
      findActivationUser: vi.fn().mockResolvedValue({
        email: 'contact@greentech-danang.vn',
        fullName: 'Nguyễn Văn A',
        role: 'business',
        status: 'invited',
        business: {
          name: 'Công ty Cổ phần Cơ khí & Công nghệ Xanh Đà Nẵng',
          taxCode: '0401892543',
        },
      }),
    };
    const accountTokens = {
      preview: vi.fn().mockResolvedValue({ valid: true, userId: 7 }),
    };
    const service = new AuthService(
      repository as never,
      {} as never,
      {} as never,
      {} as never,
      accountTokens as never,
      {} as never,
      {} as never,
      new AuthMapper(),
    );

    await expect(
      service.previewActivation('activation-token'),
    ).resolves.toEqual({
      status: 'valid',
      accountType: 'business',
      maskedEmail: 'c***@greentech-danang.vn',
      recipient: {
        kind: 'business',
        name: 'Công ty Cổ phần Cơ khí & Công nghệ Xanh Đà Nẵng',
        taxCode: '0401892543',
      },
    });
  });

  it('previews a staff activation with the staff name and no tax code', async () => {
    const repository = {
      findActivationUser: vi.fn().mockResolvedValue({
        email: 'officer@danang.gov.vn',
        fullName: 'Nguyễn Văn A',
        role: 'officer',
        status: 'invited',
        business: null,
      }),
    };
    const accountTokens = {
      preview: vi.fn().mockResolvedValue({ valid: true, userId: 8 }),
    };
    const service = new AuthService(
      repository as never,
      {} as never,
      {} as never,
      {} as never,
      accountTokens as never,
      {} as never,
      {} as never,
      new AuthMapper(),
    );

    await expect(
      service.previewActivation('activation-token'),
    ).resolves.toEqual({
      status: 'valid',
      accountType: 'staff',
      maskedEmail: 'o***@danang.gov.vn',
      recipient: { kind: 'staff', name: 'Nguyễn Văn A' },
    });
  });

  it('rejects a business activation when its business relation is missing', async () => {
    const repository = {
      findActivationUser: vi.fn().mockResolvedValue({
        email: 'contact@example.com',
        fullName: 'Example Company',
        role: 'business',
        status: 'invited',
        business: null,
      }),
    };
    const service = new AuthService(
      repository as never,
      {} as never,
      {} as never,
      {} as never,
      {
        preview: vi.fn().mockResolvedValue({ valid: true, userId: 9 }),
      } as never,
      {} as never,
      {} as never,
      new AuthMapper(),
    );

    await expect(
      service.previewActivation('activation-token'),
    ).resolves.toEqual({ status: 'invalid' });
  });

  it('rejects a business activation when required business metadata is invalid', async () => {
    const repository = {
      findActivationUser: vi.fn().mockResolvedValue({
        email: 'contact@example.com',
        fullName: 'Example Company',
        role: 'business',
        status: 'invited',
        business: { name: '  ', taxCode: 'not-a-tax-code' },
      }),
    };
    const service = new AuthService(
      repository as never,
      {} as never,
      {} as never,
      {} as never,
      {
        preview: vi.fn().mockResolvedValue({ valid: true, userId: 10 }),
      } as never,
      {} as never,
      {} as never,
      new AuthMapper(),
    );

    await expect(
      service.previewActivation('activation-token'),
    ).resolves.toEqual({ status: 'invalid' });
  });

  it('does not look up a user when the activation token is invalid', async () => {
    const repository = { findActivationUser: vi.fn() };
    const service = new AuthService(
      repository as never,
      {} as never,
      {} as never,
      {} as never,
      { preview: vi.fn().mockResolvedValue({ valid: false }) } as never,
      {} as never,
      {} as never,
      new AuthMapper(),
    );

    await expect(
      service.previewActivation('activation-token'),
    ).resolves.toEqual({ status: 'invalid' });
    expect(repository.findActivationUser).not.toHaveBeenCalled();
  });

  it('returns a structured lock response for a locked active account', async () => {
    const repository = {
      findLoginUser: vi.fn().mockResolvedValue({
        id: 7,
        email: 'contact@example.com',
        passwordHash: 'stored-hash',
        role: 'staff',
        status: 'active',
        failedLoginCount: 5,
        lockedUntil: new Date(Date.now() + 60_000),
      }),
    };
    const service = new AuthService(
      repository as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      new AuthMapper(),
    );

    await expect(
      service.login({
        type: 'staff',
        email: 'contact@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toMatchObject({
      code: 'ACCOUNT_LOCKED',
      status: 423,
      details: { retryAfterSeconds: expect.any(Number) },
    });
  });

  it('sends a password reset link without exposing the token in the response', async () => {
    const repository = {
      findLoginUser: vi.fn().mockResolvedValue({
        id: 9,
        email: 'officer@ecopark.local',
        role: 'officer',
        status: 'active',
      }),
    };
    const accountTokens = {
      issuePasswordResetToken: vi.fn().mockResolvedValue('reset-token'),
    };
    const mailer = { send: vi.fn().mockResolvedValue(undefined) };
    const config = {
      get: vi.fn().mockReturnValue('http://localhost:3001'),
    };
    const service = new AuthService(
      repository as never,
      {} as never,
      {} as never,
      config as never,
      accountTokens as never,
      mailer as never,
      {
        renderPasswordReset: vi.fn().mockReturnValue({
          html: '<p>Reset</p>',
          text: 'http://localhost:3001/dat-lai-mat-khau?token=reset-token',
        }),
      } as never,
      new AuthMapper(),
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

const officer = {
  id: 7,
  email: 'officer@ecopark.local',
  passwordHash: null,
  fullName: 'Cán bộ quản lý',
  role: 'officer',
  status: 'active',
  businessId: null,
  onboardedAt: null,
  failedLoginCount: 0,
  lockedUntil: null,
  business: null,
  officerAssignments: [],
};

function session(overrides: Record<string, unknown> = {}) {
  return {
    id: 10,
    userId: 7,
    refreshTokenHash: 'hash',
    expiresAt: new Date(Date.now() + 60_000),
    revokedAt: null,
    replacedById: null,
    user: officer,
    ...overrides,
  };
}

function createService(repository: Record<string, unknown>) {
  return new AuthService(
    repository as never,
    { verify: vi.fn() } as never,
    { signAsync: vi.fn().mockResolvedValue('access-token') } as never,
    { getOrThrow: vi.fn().mockReturnValue('3600') } as never,
    { preview: vi.fn(), consume: vi.fn() } as never,
    { send: vi.fn() } as never,
    {} as never,
    new AuthMapper(),
  );
}

describe('AuthService.refresh', () => {
  it('rotates the refresh token and links the replaced session', async () => {
    const repository = {
      findSession: vi.fn().mockResolvedValue(session()),
      rotateSession: vi.fn().mockResolvedValue({ id: 11 }),
      createSession: vi.fn(),
      revokeUserSessions: vi.fn(),
    };
    const service = createService(repository);

    const result = await service.refresh('refresh-token');

    expect(repository.rotateSession).toHaveBeenCalledWith(
      10,
      7,
      expect.any(String),
      expect.any(Date),
    );
    expect(repository.createSession).not.toHaveBeenCalled();
    expect(repository.revokeUserSessions).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      accessToken: 'access-token',
      refreshToken: expect.any(String),
    });
  });

  it('reuses the same replacement token when a rotated token is replayed within the grace window', async () => {
    const repository = {
      findSession: vi.fn().mockResolvedValue(
        session({
          revokedAt: new Date(Date.now() - 5_000),
          replacedById: 11,
          replacedBy: {
            id: 11,
            revokedAt: null,
            expiresAt: new Date(Date.now() + 60_000),
          },
        }),
      ),
      rotateSession: vi.fn(),
      createSession: vi.fn().mockResolvedValue({ id: 12 }),
      revokeUserSessions: vi.fn(),
    };
    const service = createService(repository);

    const firstResult = await service.refresh('refresh-token');
    const secondResult = await service.refresh('refresh-token');

    expect(repository.createSession).not.toHaveBeenCalled();
    expect(repository.revokeUserSessions).not.toHaveBeenCalled();
    expect(secondResult.refreshToken).toBe(firstResult.refreshToken);
    expect(secondResult.accessToken).toBe('access-token');
  });

  it('revokes all sessions when a rotated token is replayed after the grace window', async () => {
    const repository = {
      findSession: vi.fn().mockResolvedValue(
        session({
          revokedAt: new Date(Date.now() - 60_000),
          replacedById: 11,
        }),
      ),
      rotateSession: vi.fn(),
      createSession: vi.fn(),
      revokeUserSessions: vi.fn().mockResolvedValue(undefined),
    };
    const service = createService(repository);

    await expect(service.refresh('refresh-token')).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 401,
    });
    expect(repository.revokeUserSessions).toHaveBeenCalledWith(7);
  });

  it('revokes all sessions when a revoked token was not rotated', async () => {
    const repository = {
      findSession: vi
        .fn()
        .mockResolvedValue(
          session({ revokedAt: new Date(), replacedById: null }),
        ),
      rotateSession: vi.fn(),
      createSession: vi.fn(),
      revokeUserSessions: vi.fn().mockResolvedValue(undefined),
    };
    const service = createService(repository);

    await expect(service.refresh('refresh-token')).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 401,
    });
    expect(repository.revokeUserSessions).toHaveBeenCalledWith(7);
  });

  it('rejects a rotation race when the replacement session cannot be observed', async () => {
    const repository = {
      findSession: vi.fn().mockResolvedValue(session()),
      rotateSession: vi.fn().mockResolvedValue(null),
      createSession: vi.fn().mockResolvedValue({ id: 12 }),
      revokeUserSessions: vi.fn(),
    };
    const service = createService(repository);

    await expect(service.refresh('refresh-token')).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 401,
    });

    expect(repository.createSession).not.toHaveBeenCalled();
    expect(repository.revokeUserSessions).not.toHaveBeenCalled();
  });

  it('returns UNAUTHORIZED when a rotated session has no replacement', async () => {
    const repository = {
      findSession: vi
        .fn()
        .mockResolvedValue(
          session({ revokedAt: new Date(Date.now() - 5_000) }),
        ),
      rotateSession: vi.fn(),
      createSession: vi.fn(),
      revokeUserSessions: vi.fn().mockResolvedValue(undefined),
    };
    const service = createService(repository);

    await expect(service.refresh('refresh-token')).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 401,
    });
  });

  it('returns UNAUTHORIZED when a rotated replacement is expired', async () => {
    const repository = {
      findSession: vi.fn().mockResolvedValue(
        session({
          revokedAt: new Date(Date.now() - 5_000),
          replacedById: 11,
          replacedBy: {
            id: 11,
            revokedAt: null,
            expiresAt: new Date(Date.now() - 1_000),
          },
        }),
      ),
      rotateSession: vi.fn(),
      createSession: vi.fn(),
      revokeUserSessions: vi.fn().mockResolvedValue(undefined),
    };
    const service = createService(repository);

    await expect(service.refresh('refresh-token')).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 401,
    });
  });
});
