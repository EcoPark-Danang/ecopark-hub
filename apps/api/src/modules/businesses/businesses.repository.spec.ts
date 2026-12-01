import { describe, expect, it, vi } from 'vitest';

import { BusinessesRepository } from './businesses.repository.js';

describe('BusinessesRepository business detail', () => {
  it('scopes a business actor to the linked business and computes its cycle lock', async () => {
    const findFirst = vi.fn().mockResolvedValue({
      id: 11,
      name: 'Example Co',
      taxCode: '0401234567',
      email: null,
      phone: null,
      address: 'Da Nang',
      zone: { id: 1, name: 'KCN Hòa Khánh' },
      operatingStatus: 'active',
      isFdi: false,
      reportCycleTypeId: null,
    });
    const reportFindMany = vi.fn().mockResolvedValue([]);
    const repository = new BusinessesRepository(
      {
        business: { findFirst },
        report: { findMany: reportFindMany },
      } as never,
      {} as never,
      {} as never,
    );

    const result = await repository.findDetail(
      11,
      { id: 7, role: 'business' },
      new Date('2026-11-28T00:00:00.000Z'),
    );

    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 11,
          deletedAt: null,
          user: { is: { id: 7 } },
        },
      }),
    );
    expect(reportFindMany).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      id: 11,
      zone: { id: 1, name: 'KCN Hòa Khánh' },
    });
  });

  it('returns null for a missing or soft-deleted business', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const reportFindMany = vi.fn();
    const repository = new BusinessesRepository(
      {
        business: { findFirst },
        report: { findMany: reportFindMany },
      } as never,
      {} as never,
      {} as never,
    );

    await expect(
      repository.findDetail(
        999,
        { id: 7, role: 'admin' },
        new Date('2026-11-28T00:00:00.000Z'),
      ),
    ).resolves.toBeNull();
    expect(reportFindMany).not.toHaveBeenCalled();
  });
});

describe('BusinessesRepository business overview', () => {
  it('loads internal overview data with the latest usable activation token and computes its cycle lock', async () => {
    const findFirst = vi.fn().mockResolvedValue({
      id: 11,
      name: 'Example Co',
      taxCode: '0401234567',
      email: 'contact@example.com',
      phone: '0900000000',
      address: 'Da Nang',
      operatingStatus: 'active',
      isFdi: false,
      reportCycleTypeId: 1,
      createdAt: new Date('2026-10-01T00:00:00.000Z'),
      updatedAt: new Date('2026-11-02T00:00:00.000Z'),
      zone: { id: 1, name: 'KCN Hòa Khánh' },
      user: {
        status: 'invited',
        createdAt: new Date('2026-11-01T00:00:00.000Z'),
        onboardedAt: null,
        accountTokens: [{ expiresAt: new Date('2026-12-01T00:00:00.000Z') }],
      },
    });
    const reportFindMany = vi.fn().mockResolvedValue([]);
    const repository = new BusinessesRepository(
      {
        business: { findFirst },
        report: { findMany: reportFindMany },
      } as never,
      {} as never,
      {} as never,
    );

    const result = await repository.findOverview(
      11,
      { id: 7, role: 'admin' },
      new Date('2026-11-28T00:00:00.000Z'),
    );

    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 11, deletedAt: null },
        select: expect.objectContaining({
          user: expect.objectContaining({
            select: expect.objectContaining({
              accountTokens: expect.objectContaining({
                where: {
                  purpose: 'activation',
                  consumedAt: null,
                  revokedAt: null,
                },
                orderBy: { createdAt: 'desc' },
                take: 1,
              }),
            }),
          }),
        }),
      }),
    );
    expect(reportFindMany).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      id: 11,
      zone: { id: 1, name: 'KCN Hòa Khánh' },
      user: {
        accountTokens: [{ expiresAt: new Date('2026-12-01T00:00:00.000Z') }],
      },
      reportCycleLockedYear: null,
    });
  });

  it('returns null for a missing or soft-deleted internal overview', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const reportFindMany = vi.fn();
    const repository = new BusinessesRepository(
      {
        business: { findFirst },
        report: { findMany: reportFindMany },
      } as never,
      {} as never,
      {} as never,
    );

    await expect(
      repository.findOverview(
        999,
        { id: 7, role: 'viewer' },
        new Date('2026-11-28T00:00:00.000Z'),
      ),
    ).resolves.toBeNull();
    expect(reportFindMany).not.toHaveBeenCalled();
  });
});
