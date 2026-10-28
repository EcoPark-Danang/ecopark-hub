import { describe, expect, it, vi } from 'vitest';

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
      { user: { findFirst: vi.fn().mockResolvedValue(userRecord) } } as never,
      {} as never,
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
        user: {
          findFirst: vi.fn().mockResolvedValue(userRecord),
          update,
        },
        authSession: { updateMany: vi.fn().mockResolvedValue({ count: 2 }) },
      } as never,
      passwords as never,
    );

    await service.changePassword(7, 'Current-Password!', 'New-Password!');

    expect(passwords.verify).toHaveBeenCalledWith(
      'stored-hash',
      'Current-Password!',
    );
    expect(update).toHaveBeenCalledWith({
      where: { id: 7 },
      data: { passwordHash: 'new-hash' },
    });
  });
});
