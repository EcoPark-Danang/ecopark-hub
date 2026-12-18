import { afterEach, describe, expect, it, vi } from 'vitest';

import { AuditLogService } from '@infrastructure/audit/audit-log.service.js';

import { BUSINESS_AUDIT_ACTIONS } from './businesses.constants.js';
import { BusinessesMapper } from './businesses.mapper.js';
import { BUSINESS_MESSAGES } from './businesses.messages.js';
import { BusinessesRepository } from './businesses.repository.js';
import { BusinessesService } from './businesses.service.js';

describe('BusinessesService', () => {
  it('returns mapped business detail for an authorized actor', async () => {
    const detail = {
      id: 11,
      name: 'Example Co',
      taxCode: '0401234567',
      email: null,
      phone: null,
      address: 'Da Nang',
      zone: { id: 1, name: 'KCN Hòa Khánh' },
      operatingStatus: 'active' as const,
      isFdi: false,
      reportCycleTypeId: null,
      reportCycleLockedYear: null,
    };
    const findDetail = vi.fn().mockResolvedValue(detail);
    const toDetail = vi.fn().mockReturnValue(detail);
    const service = new BusinessesService(
      { findDetail } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      { toDetail } as never,
    );

    await expect(
      service.getById(11, { id: 7, role: 'business' }),
    ).resolves.toEqual(detail);
    expect(findDetail).toHaveBeenCalledWith(11, { id: 7, role: 'business' });
    expect(toDetail).toHaveBeenCalledWith(detail);
  });

  it('maps a missing business detail to the standard not-found error', async () => {
    const service = new BusinessesService(
      { findDetail: vi.fn().mockResolvedValue(null) } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await expect(
      service.getById(999, { id: 7, role: 'business' }),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
      message: BUSINESS_MESSAGES.notFound,
    });
  });

  it('returns the mapped business overview for an authorized internal actor', async () => {
    const overview = {
      id: 11,
      name: 'Example Co',
      taxCode: '0401234567',
      email: 'contact@example.com',
      phone: '0900000000',
      address: 'Da Nang',
      operatingStatus: 'active' as const,
      isFdi: false,
      reportCycleTypeId: 1,
      reportCycleLockedYear: null,
      createdAt: new Date('2026-10-01T00:00:00.000Z'),
      updatedAt: new Date('2026-11-02T00:00:00.000Z'),
      zone: { id: 1, name: 'KCN Hòa Khánh' },
      user: null,
    };
    const findOverview = vi.fn().mockResolvedValue(overview);
    const toOverview = vi.fn().mockReturnValue({
      id: 11,
      name: 'Example Co',
    });
    const service = new BusinessesService(
      { findOverview } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      { toOverview } as never,
    );

    await expect(
      service.getOverview(11, { id: 7, role: 'admin' }),
    ).resolves.toEqual({ id: 11, name: 'Example Co' });
    expect(findOverview).toHaveBeenCalledWith(11, {
      id: 7,
      role: 'admin',
    });
    expect(toOverview).toHaveBeenCalledWith(overview);
  });

  it('maps a missing business overview to the standard not-found error', async () => {
    const service = new BusinessesService(
      { findOverview: vi.fn().mockResolvedValue(null) } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await expect(
      service.getOverview(999, { id: 7, role: 'viewer' }),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
      message: BUSINESS_MESSAGES.notFound,
    });
  });

  it('creates a business with the actor audit fields', async () => {
    const createWithAudit = vi.fn().mockResolvedValue({
      status: 'created',
      business: {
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
      },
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

  describe('invite with an email', () => {
    function serviceWith(outcome: unknown) {
      const inviteWithAudit = vi.fn().mockResolvedValue(outcome);
      const service = new BusinessesService(
        { inviteWithAudit } as never,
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
      return { service, inviteWithAudit };
    }

    it('passes the email to the repository', async () => {
      const { service, inviteWithAudit } = serviceWith({ status: 'not_found' });

      await expect(
        service.invite(11, 7, { email: 'a@x.vn' }),
      ).rejects.toMatchObject({ code: 'NOT_FOUND' });
      expect(inviteWithAudit).toHaveBeenCalledWith(
        expect.objectContaining({ businessId: 11, email: 'a@x.vn' }),
      );
    });

    it('rejects an email change for an activated account', async () => {
      const { service } = serviceWith({ status: 'email_locked' });

      await expect(
        service.invite(11, 7, { email: 'a@x.vn' }),
      ).rejects.toMatchObject({
        code: 'CONFLICT',
        status: 409,
        message: BUSINESS_MESSAGES.invitationEmailLocked,
      });
    });

    it('reports a missing email on the email field', async () => {
      const { service } = serviceWith({ status: 'missing_email' });

      await expect(service.invite(11, 7)).rejects.toMatchObject({
        details: {
          issues: [
            {
              path: 'email',
              message: BUSINESS_MESSAGES.missingInvitationEmail,
            },
          ],
        },
      });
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
      { requireNoUser: false, now: expect.any(Date) },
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
      { requireNoUser: true, now: expect.any(Date) },
      expect.anything(),
    );
  });

  it('derives stats from the same base query as the list', async () => {
    const findPage = vi.fn().mockResolvedValue([]);
    const countFiltered = vi.fn().mockResolvedValue(0);
    const countBase = vi.fn().mockResolvedValue(0);
    const countByStatus = vi.fn().mockResolvedValue(0);
    const service = new BusinessesService(
      {
        findPage,
        countFiltered,
        countBase,
        countByStatus,
        findCycleLockedYears: vi.fn().mockResolvedValue(new Map()),
      } as never,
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
      findCycleLockedYears: vi.fn().mockResolvedValue(new Map()),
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

const CYCLE_TYPES = [
  { id: 1, code: 'monthly' },
  { id: 3, code: 'quarterly' },
  { id: 5, code: 'semi_annual' },
  { id: 7, code: 'supplementary' },
] as const;
const SUPPLEMENTARY_ID = 7;

type FakeReport = { startDate: string; cycleTypeId: number; status?: string };

function cycleLockHarness(options: {
  storedCycleTypeId: number | null;
  reports: FakeReport[];
  now: string;
  linkedUser?: boolean;
}) {
  vi.spyOn(Date, 'now').mockReturnValue(new Date(options.now).getTime());
  let stored = options.storedCycleTypeId;
  const record = () => ({
    id: 11,
    name: 'Example Co',
    taxCode: '0401234567',
    email: 'contact@example.com',
    phone: '0900000000',
    address: 'Da Nang',
    zoneId: 1,
    operatingStatus: 'active' as const,
    isFdi: false,
    reportCycleTypeId: stored,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  });
  const written: string[] = [];
  const tx = {
    $queryRaw: vi.fn(async () => [{ id: 11 }]),
    business: {
      findFirst: vi.fn(async () => ({
        id: 11,
        reportCycleTypeId: stored,
        user: options.linkedUser ? { id: 3 } : null,
      })),
      updateMany: vi.fn(
        async ({ data }: { data: { reportCycleTypeId?: number | null } }) => {
          if (options.linkedUser) return { count: 0 };
          written.push('business');
          if (data.reportCycleTypeId !== undefined) {
            stored = data.reportCycleTypeId;
          }
          return { count: 1 };
        },
      ),
      findUniqueOrThrow: vi.fn(async () => record()),
      create: vi.fn(
        async ({ data }: { data: { reportCycleTypeId?: number } }) => {
          written.push('business');
          stored = data.reportCycleTypeId ?? null;
          return record();
        },
      ),
    },
    reportCycleType: {
      findUnique: vi.fn(
        async ({ where }: { where: { id: number } }) =>
          CYCLE_TYPES.find((type) => type.id === where.id) ?? null,
      ),
    },
    report: {
      findMany: vi.fn(async () =>
        options.reports
          .filter((report) => report.cycleTypeId !== SUPPLEMENTARY_ID)
          .map((report) => ({
            period: {
              startDate: new Date(report.startDate),
              cycleTypeId: report.cycleTypeId,
            },
          })),
      ),
    },
    auditLog: {
      create: vi.fn(async () => {
        written.push('audit');
        return {};
      }),
    },
  };
  const prisma = {
    $transaction: vi.fn(async (run: (client: typeof tx) => unknown) => run(tx)),
  };
  const repository = new BusinessesRepository(
    prisma as never,
    new AuditLogService(prisma as never),
    {} as never,
  );
  vi.spyOn(repository, 'findByTaxCode').mockResolvedValue(null);
  const service = new BusinessesService(
    repository,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    new BusinessesMapper(),
  );
  const auditActions = () =>
    tx.auditLog.create.mock.calls.map(
      (call) =>
        (call as unknown as [{ data: { action: string } }])[0].data.action,
    );
  return { service, tx, prisma, written, auditActions };
}

const QUARTERLY_DRAFT_2026: FakeReport = {
  startDate: '2026-04-01',
  cycleTypeId: 3,
  status: 'draft',
};

const NEW_BUSINESS = {
  name: 'Example Co',
  taxCode: '0401234567',
  email: 'contact@example.com',
  phone: '0900000000',
  address: 'Da Nang',
  zoneId: 1,
  operatingStatus: 'active' as const,
};

describe('BusinessesService report cycle lock', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects the supplementary cycle on update as a validation error', async () => {
    const { service, written } = cycleLockHarness({
      storedCycleTypeId: 3,
      reports: [],
      now: '2026-11-26T10:00:00+07:00',
    });

    await expect(
      service.update(11, { reportCycleTypeId: SUPPLEMENTARY_ID }, 7, 'admin'),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
      details: {
        issues: [expect.objectContaining({ path: 'reportCycleTypeId' })],
      },
    });
    expect(written).toEqual([]);
  });

  it('rejects the supplementary cycle on create as a validation error', async () => {
    const { service, written } = cycleLockHarness({
      storedCycleTypeId: null,
      reports: [],
      now: '2026-11-26T10:00:00+07:00',
    });

    await expect(
      service.create(
        { ...NEW_BUSINESS, reportCycleTypeId: SUPPLEMENTARY_ID },
        7,
      ),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR', status: 400 });
    expect(written).toEqual([]);
  });

  it('creates a business with a recurring cycle and no lock', async () => {
    const { service } = cycleLockHarness({
      storedCycleTypeId: null,
      reports: [],
      now: '2026-11-26T10:00:00+07:00',
    });

    await expect(
      service.create({ ...NEW_BUSINESS, reportCycleTypeId: 3 }, 7),
    ).resolves.toMatchObject({
      reportCycleTypeId: 3,
      reportCycleLockedYear: null,
    });
  });

  it('locks the cycle for the year of a draft recurring report', async () => {
    const { service, written } = cycleLockHarness({
      storedCycleTypeId: 3,
      reports: [QUARTERLY_DRAFT_2026],
      now: '2026-11-26T10:00:00+07:00',
    });

    await expect(
      service.update(11, { reportCycleTypeId: 1 }, 7, 'admin'),
    ).rejects.toMatchObject({
      code: 'CYCLE_LOCKED_FOR_YEAR',
      status: 409,
      details: { year: 2026, changeAllowedFrom: '2027-01-01' },
    });
    expect(written).toEqual([]);
  });

  it('locks clearing the cycle as well', async () => {
    const { service, written } = cycleLockHarness({
      storedCycleTypeId: 3,
      reports: [QUARTERLY_DRAFT_2026],
      now: '2026-11-26T10:00:00+07:00',
    });

    await expect(
      service.update(11, { reportCycleTypeId: null }, 7, 'admin'),
    ).rejects.toMatchObject({ code: 'CYCLE_LOCKED_FOR_YEAR', status: 409 });
    expect(written).toEqual([]);
  });

  it('ignores supplementary reports for the lock', async () => {
    const { service, auditActions } = cycleLockHarness({
      storedCycleTypeId: 3,
      reports: [{ startDate: '2026-06-15', cycleTypeId: SUPPLEMENTARY_ID }],
      now: '2026-11-26T10:00:00+07:00',
    });

    await expect(
      service.update(11, { reportCycleTypeId: 1 }, 7, 'admin'),
    ).resolves.toMatchObject({
      reportCycleTypeId: 1,
      reportCycleLockedYear: null,
    });
    expect(auditActions()).toContain(BUSINESS_AUDIT_ACTIONS.cycleChanged);
  });

  it('allows a change in a new year and audits it in the same transaction', async () => {
    const { service, tx, prisma, auditActions } = cycleLockHarness({
      storedCycleTypeId: 5,
      reports: [{ startDate: '2026-07-01', cycleTypeId: 5 }],
      now: '2027-01-05T10:00:00+07:00',
    });

    await expect(
      service.update(11, { reportCycleTypeId: 1 }, 7, 'admin'),
    ).resolves.toMatchObject({
      reportCycleTypeId: 1,
      reportCycleLockedYear: null,
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(auditActions()).toEqual([
      BUSINESS_AUDIT_ACTIONS.updated,
      BUSINESS_AUDIT_ACTIONS.cycleChanged,
    ]);
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'business.cycle_changed',
        entityType: 'business',
        entityId: 11,
        actorId: 7,
        metadata: { from: 'biannual', to: 'monthly' },
      }),
    });
  });

  it('treats the same cycle as no change even when locked', async () => {
    const { service, auditActions } = cycleLockHarness({
      storedCycleTypeId: 3,
      reports: [QUARTERLY_DRAFT_2026],
      now: '2026-11-26T10:00:00+07:00',
    });

    await expect(
      service.update(
        11,
        { name: 'Renamed Co', reportCycleTypeId: 3 },
        7,
        'admin',
      ),
    ).resolves.toMatchObject({
      name: 'Example Co',
      reportCycleTypeId: 3,
      reportCycleLockedYear: 2026,
    });
    expect(auditActions()).toEqual([BUSINESS_AUDIT_ACTIONS.updated]);
  });

  it('locks the business row before reading the stored cycle', async () => {
    const { service, tx } = cycleLockHarness({
      storedCycleTypeId: 3,
      reports: [],
      now: '2026-11-26T10:00:00+07:00',
    });

    await service.update(11, { reportCycleTypeId: 1 }, 7, 'admin');

    expect(tx.$queryRaw).toHaveBeenCalledOnce();
    const [strings, businessId] = tx.$queryRaw.mock.calls[0] as unknown as [
      TemplateStringsArray,
      number,
    ];
    expect(strings.join('?')).toBe(
      'SELECT id FROM businesses WHERE id = ? FOR UPDATE',
    );
    expect(businessId).toBe(11);
    const lockOrder = tx.$queryRaw.mock.invocationCallOrder[0] ?? Infinity;
    for (const spy of [
      tx.business.findFirst,
      tx.report.findMany,
      tx.business.updateMany,
    ]) {
      expect(lockOrder).toBeLessThan(spy.mock.invocationCallOrder[0] ?? 0);
    }
  });

  it('does not lock the row when the cycle is not part of the update', async () => {
    const { service, tx } = cycleLockHarness({
      storedCycleTypeId: 3,
      reports: [],
      now: '2026-11-26T10:00:00+07:00',
    });

    await service.update(11, { name: 'Renamed Co' }, 7, 'admin');

    expect(tx.$queryRaw).not.toHaveBeenCalled();
  });

  it('keeps the forbidden outcome ahead of the lock for data entry', async () => {
    const { service } = cycleLockHarness({
      storedCycleTypeId: 3,
      reports: [QUARTERLY_DRAFT_2026],
      now: '2026-11-26T10:00:00+07:00',
      linkedUser: true,
    });

    await expect(
      service.update(11, { reportCycleTypeId: 1 }, 7, 'data_entry'),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
  });

  it('adds reportCycleLockedYear to list items with one report query', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(
      new Date('2026-11-26T10:00:00+07:00').getTime(),
    );
    const listRecord = (id: number) => ({
      id,
      name: `Business ${id}`,
      taxCode: `040123456${id}`,
      email: null,
      phone: null,
      address: null,
      zoneId: 1,
      zone: { name: 'Zone' },
      operatingStatus: 'active' as const,
      isFdi: false,
      reportCycleTypeId: 3,
      createdAt: new Date('2026-01-01T00:00:00Z'),
      user: null,
    });
    const reportFindMany = vi.fn().mockResolvedValue([{ businessId: 1 }]);
    const prisma = {
      business: {
        findMany: vi.fn().mockResolvedValue([listRecord(1), listRecord(2)]),
        count: vi.fn().mockResolvedValue(2),
      },
      report: { findMany: reportFindMany },
    };
    const service = new BusinessesService(
      new BusinessesRepository(prisma as never, {} as never, {} as never),
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      new BusinessesMapper(),
    );

    const result = await service.findAll({ page: 1, limit: 20 });

    expect(result.items.map((item) => item.reportCycleLockedYear)).toEqual([
      2026,
      null,
    ]);
    expect(reportFindMany).toHaveBeenCalledTimes(1);
    expect(reportFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ businessId: { in: [1, 2] } }),
      }),
    );
  });
});
