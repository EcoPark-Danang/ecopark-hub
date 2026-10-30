import { describe, expect, it, vi } from 'vitest';

import { BusinessesService } from './businesses.service.js';

describe('BusinessesService', () => {
  it('creates a business with the actor audit fields', async () => {
    const createWithAudit = vi.fn().mockResolvedValue({ id: 11 });
    const service = new BusinessesService(
      { createWithAudit } as never,
      {} as never,
      {} as never,
      {} as never,
      { get: vi.fn().mockReturnValue('https://hub.example.com') } as never,
      { record: vi.fn().mockResolvedValue(undefined) } as never,
      {} as never,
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
      expect.objectContaining({ createdById: 7, updatedById: 7 }),
      expect.objectContaining({ action: 'business.created', actorId: 7 }),
    );
  });

  it('creates an invited user, issues a token, and sends the activation mail', async () => {
    const user = { id: 12, email: 'contact@example.com' };
    const findForInvitation = vi.fn().mockResolvedValue({
      id: 11,
      name: 'Example Co',
      email: user.email,
      user: null,
    });
    const create = vi.fn().mockResolvedValue(user);
    const issueActivationToken = vi.fn().mockResolvedValue('a'.repeat(43));
    const send = vi.fn().mockResolvedValue(undefined);
    const service = new BusinessesService(
      { findForInvitation, createBusinessUser: create } as never,
      { issueActivationToken } as never,
      { send } as never,
      {
        renderWelcome: vi.fn().mockReturnValue({
          html: '<p>Welcome</p>',
          text: 'https://hub.example.com/kich-hoat?token=activation-token',
        }),
      } as never,
      { get: vi.fn().mockReturnValue('https://hub.example.com') } as never,
      { record: vi.fn().mockResolvedValue(undefined) } as never,
      {} as never,
    );

    await expect(service.invite(11, 7)).resolves.toEqual({ status: 'sent' });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'invited', businessId: 11 }),
    );
    expect(issueActivationToken).toHaveBeenCalledWith(12, 7, expect.any(Date));
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: user.email,
        text: expect.stringContaining('https://hub.example.com/kich-hoat'),
      }),
    );
  });
});
