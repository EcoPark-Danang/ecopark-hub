import { afterEach, describe, expect, it, vi } from 'vitest';

import { AuditLogService } from '@infrastructure/audit/audit-log.service.js';

import { PortalMapper } from './portal.mapper.js';
import { PortalRepository } from './portal.repository.js';
import { PortalService } from './portal.service.js';

const CYCLE_TYPES = [
  { id: 1, code: 'monthly' },
  { id: 3, code: 'quarterly' },
  { id: 5, code: 'semi_annual' },
  { id: 7, code: 'supplementary' },
] as const;
const SUPPLEMENTARY_ID = 7;

const ONBOARDING_INPUT = {
  name: 'Công ty Example',
  email: 'contact@example.com',
  phone: '0900000000',
  address: 'Đà Nẵng',
  operatingStatus: 'active' as const,
  isFdi: false,
};

function portalHarness(options: {
  storedCycleTypeId: number | null;
  reports: Array<{ startDate: string; cycleTypeId: number }>;
  now: string;
}) {
  vi.spyOn(Date, 'now').mockReturnValue(new Date(options.now).getTime());
  let stored = options.storedCycleTypeId;
  const written: string[] = [];
  const businessRecord = () => ({
    id: 21,
    name: 'Công ty Example',
    taxCode: '0401234567',
    reportCycleTypeId: stored,
    zone: { id: 3, name: 'KCN' },
    reportCycleType: stored === null ? null : { id: stored, name: 'Cycle' },
  });
  const reportFindMany = vi.fn(async () =>
    options.reports
      .filter((report) => report.cycleTypeId !== SUPPLEMENTARY_ID)
      .map((report) => ({
        period: {
          startDate: new Date(report.startDate),
          cycleTypeId: report.cycleTypeId,
        },
      })),
  );
  const tx = {
    $queryRaw: vi.fn(async () => [{ id: 21 }]),
    business: {
      findUniqueOrThrow: vi.fn(async () => ({ reportCycleTypeId: stored })),
      update: vi.fn(
        async ({
          data,
        }: {
          data: { reportCycleType: { connect?: { id: number } } };
        }) => {
          written.push('business');
          stored = data.reportCycleType.connect?.id ?? null;
          return businessRecord();
        },
      ),
    },
    user: {
      update: vi.fn(async () => {
        written.push('user');
        return {};
      }),
    },
    reportCycleType: {
      findUnique: vi.fn(
        async ({ where }: { where: { id: number } }) =>
          CYCLE_TYPES.find((type) => type.id === where.id) ?? null,
      ),
    },
    report: { findMany: reportFindMany },
    auditLog: {
      create: vi.fn(async () => {
        written.push('audit');
        return {};
      }),
    },
  };
  const prisma = {
    $transaction: vi.fn(async (run: (client: typeof tx) => unknown) => run(tx)),
    user: {
      findFirst: vi.fn(async () => ({
        businessId: 21,
        onboardedAt: null,
        business: businessRecord(),
      })),
    },
    reportCycleType: { findMany: vi.fn(async () => []) },
    report: { findMany: reportFindMany },
  };
  const repository = new PortalRepository(
    prisma as never,
    new AuditLogService(prisma as never),
  );
  const service = new PortalService(repository, new PortalMapper());
  const auditActions = () =>
    tx.auditLog.create.mock.calls.map(
      (call) =>
        (call as unknown as [{ data: { action: string } }])[0].data.action,
    );
  return { service, tx, prisma, written, auditActions };
}

describe('PortalService report cycle lock', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('locks the business row before reading the stored cycle', async () => {
    const { service, tx } = portalHarness({
      storedCycleTypeId: 3,
      reports: [],
      now: '2026-11-26T10:00:00+07:00',
    });

    await service.confirmOnboarding(8, {
      ...ONBOARDING_INPUT,
      reportCycleTypeId: 1,
    });

    expect(tx.$queryRaw).toHaveBeenCalledOnce();
    const [strings, businessId] = tx.$queryRaw.mock.calls[0] as unknown as [
      TemplateStringsArray,
      number,
    ];
    expect(strings.join('?')).toBe(
      'SELECT id FROM businesses WHERE id = ? FOR UPDATE',
    );
    expect(businessId).toBe(21);
    const lockOrder = tx.$queryRaw.mock.invocationCallOrder[0] ?? Infinity;
    for (const spy of [
      tx.business.findUniqueOrThrow,
      tx.report.findMany,
      tx.business.update,
    ]) {
      expect(lockOrder).toBeLessThan(spy.mock.invocationCallOrder[0] ?? 0);
    }
  });

  it('rejects the supplementary cycle on onboarding', async () => {
    const { service, written } = portalHarness({
      storedCycleTypeId: null,
      reports: [],
      now: '2026-11-26T10:00:00+07:00',
    });

    await expect(
      service.confirmOnboarding(8, {
        ...ONBOARDING_INPUT,
        reportCycleTypeId: SUPPLEMENTARY_ID,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
      details: {
        issues: [expect.objectContaining({ path: 'reportCycleTypeId' })],
      },
    });
    expect(written).toEqual([]);
  });

  it('locks a cycle change in a year with a recurring draft report', async () => {
    const { service, written } = portalHarness({
      storedCycleTypeId: 3,
      reports: [{ startDate: '2026-04-01', cycleTypeId: 3 }],
      now: '2026-11-26T10:00:00+07:00',
    });

    await expect(
      service.confirmOnboarding(8, {
        ...ONBOARDING_INPUT,
        reportCycleTypeId: 1,
      }),
    ).rejects.toMatchObject({
      code: 'CYCLE_LOCKED_FOR_YEAR',
      status: 409,
      details: { year: 2026, changeAllowedFrom: '2027-01-01' },
    });
    expect(written).toEqual([]);
  });

  it('locks clearing the cycle', async () => {
    const { service, written } = portalHarness({
      storedCycleTypeId: 3,
      reports: [{ startDate: '2026-04-01', cycleTypeId: 3 }],
      now: '2026-11-26T10:00:00+07:00',
    });

    await expect(
      service.confirmOnboarding(8, {
        ...ONBOARDING_INPUT,
        reportCycleTypeId: null,
      }),
    ).rejects.toMatchObject({ code: 'CYCLE_LOCKED_FOR_YEAR', status: 409 });
    expect(written).toEqual([]);
  });

  it('ignores supplementary reports for the lock', async () => {
    const { service, auditActions } = portalHarness({
      storedCycleTypeId: 3,
      reports: [{ startDate: '2026-06-15', cycleTypeId: SUPPLEMENTARY_ID }],
      now: '2026-11-26T10:00:00+07:00',
    });

    await expect(
      service.confirmOnboarding(8, {
        ...ONBOARDING_INPUT,
        reportCycleTypeId: 1,
      }),
    ).resolves.toMatchObject({
      reportCycleTypeId: 1,
      reportCycleLockedYear: null,
    });
    expect(auditActions()).toContain('business.cycle_changed');
  });

  it('allows a change in a new year and audits it in the same transaction', async () => {
    const { service, tx, prisma, auditActions } = portalHarness({
      storedCycleTypeId: 5,
      reports: [{ startDate: '2026-07-01', cycleTypeId: 5 }],
      now: '2027-01-05T10:00:00+07:00',
    });

    await service.confirmOnboarding(8, {
      ...ONBOARDING_INPUT,
      reportCycleTypeId: 1,
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(auditActions()).toEqual([
      'business.onboarding_confirmed',
      'business.cycle_changed',
    ]);
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'business.cycle_changed',
        entityType: 'business',
        entityId: 21,
        actorId: 8,
        metadata: { from: 'biannual', to: 'monthly' },
      }),
    });
  });

  it('confirms the same cycle without a cycle audit even when locked', async () => {
    const { service, auditActions } = portalHarness({
      storedCycleTypeId: 3,
      reports: [{ startDate: '2026-04-01', cycleTypeId: 3 }],
      now: '2026-11-26T10:00:00+07:00',
    });

    await expect(
      service.confirmOnboarding(8, {
        ...ONBOARDING_INPUT,
        reportCycleTypeId: 3,
      }),
    ).resolves.toMatchObject({
      reportCycleTypeId: 3,
      reportCycleLockedYear: 2026,
    });
    expect(auditActions()).toEqual(['business.onboarding_confirmed']);
  });

  it.each([
    [[{ startDate: '2026-04-01', cycleTypeId: 3 }], 2026],
    [[], null],
  ])(
    'adds reportCycleLockedYear to the business profile',
    async (reports, expected) => {
      const { service } = portalHarness({
        storedCycleTypeId: 3,
        reports,
        now: '2026-11-26T10:00:00+07:00',
      });

      await expect(service.getBusiness(8)).resolves.toMatchObject({
        id: 21,
        reportCycleLockedYear: expected,
      });
    },
  );
});

describe('PortalRepository.listReportCycleTypes', () => {
  it('excludes supplementary and orders by month count', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const prisma = { reportCycleType: { findMany } } as never;
    const repository = new PortalRepository(
      prisma,
      new AuditLogService(prisma),
    );

    await repository.listReportCycleTypes();

    expect(findMany).toHaveBeenCalledWith({
      where: { code: { not: 'supplementary' } },
      orderBy: { monthCount: 'asc' },
      select: { id: true, name: true },
    });
  });
});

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
      {
        findBusinessPortal,
        findCycleLockedYear: vi.fn().mockResolvedValue(null),
      } as never,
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
      status: 'confirmed',
      business: { ...updatedBusiness, onboardedAt: new Date() },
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
