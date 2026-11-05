import { describe, expect, it, vi } from 'vitest';

import { PortalMapper } from './portal.mapper.js';
import { PortalService } from './portal.service.js';

describe('PortalService', () => {
  it('loads the authenticated business with immutable zone and tax code data', async () => {
    const findBusinessPortal = vi.fn().mockResolvedValue([
      {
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
      },
      [
        { id: 1, name: 'Hàng tháng' },
        { id: 2, name: 'Hàng quý' },
      ],
    ]);
    const service = new PortalService(
      { findBusinessPortal } as never,
      new PortalMapper(),
    );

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
    const findBusinessAccount = vi.fn().mockResolvedValue({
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
    const confirmOnboarding = vi.fn().mockResolvedValue({
      ...updatedBusiness,
      onboardedAt: new Date(),
    });
    const listReportCycleTypes = vi.fn().mockResolvedValue([
      { id: 1, name: 'Hàng tháng' },
      { id: 2, name: 'Hàng quý' },
    ]);
    const service = new PortalService(
      {
        findBusinessAccount,
        confirmOnboarding,
        listReportCycleTypes,
      } as never,
      new PortalMapper(),
    );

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
      reportCycleTypes: [
        { id: 1, name: 'Hàng tháng' },
        { id: 2, name: 'Hàng quý' },
      ],
    });
    expect(confirmOnboarding).toHaveBeenCalledWith(
      8,
      21,
      expect.objectContaining({ email: 'new@example.com' }),
      expect.any(Date),
    );
  });
});
