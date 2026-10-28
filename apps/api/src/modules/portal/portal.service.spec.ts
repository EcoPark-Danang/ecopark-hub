import { describe, expect, it, vi } from 'vitest';

import { PortalService } from './portal.service.js';

describe('PortalService', () => {
  it('loads the authenticated business with immutable zone and tax code data', async () => {
    const findFirst = vi.fn().mockResolvedValue({
      id: 8,
      onboardedAt: null,
      business: {
        id: 21,
        name: 'Công ty Example',
        taxCode: '0401234567',
        email: 'contact@example.com',
        phone: '0900000000',
        address: 'Đà Nẵng',
        operatingStatus: 'active',
        isFdi: false,
        reportCycleTypeId: 1,
        zone: { id: 3, name: 'KCN Hòa Khánh' },
        reportCycleType: { id: 1, name: 'Hàng tháng' },
      },
    });
    const findMany = vi.fn().mockResolvedValue([
      { id: 1, name: 'Hàng tháng' },
      { id: 2, name: 'Hàng quý' },
    ]);
    const service = new PortalService({
      user: { findFirst },
      reportCycleType: { findMany },
    } as never);

    await expect(service.getBusiness(8)).resolves.toMatchObject({
      id: 21,
      taxCode: '0401234567',
      zone: { id: 3, name: 'KCN Hòa Khánh' },
      onboardedAt: null,
      reportCycleTypes: [
        { id: 1, name: 'Hàng tháng' },
        { id: 2, name: 'Hàng quý' },
      ],
    });
  });

  it('confirms onboarding, synchronizes the account email, and writes an audit log', async () => {
    const findFirst = vi.fn().mockResolvedValue({
      id: 8,
      businessId: 21,
      business: { id: 21 },
    });
    const updatedBusiness = {
      id: 21,
      name: 'Công ty Đã xác nhận',
      taxCode: '0401234567',
      email: 'new@example.com',
      phone: '0901111111',
      address: 'Đà Nẵng',
      operatingStatus: 'active',
      isFdi: true,
      reportCycleTypeId: 2,
      zone: { id: 3, name: 'KCN Hòa Khánh' },
      reportCycleType: { id: 2, name: 'Hàng quý' },
    };
    const transaction = {
      business: { update: vi.fn().mockResolvedValue(updatedBusiness) },
      user: { update: vi.fn().mockResolvedValue({ onboardedAt: new Date() }) },
      auditLog: { create: vi.fn().mockResolvedValue({ id: 1 }) },
    };
    const prisma = {
      user: { findFirst },
      $transaction: vi.fn(
        (callback: (client: typeof transaction) => Promise<unknown>) =>
          callback(transaction),
      ),
    };
    const service = new PortalService(prisma as never);

    await expect(
      service.confirmOnboarding(8, {
        name: 'Công ty Đã xác nhận',
        email: 'new@example.com',
        phone: '0901111111',
        address: 'Đà Nẵng',
        operatingStatus: 'active',
        isFdi: true,
        reportCycleTypeId: 2,
      }),
    ).resolves.toMatchObject({
      id: 21,
      email: 'new@example.com',
      onboardedAt: expect.any(Date),
    });
    expect(transaction.user.update).toHaveBeenCalledWith({
      where: { id: 8 },
      data: expect.objectContaining({
        email: 'new@example.com',
        fullName: 'Công ty Đã xác nhận',
        onboardedAt: expect.any(Date),
      }),
    });
    expect(transaction.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: 8,
        action: 'business.onboarding_confirmed',
        entityId: 21,
      }),
    });
  });
});
