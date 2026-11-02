import { describe, expect, it, vi } from 'vitest';

import { UsersMapper } from './users.mapper.js';
import { UsersService } from './users.service.js';

const activeUser = {
  id: 7,
  email: 'officer@example.com',
  fullName: 'Tên cũ',
  role: 'officer',
  status: 'active',
  phone: '0900000000',
  onboardedAt: null,
  lastLoginAt: null,
  createdAt: new Date('2026-10-28T00:00:00.000Z'),
};

function createService(overrides: Record<string, unknown> = {}) {
  const repository = {
    findManagedUser: vi.fn().mockResolvedValue(activeUser),
    findById: vi.fn().mockResolvedValue(activeUser),
    updateWithAudit: vi.fn().mockResolvedValue({
      ...activeUser,
      fullName: 'Tên mới',
      phone: null,
    }),
    enableWithAudit: vi.fn().mockResolvedValue({
      ...activeUser,
      status: 'active',
    }),
    ...overrides,
  };
  const accountTokens = {
    issueActivationToken: vi.fn().mockResolvedValue('activation-token'),
  };
  const mailer = { send: vi.fn().mockResolvedValue(undefined) };
  const mailTemplates = {
    renderWelcome: vi
      .fn()
      .mockReturnValue({ text: 'welcome', html: '<p>welcome</p>' }),
  };
  const config = { get: vi.fn().mockReturnValue('http://localhost:3001') };
  const audit = { record: vi.fn().mockResolvedValue(undefined) };
  return {
    service: new UsersService(
      repository as never,
      accountTokens as never,
      mailer as never,
      mailTemplates as never,
      config as never,
      audit as never,
      new UsersMapper(),
    ),
    repository,
    accountTokens,
    mailer,
    audit,
  };
}

describe('UsersService.update', () => {
  it('updates editable fields and records a minimal audit event', async () => {
    const { service, repository } = createService();

    await expect(
      service.update(
        7,
        { fullName: 'Tên mới', phone: null, role: 'viewer' },
        1,
      ),
    ).resolves.toEqual(expect.objectContaining({ id: 7, fullName: 'Tên mới' }));

    expect(repository.updateWithAudit).toHaveBeenCalledWith(
      7,
      { fullName: 'Tên mới', phone: null, role: 'viewer' },
      {
        actorId: 1,
        action: 'user.updated',
        entityType: 'user',
        metadata: {
          changedFields: ['fullName', 'phone', 'role'],
          roleFrom: 'officer',
          roleTo: 'viewer',
        },
      },
    );
  });

  it('rejects changing the role of an admin in the generic edit flow', async () => {
    const { service } = createService({
      findManagedUser: vi.fn().mockResolvedValue({
        ...activeUser,
        role: 'admin',
      }),
    });

    await expect(
      service.update(
        7,
        { fullName: 'Tên mới', phone: null, role: 'officer' },
        1,
      ),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      status: 409,
    });
  });

  it('rejects a runtime attempt to promote a user to admin', async () => {
    const { service, repository } = createService();

    await expect(
      service.update(
        7,
        {
          fullName: 'Tên mới',
          phone: null,
          role: 'admin' as never,
        },
        1,
      ),
    ).rejects.toMatchObject({ code: 'CONFLICT', status: 409 });
    expect(repository.updateWithAudit).not.toHaveBeenCalled();
  });

  it('enables a previously active disabled user without sending an invitation', async () => {
    const { service, repository, mailer } = createService({
      findManagedUser: vi.fn().mockResolvedValue({
        ...activeUser,
        status: 'disabled',
        passwordHash: 'stored-hash',
      }),
    });

    await expect(service.enable(7, 1)).resolves.toEqual(
      expect.objectContaining({ id: 7, status: 'active' }),
    );
    expect(repository.enableWithAudit).toHaveBeenCalledWith(
      7,
      'active',
      expect.objectContaining({ action: 'user.enabled' }),
    );
    expect(mailer.send).not.toHaveBeenCalled();
  });

  it('re-enables a never-activated user as invited and sends a fresh invitation', async () => {
    const { service, repository, mailer } = createService({
      findManagedUser: vi.fn().mockResolvedValue({
        ...activeUser,
        status: 'disabled',
        passwordHash: null,
      }),
      enableWithAudit: vi.fn().mockResolvedValue({
        ...activeUser,
        status: 'invited',
        passwordHash: null,
      }),
    });

    await expect(service.enable(7, 1)).resolves.toEqual(
      expect.objectContaining({ id: 7, status: 'invited' }),
    );
    expect(repository.enableWithAudit).toHaveBeenCalledWith(
      7,
      'invited',
      expect.objectContaining({ action: 'user.enabled' }),
    );
    expect(mailer.send).toHaveBeenCalledOnce();
  });
});
