import { describe, expect, it, vi } from 'vitest';

import { ProfileMapper } from './profile.mapper.js';
import { ProfileService } from './profile.service.js';

const userRecord = {
  id: 7,
  email: 'business@example.com',
  passwordHash: 'stored-hash',
  fullName: 'Công ty Example',
  role: 'business',
  status: 'active',
  businessId: 12,
  phone: '0900000000',
  onboardedAt: new Date('2026-10-28T00:00:00.000Z'),
  business: {
    name: 'Công ty Example',
    zoneId: 3,
    zone: { name: 'KCN Hòa Khánh' },
  },
  officerAssignments: [],
};

describe('ProfileService', () => {
  it('returns the real profile in the web contract', async () => {
    const service = new ProfileService(
      { findActiveUser: vi.fn().mockResolvedValue(userRecord) } as never,
      {} as never,
      new ProfileMapper(),
    );

    await expect(service.getProfile(7)).resolves.toEqual({
      user: expect.objectContaining({
        id: 7,
        role: 'business',
        businessId: 12,
        businessName: 'Công ty Example',
        zoneIds: [3],
        zoneName: 'KCN Hòa Khánh',
        onboardingRequired: false,
      }),
    });
  });

  it('verifies the current password before replacing it with Argon2', async () => {
    const update = vi.fn().mockResolvedValue(userRecord);
    const passwords = {
      verify: vi.fn().mockResolvedValue(true),
      hash: vi.fn().mockResolvedValue('new-hash'),
    };
    const service = new ProfileService(
      {
        findActiveUser: vi.fn().mockResolvedValue(userRecord),
        updatePassword: update,
        revokeSessions: vi.fn().mockResolvedValue({ count: 2 }),
      } as never,
      passwords as never,
      new ProfileMapper(),
    );

    await service.changePassword(7, 'Current-Password!', 'New-Password!');

    expect(passwords.verify).toHaveBeenCalledWith(
      'stored-hash',
      'Current-Password!',
    );
    expect(update).toHaveBeenCalledWith(7, 'new-hash');
  });

  it('returns a field validation error for an incorrect current password', async () => {
    const passwords = { verify: vi.fn().mockResolvedValue(false) };
    const service = new ProfileService(
      { findActiveUser: vi.fn().mockResolvedValue(userRecord) } as never,
      passwords as never,
      new ProfileMapper(),
    );

    await expect(
      service.changePassword(7, 'wrong-password', 'New-Password!'),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
      details: {
        issues: [
          { path: 'currentPassword', message: 'Mật khẩu hiện tại không đúng.' },
        ],
      },
    });
  });
});
