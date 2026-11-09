import { describe, expect, it, vi } from 'vitest';

import { BUSINESS_AUDIT_ACTIONS } from './businesses.constants.js';
import { BUSINESS_MESSAGES } from './businesses.messages.js';
import { BusinessesService } from './businesses.service.js';

describe('BusinessesService', () => {
  it('creates a business with the actor audit fields', async () => {
    const createWithAudit = vi.fn().mockResolvedValue({
      id: 11,
      name: 'Example Co',
      taxCode: '0401234567',
      email: 'contact@example.com',
      phone: '0900000000',
      address: 'Da Nang',
      zoneId: 1,
      operatingStatus: 'active',
      isFdi: false,
      reportCycleTypeId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const service = new BusinessesService(
      {
        findByTaxCode: vi.fn().mockResolvedValue(null),
        createWithAudit,
      } as never,
      {} as never,
      {} as never,
      {} as never,
      { get: vi.fn().mockReturnValue('https://hub.example.com') } as never,
      { toMutationResult: vi.fn((value: unknown) => value) } as never,
    );

    await service.create(
      {
        name: 'Example Co',
        taxCode: '0401234567',
        email: 'contact@example.com',
        phone: '0900000000',
        address: 'Da Nang',
        zoneId: 1,
        operatingStatus: 'active',
      },
      7,
    );

    expect(createWithAudit).toHaveBeenCalledWith(
      expect.objectContaining({ taxCode: '0401234567' }),
      7,
      expect.objectContaining({
        action: BUSINESS_AUDIT_ACTIONS.created,
        actorId: 7,
      }),
    );
  });

  it('creates an invited user, issues a token, and sends the activation mail', async () => {
    const inviteWithAudit = vi.fn().mockResolvedValue({
      status: 'sent',
      businessId: 11,
      businessName: 'Example Co',
      businessEmail: 'contact@example.com',
      userId: 12,
      userEmail: 'contact@example.com',
      rawToken: 'a'.repeat(43),
      expiresAt: new Date(Date.now() + 3600000),
    });
    const send = vi.fn().mockResolvedValue(undefined);
    const service = new BusinessesService(
      { inviteWithAudit } as never,
      {
        createRawToken: vi
          .fn()
          .mockReturnValue({ rawToken: 'a'.repeat(43), tokenHash: 'hash' }),
      } as never,
      { send } as never,
      {
        renderWelcome: vi.fn().mockReturnValue({
          html: '<p>Welcome</p>',
          text: 'https://hub.example.com/kich-hoat?token=activation-token',
        }),
      } as never,
      { get: vi.fn().mockReturnValue('https://hub.example.com') } as never,
      {} as never,
    );

    await expect(service.invite(11, 7)).resolves.toEqual({ status: 'sent' });
    expect(inviteWithAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        businessId: 11,
        actorId: 7,
        tokenHash: 'hash',
      }),
    );
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'contact@example.com',
        text: expect.stringContaining('https://hub.example.com/kich-hoat'),
      }),
    );
  });

  it('does not send mail when the invitation transaction fails', async () => {
    const inviteWithAudit = vi
      .fn()
      .mockRejectedValue(new Error('audit failed'));
    const send = vi.fn();
    const service = new BusinessesService(
      { inviteWithAudit } as never,
      {
        createRawToken: vi
          .fn()
          .mockReturnValue({ rawToken: 'raw', tokenHash: 'hash' }),
      } as never,
      { send } as never,
      {} as never,
      { get: vi.fn().mockReturnValue('https://hub.example.com') } as never,
      {} as never,
    );

    await expect(service.invite(11, 7)).rejects.toThrow('audit failed');
    expect(send).not.toHaveBeenCalled();
  });

  it('returns a validation error when the business has no invitation email', async () => {
    const service = new BusinessesService(
      {
        inviteWithAudit: vi.fn().mockResolvedValue({ status: 'missing_email' }),
      } as never,
      {
        createRawToken: vi
          .fn()
          .mockReturnValue({ rawToken: 'raw', tokenHash: 'hash' }),
      } as never,
      { send: vi.fn() } as never,
      {} as never,
      { get: vi.fn().mockReturnValue('https://hub.example.com') } as never,
      {} as never,
    );

    await expect(service.invite(11, 7)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
      message: BUSINESS_MESSAGES.missingInvitationEmail,
    });
  });

  it('updates editable fields and records the actor audit event', async () => {
    const updateWithAudit = vi.fn().mockResolvedValue({
      status: 'updated',
      business: { id: 11 },
    });
    const toMutationResult = vi.fn().mockImplementation((business) => business);
    const service = new BusinessesService(
      { updateWithAudit } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      { toMutationResult } as never,
    );

    await service.update(
      11,
      {
        name: 'Updated Co',
        email: 'updated@example.com',
        phone: '0900000000',
        address: 'Da Nang',
        operatingStatus: 'active',
        isFdi: true,
        reportCycleTypeId: 2,
      },
      7,
      'admin',
    );

    expect(updateWithAudit).toHaveBeenCalledWith(
      11,
      {
        name: 'Updated Co',
        email: 'updated@example.com',
        phone: '0900000000',
        address: 'Da Nang',
        operatingStatus: 'active',
        isFdi: true,
        reportCycleTypeId: 2,
      },
      7,
      { requireNoUser: false },
      expect.objectContaining({
        action: BUSINESS_AUDIT_ACTIONS.updated,
        actorId: 7,
      }),
    );
    expect(toMutationResult).toHaveBeenCalled();
  });

  it('rejects data-entry updates after a business has been invited', async () => {
    const updateWithAudit = vi.fn().mockResolvedValue({ status: 'forbidden' });
    const service = new BusinessesService(
      {
        updateWithAudit,
      } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await expect(
      service.update(11, { name: 'Updated Co' }, 7, 'data_entry'),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(updateWithAudit).toHaveBeenCalledWith(
      11,
      { name: 'Updated Co' },
      7,
      { requireNoUser: true },
      expect.anything(),
    );
  });

  it('derives stats from the same base query as the list', async () => {
    const findPage = vi.fn().mockResolvedValue([]);
    const countFiltered = vi.fn().mockResolvedValue(0);
    const countBase = vi.fn().mockResolvedValue(0);
    const countByStatus = vi.fn().mockResolvedValue(0);
    const service = new BusinessesService(
      { findPage, countFiltered, countBase, countByStatus } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      { toListItem: vi.fn() } as never,
    );

    await service.findAll({ search: 'An', zoneId: 2, page: 1, limit: 20 });

    expect(findPage).toHaveBeenCalledWith(
      { search: 'An', zoneId: 2, page: 1, limit: 20 },
      expect.any(Date),
      0,
      20,
    );
    expect(countByStatus).toHaveBeenCalledWith(
      { search: 'An', zoneId: 2 },
      'uninvited',
      expect.any(Date),
    );
  });

  it('keeps lifecycle stats scoped to search and zone, not detail status', async () => {
    const repository = {
      findPage: vi.fn().mockResolvedValue([]),
      countFiltered: vi.fn().mockResolvedValue(0),
      countBase: vi.fn().mockResolvedValue(10),
      countByStatus: vi
        .fn()
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(3)
        .mockResolvedValueOnce(4)
        .mockResolvedValueOnce(1),
    };
    const service = new BusinessesService(
      repository as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      { toListItem: vi.fn() } as never,
    );

    const result = await service.findAll({
      search: 'An',
      zoneId: 2,
      status: 'expired',
      page: 1,
      limit: 20,
    });

    expect(result.stats).toEqual({
      total: 10,
      uninvited: 2,
      pending: 3,
      activated: 4,
      disabled: 1,
    });
    expect(repository.countBase).toHaveBeenCalledWith({
      search: 'An',
      zoneId: 2,
    });
    expect(repository.countByStatus).toHaveBeenCalledWith(
      { search: 'An', zoneId: 2 },
      'pending',
      expect.any(Date),
    );
  });

  it('rejects deletion when the business has a linked user or report', async () => {
    const softDeleteWithAudit = vi.fn().mockResolvedValue({
      status: 'blocked',
      reason: 'has_reports',
    });
    const service = new BusinessesService(
      {
        softDeleteWithAudit,
      } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await expect(service.remove(11, 7)).rejects.toMatchObject({
      code: 'CONFLICT',
      status: 409,
      message: BUSINESS_MESSAGES.deletionBlocked,
    });
    expect(softDeleteWithAudit).toHaveBeenCalled();
  });

  it('rejects a duplicate active tax code', async () => {
    const createWithAudit = vi.fn();
    const service = new BusinessesService(
      {
        findByTaxCode: vi.fn().mockResolvedValue({ id: 99 }),
        createWithAudit,
      } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );
    await expect(
      service.create(
        {
          name: 'Duplicate Co',
          taxCode: '0401234567',
          email: 'duplicate@example.com',
          phone: '0900000000',
          address: 'Da Nang',
          zoneId: 1,
          operatingStatus: 'active',
        },
        7,
      ),
    ).rejects.toMatchObject({ code: 'TAX_CODE_TAKEN', status: 409 });
    expect(createWithAudit).not.toHaveBeenCalled();
  });

  it('returns ISO timestamps for a successful delete', async () => {
    const softDeleteWithAudit = vi.fn().mockResolvedValue({
      status: 'deleted',
      id: 11,
      deletedAt: new Date('2026-11-09T00:00:00.000Z'),
    });
    const service = new BusinessesService(
      { softDeleteWithAudit } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );
    await expect(service.remove(11, 7)).resolves.toEqual({
      id: 11,
      deletedAt: '2026-11-09T00:00:00.000Z',
    });
  });
});
