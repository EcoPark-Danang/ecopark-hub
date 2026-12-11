import { describe, expect, it, vi } from 'vitest';

import type { ReportReviewQueueQuery } from '@ecopark-hub/api-contract';
import type {
  BusinessReportHistoryQuery,
  ReportHistoryQuery,
} from '@ecopark-hub/api-contract';

import { Prisma } from '@generated/prisma/client.js';
import { AuditLogService } from '@infrastructure/audit/audit-log.service.js';
import type { PrismaService } from '@infrastructure/prisma/prisma.service.js';

import type { ReportReopenCommand } from './dto/report-reopen.dto.js';
import type { ReportReviewCommand } from './dto/report-review.dto.js';
import type { ReportStepCommand } from './dto/report-step-command.dto.js';
import type { ReportSubmitCommand } from './dto/report-submit.dto.js';
import { ReportsRepository } from './reports.repository.js';

const draftEligibility = {
  includeClosed: false,
  now: new Date('2026-11-20T03:00:00.000Z'),
  calendarDate: new Date('2026-11-20'),
};

describe('ReportsRepository draft creation lock', () => {
  function setup(period: { id: number } | null) {
    const transaction = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: 101 }]),
      business: {
        findUnique: vi.fn().mockResolvedValue({ reportCycleTypeId: 6 }),
      },
      reportPeriod: { findFirst: vi.fn().mockResolvedValue(period) },
      report: {
        findMany: vi.fn().mockResolvedValue([]),
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 303, status: 'draft' }),
      },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };
    const prisma = {
      $transaction: vi.fn(
        async (run: (client: typeof transaction) => Promise<unknown>) =>
          run(transaction),
      ),
      reportPeriod: { findFirst: vi.fn() },
      report: { findMany: vi.fn(), findUnique: vi.fn() },
      business: { findUnique: vi.fn() },
    };
    const client = prisma as unknown as PrismaService;
    const repository = new ReportsRepository(
      client,
      new AuditLogService(client),
    );
    const create = () =>
      repository.createOrFindDraftWithAudit(
        { businessId: 101, periodId: 202 },
        draftEligibility,
        { actorId: 42, action: 'report.created', entityType: 'report' },
      );
    return { transaction, prisma, create };
  }

  it('locks the business row, then checks eligibility with the transaction client', async () => {
    const { transaction, prisma, create } = setup({ id: 202 });

    await expect(create()).resolves.toMatchObject({ created: true });

    const [strings, businessId] = transaction.$queryRaw.mock
      .calls[0] as unknown as [TemplateStringsArray, number];
    expect(strings.join('?')).toBe(
      'SELECT id FROM businesses WHERE id = ? FOR UPDATE',
    );
    expect(businessId).toBe(101);
    const lockOrder =
      transaction.$queryRaw.mock.invocationCallOrder[0] ?? Infinity;
    for (const spy of [
      transaction.business.findUnique,
      transaction.report.findMany,
      transaction.reportPeriod.findFirst,
      transaction.report.findUnique,
      transaction.report.create,
    ]) {
      expect(lockOrder).toBeLessThan(spy.mock.invocationCallOrder[0] ?? 0);
    }
    expect(transaction.business.findUnique).toHaveBeenCalledWith({
      where: { id: 101 },
      select: { reportCycleTypeId: true },
    });
    expect(transaction.reportPeriod.findFirst).toHaveBeenCalledWith({
      where: expect.objectContaining({
        id: 202,
        AND: [
          {
            OR: [
              { cycleType: { is: { code: 'supplementary' } } },
              { cycleTypeId: 6 },
            ],
          },
        ],
      }),
      select: { id: true },
    });
    expect(prisma.reportPeriod.findFirst).not.toHaveBeenCalled();
    expect(prisma.report.findMany).not.toHaveBeenCalled();
  });

  it('returns null and writes nothing for an ineligible period', async () => {
    const { transaction, create } = setup(null);

    await expect(create()).resolves.toBeNull();
    expect(transaction.report.create).not.toHaveBeenCalled();
    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });
});

describe('ReportsRepository draft identity collision', () => {
  it('fails with the original conflict after a single reread if no winner is found', async () => {
    const conflict = new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed',
      {
        code: 'P2002',
        clientVersion: 'test',
        meta: { target: 'reports_business_id_period_id_key' },
      },
    );
    const prisma = {
      $transaction: vi.fn().mockRejectedValue(conflict),
      report: { findUnique: vi.fn().mockResolvedValue(null) },
    };
    const client = prisma as unknown as PrismaService;
    const repository = new ReportsRepository(
      client,
      new AuditLogService(client),
    );

    await expect(
      repository.createOrFindDraftWithAudit(
        { businessId: 101, periodId: 202 },
        draftEligibility,
        { actorId: 42, action: 'report.created', entityType: 'report' },
      ),
    ).rejects.toBe(conflict);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.report.findUnique).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: { businessId_periodId: { businessId: 101, periodId: 202 } },
      }),
    );
  });
});

describe('ReportsRepository report history', () => {
  const query = {
    page: 1,
    limit: 20,
  } satisfies ReportHistoryQuery;

  it('returns only reports created by the current actor and maps list fields', async () => {
    const createdAt = new Date('2026-10-01T00:00:00.000Z');
    const report = {
      id: 12,
      status: 'draft',
      submittedAt: null,
      updatedAt: createdAt,
      reviewedAt: null,
      reviewNote: null,
      business: { id: 14, name: 'Công ty A' },
      period: {
        id: 5,
        name: 'Quý IV/2026',
      },
      submittedBy: null,
      reviewedBy: null,
    };
    const prisma = {
      auditLog: {
        findMany: vi
          .fn()
          .mockResolvedValue([
            { entityId: 12, actor: { id: 42, fullName: 'Người tạo' } },
          ]),
      },
      report: {
        findMany: vi.fn().mockResolvedValue([report]),
        count: vi.fn().mockResolvedValue(1),
        groupBy: vi
          .fn()
          .mockResolvedValue([{ status: 'draft', _count: { _all: 1 } }]),
      },
      reportStatusHistory: {
        groupBy: vi
          .fn()
          .mockResolvedValue([{ reportId: 12, _count: { _all: 2 } }]),
      },
    };
    const repository = new ReportsRepository(
      prisma as unknown as PrismaService,
      new AuditLogService(prisma as unknown as PrismaService),
    );

    await expect(
      repository.findHistoryPage(query, { id: 42, role: 'business' }),
    ).resolves.toEqual({
      items: [
        {
          id: 12,
          business: { id: 14, name: 'Công ty A' },
          period: { id: 5, name: 'Quý IV/2026' },
          submissionNumber: 2,
          createdBy: { id: 42, fullName: 'Người tạo' },
          submittedAt: null,
          status: 'draft',
          review: null,
          newCommentCount: 0,
        },
      ],
      total: 1,
      counts: {
        all: 1,
        draft: 1,
        under_review: 0,
        approved: 0,
        rejected: 0,
        overdue: 0,
      },
    });

    expect(prisma.auditLog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          actorId: 42,
          action: 'report.created',
          entityType: 'report',
        },
      }),
    );
  });

  it('returns an empty result while comment records are not supported', async () => {
    const prisma = {
      auditLog: { findMany: vi.fn() },
      report: { findMany: vi.fn(), count: vi.fn(), groupBy: vi.fn() },
      reportStatusHistory: { groupBy: vi.fn() },
    };
    const repository = new ReportsRepository(
      prisma as unknown as PrismaService,
      new AuditLogService(prisma as unknown as PrismaService),
    );

    await expect(
      repository.findHistoryPage(
        { ...query, hasNewComments: true },
        { id: 42, role: 'officer' },
      ),
    ).resolves.toEqual({
      items: [],
      total: 0,
      counts: {
        all: 0,
        draft: 0,
        under_review: 0,
        approved: 0,
        rejected: 0,
        overdue: 0,
      },
    });
    expect(prisma.auditLog.findMany).not.toHaveBeenCalled();
  });
});

describe('ReportsRepository business-scoped report history', () => {
  const query = {
    page: 2,
    limit: 1,
    status: 'approved',
    search: '2026',
  } satisfies BusinessReportHistoryQuery;

  it('returns reports from multiple creators within one readable business', async () => {
    const report = {
      id: 12,
      status: 'approved',
      submittedAt: new Date('2026-11-08T16:40:00.000Z'),
      updatedAt: new Date('2026-11-09T16:40:00.000Z'),
      reviewedAt: new Date('2026-11-09T17:00:00.000Z'),
      reviewNote: 'Approved',
      business: { id: 101, name: 'Công ty A' },
      period: { id: 5, name: 'Quý IV/2026' },
      reviewedBy: { id: 70, fullName: 'Reviewer' },
    };
    const prisma = {
      business: {
        findFirst: vi.fn().mockResolvedValue({ id: 101 }),
      },
      auditLog: {
        findMany: vi.fn().mockResolvedValue([
          { entityId: 12, actor: { id: 42, fullName: 'Creator A' } },
          { entityId: 13, actor: { id: 43, fullName: 'Creator B' } },
        ]),
      },
      report: {
        findMany: vi.fn().mockResolvedValue([report]),
        count: vi.fn().mockResolvedValue(2),
        groupBy: vi
          .fn()
          .mockResolvedValue([{ status: 'approved', _count: { _all: 2 } }]),
      },
      reportStatusHistory: {
        groupBy: vi
          .fn()
          .mockResolvedValue([{ reportId: 12, _count: { _all: 2 } }]),
      },
    };
    const repository = new ReportsRepository(
      prisma as unknown as PrismaService,
      new AuditLogService(prisma as unknown as PrismaService),
    );

    await expect(
      repository.findBusinessHistoryPage(query, 101),
    ).resolves.toEqual({
      items: [
        {
          id: 12,
          business: { id: 101, name: 'Công ty A' },
          period: { id: 5, name: 'Quý IV/2026' },
          submissionNumber: 2,
          createdBy: { id: 42, fullName: 'Creator A' },
          submittedAt: '2026-11-08T16:40:00.000Z',
          status: 'approved',
          review: {
            reviewer: { id: 70, fullName: 'Reviewer' },
            reviewedAt: '2026-11-09T17:00:00.000Z',
            note: 'Approved',
          },
          newCommentCount: 0,
        },
      ],
      total: 2,
      counts: {
        all: 2,
        draft: 0,
        under_review: 0,
        approved: 2,
        rejected: 0,
        overdue: 0,
      },
    });

    expect(prisma.business.findFirst).toHaveBeenCalledWith({
      where: { id: 101, deletedAt: null },
      select: { id: true },
    });
    expect(prisma.report.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          businessId: 101,
          status: 'approved',
        }),
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        skip: 1,
        take: 1,
      }),
    );
  });

  it('returns null before querying reports for a missing or deleted business', async () => {
    const prisma = {
      business: { findFirst: vi.fn().mockResolvedValue(null) },
      auditLog: { findMany: vi.fn() },
      report: { findMany: vi.fn(), count: vi.fn(), groupBy: vi.fn() },
      reportStatusHistory: { groupBy: vi.fn() },
    };
    const repository = new ReportsRepository(
      prisma as unknown as PrismaService,
      new AuditLogService(prisma as unknown as PrismaService),
    );

    await expect(
      repository.findBusinessHistoryPage({ page: 1, limit: 20 }, 999),
    ).resolves.toBeNull();
    expect(prisma.auditLog.findMany).not.toHaveBeenCalled();
    expect(prisma.report.findMany).not.toHaveBeenCalled();
  });
});

describe('ReportsRepository report step mutations', () => {
  const business = { id: 42, role: 'business' };
  const command = {
    reportId: 303,
    stepKey: 'general-production',
    expectedVersion: 1,
    data: {},
  } satisfies ReportStepCommand;
  const input = { actor: business, command, operation: 'saveDraft' } as const;
  const now = new Date('2026-11-22T18:00:00.000Z');
  const businessScope = {
    is: {
      deletedAt: null,
      operatingStatus: 'active',
      user: {
        is: { id: 42, role: 'business', status: 'active', deletedAt: null },
      },
    },
  };

  function setup() {
    const transaction = {
      report: {
        findUnique: vi.fn(),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      reportStepProgress: { update: vi.fn().mockResolvedValue({}) },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };
    const prisma = {
      report: { findUnique: vi.fn() },
      $transaction: vi.fn(
        async (run: (client: typeof transaction) => Promise<unknown>) =>
          run(transaction),
      ),
    };
    const client = prisma as unknown as PrismaService;
    return {
      prisma,
      transaction,
      repository: new ReportsRepository(client, new AuditLogService(client)),
    };
  }

  it('loads only the scoped precondition fields for the linked business', async () => {
    const { transaction, repository } = setup();
    const state = {
      id: 303,
      status: 'draft',
      version: 1,
      period: {},
      stepProgress: [],
    };
    transaction.report.findUnique.mockResolvedValue(state);

    await expect(repository.findStepMutationState(303, business)).resolves.toBe(
      state,
    );
    expect(transaction.report.findUnique).toHaveBeenCalledExactlyOnceWith({
      where: { id: 303, business: businessScope },
      select: {
        id: true,
        status: true,
        version: true,
        period: {
          select: {
            startDate: true,
            submissionDeadline: true,
            archivedAt: true,
          },
        },
        stepProgress: { select: { stepKey: true, status: true } },
      },
    });
  });

  it.each(['admin', 'data_entry', 'officer'])(
    'scopes %s to a nondeleted report business without requiring a link',
    async (role) => {
      const { transaction, repository } = setup();
      transaction.report.findUnique.mockResolvedValue({ id: 303 });

      await repository.findStepMutationState(303, { id: 7, role });

      expect(transaction.report.findUnique).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          where: { id: 303, business: { is: { deletedAt: null } } },
        }),
      );
    },
  );

  it.each([
    { existing: { id: 303 }, outcome: 'forbidden' },
    { existing: null, outcome: null },
  ])(
    'distinguishes a scoped miss using report identity alone ($outcome)',
    async ({ existing, outcome }) => {
      const { prisma, transaction, repository } = setup();
      transaction.report.findUnique.mockResolvedValue(null);
      prisma.report.findUnique.mockResolvedValue(existing);

      await expect(
        repository.findStepMutationState(303, business),
      ).resolves.toBe(outcome);
      expect(prisma.report.findUnique).toHaveBeenCalledTimes(1);
      expect(prisma.report.findUnique).toHaveBeenLastCalledWith({
        where: { id: 303 },
        select: { id: true },
      });
    },
  );

  it('claims only the editable, scoped report at the expected version before writing in the same transaction', async () => {
    const { prisma, transaction, repository } = setup();
    await expect(repository.applyStepMutation(input, now)).resolves.toEqual({
      status: 'applied',
    });
    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(transaction.report.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: {
        id: 303,
        status: { in: ['draft', 'rejected'] },
        version: 1,
        business: businessScope,
        period: {
          is: {
            archivedAt: null,
            startDate: { lte: new Date('2026-11-23T00:00:00.000Z') },
            submissionDeadline: { gte: now },
          },
        },
      },
      data: { version: { increment: 1 } },
    });
    expect(
      transaction.reportStepProgress.update,
    ).toHaveBeenCalledExactlyOnceWith({
      where: {
        reportId_stepKey: {
          reportId: 303,
          stepKey: 'general_production',
        },
      },
      data: {
        status: 'draft',
        draftData: {},
        completedAt: null,
        completedById: null,
      },
    });
    expect(transaction.auditLog.create).toHaveBeenCalledOnce();
  });

  it('does not run step or audit writes when the version claim misses', async () => {
    const { transaction, repository } = setup();
    transaction.report.updateMany.mockResolvedValue({ count: 0 });
    await expect(repository.applyStepMutation(input, now)).resolves.toEqual({
      status: 'predicate_miss',
    });
  });

  it('gives a draft save and a completion with the same expected version only one writer', async () => {
    const { transaction, repository } = setup();
    let version = 1;
    transaction.report.updateMany.mockImplementation(
      ({ where }: { where: { version?: number } }) => {
        if (where.version !== undefined && where.version !== version) {
          return Promise.resolve({ count: 0 });
        }
        version++;
        return Promise.resolve({ count: 1 });
      },
    );

    const outcomes = await Promise.all([
      repository.applyStepMutation(input, now),
      repository.applyStepMutation({ ...input, operation: 'complete' }, now),
    ]);

    expect(outcomes).toEqual([
      { status: 'applied' },
      { status: 'predicate_miss' },
    ]);
    expect(version).toBe(2);
  });

  it('keeps closed periods writable for staff while rechecking period scope in the claim', async () => {
    const { transaction, repository } = setup();

    await repository.applyStepMutation(
      { ...input, actor: { id: 7, role: 'data_entry' } },
      now,
    );

    expect(transaction.report.updateMany).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: expect.objectContaining({
          business: { is: { deletedAt: null } },
          period: {
            is: {
              archivedAt: null,
              startDate: { lte: new Date('2026-11-23T00:00:00.000Z') },
              submissionDeadline: { not: null },
            },
          },
        }),
      }),
    );
  });
});

describe('ReportsRepository report submission', () => {
  const command = {
    reportId: 303,
    expectedVersion: 4,
    confirmation: true,
  } satisfies ReportSubmitCommand;
  const actor = { id: 42, role: 'business' } as const;
  const now = new Date('2026-11-22T18:00:00.000Z');
  const stateData = {
    id: 303,
    status: 'draft' as const,
    version: 4,
    business: {
      name: 'Công ty A',
      taxCode: '0401234567',
      address: '12 Đường số 3',
      zone: { name: 'KCN Hòa Khánh' },
    },
    period: {
      name: 'Báo cáo năm 2026',
      startDate: new Date('2026-01-01T00:00:00.000Z'),
      endDate: new Date('2026-12-31T00:00:00.000Z'),
      submissionDeadline: new Date('2026-12-31T23:59:59.000Z'),
      archivedAt: null,
    },
  };
  function setup() {
    const transaction = {
      report: {
        findUnique: vi.fn().mockResolvedValue({
          status: stateData.status,
          business: stateData.business,
          period: stateData.period,
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      reportStatusHistory: { create: vi.fn().mockResolvedValue({}) },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };
    const prisma = {
      $transaction: vi.fn(
        async (run: (client: typeof transaction) => Promise<unknown>) =>
          run(transaction),
      ),
    };
    const client = prisma as unknown as PrismaService;
    return {
      prisma,
      transaction,
      repository: new ReportsRepository(client, new AuditLogService(client)),
    };
  }

  it('atomically claims the version and writes status, snapshots, history, and audit', async () => {
    const { prisma, transaction, repository } = setup();

    await expect(
      repository.submitWithAudit({ command, actor, now }),
    ).resolves.toEqual({ status: 'applied' });

    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(transaction.report.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: expect.objectContaining({
        id: 303,
        version: 4,
        status: { in: ['draft', 'rejected'] },
      }),
      data: {
        status: 'under_review',
        submittedById: 42,
        submittedAt: now,
        reviewedById: null,
        reviewedAt: null,
        reviewNote: null,
        version: { increment: 1 },
        businessSnapshot: {
          name: 'Công ty A',
          taxCode: '0401234567',
          address: '12 Đường số 3',
        },
        periodSnapshot: {
          name: 'Báo cáo năm 2026',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
        },
      },
    });
    expect(transaction.reportStatusHistory.create).toHaveBeenCalledWith({
      data: {
        reportId: 303,
        fromStatus: 'draft',
        toStatus: 'under_review',
        changedById: 42,
      },
    });
    expect(transaction.auditLog.create).toHaveBeenCalledOnce();
  });

  it('does not write history or audit after a conditional version miss', async () => {
    const { transaction, repository } = setup();
    transaction.report.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      repository.submitWithAudit({ command, actor, now }),
    ).resolves.toEqual({ status: 'predicate_miss' });
    expect(transaction.reportStatusHistory.create).not.toHaveBeenCalled();
    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });

  it('propagates history failures so the transaction can roll back', async () => {
    const { transaction, repository } = setup();
    transaction.reportStatusHistory.create.mockRejectedValue(
      new Error('history unavailable'),
    );

    await expect(
      repository.submitWithAudit({ command, actor, now }),
    ).rejects.toThrow('history unavailable');
    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });

  it('propagates audit failures after the domain writes', async () => {
    const { transaction, repository } = setup();
    transaction.auditLog.create.mockRejectedValue(
      new Error('audit unavailable'),
    );

    await expect(
      repository.submitWithAudit({ command, actor, now }),
    ).rejects.toThrow('audit unavailable');
  });
});

describe('ReportsRepository report reopen', () => {
  const command = {
    reportId: 303,
    expectedVersion: 7,
    reason: 'Corrected official production figures.',
  } satisfies ReportReopenCommand;
  const actor = { id: 42, role: 'admin' } as const;
  const now = new Date('2026-11-22T18:00:00.000Z');

  function setup() {
    const transaction = {
      report: {
        findUnique: vi.fn().mockResolvedValue({ status: 'approved' }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      reportStatusHistory: { create: vi.fn().mockResolvedValue({}) },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };
    const prisma = {
      report: { findUnique: vi.fn() },
      $transaction: vi.fn(
        async (run: (client: typeof transaction) => Promise<unknown>) =>
          run(transaction),
      ),
    };
    const client = prisma as unknown as PrismaService;
    return {
      prisma,
      transaction,
      repository: new ReportsRepository(client, new AuditLogService(client)),
    };
  }

  it('loads only the approved reopen precondition within admin report scope', async () => {
    const { prisma, repository } = setup();
    prisma.report.findUnique.mockResolvedValue({
      id: 303,
      status: 'approved',
      version: 7,
    });

    await expect(repository.findReopenState(303, actor)).resolves.toEqual({
      id: 303,
      status: 'approved',
      version: 7,
    });
    expect(prisma.report.findUnique).toHaveBeenCalledExactlyOnceWith({
      where: { id: 303, business: { is: { deletedAt: null } } },
      select: { id: true, status: true, version: true },
    });
  });

  it('atomically claims the approved version and writes reasoned history and audit', async () => {
    const { prisma, transaction, repository } = setup();

    await expect(
      repository.reopenWithAudit({ command, actor, now }),
    ).resolves.toEqual({ status: 'applied' });

    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(transaction.report.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: {
        id: 303,
        version: 7,
        status: 'approved',
        business: { is: { deletedAt: null } },
      },
      data: { status: 'draft', version: { increment: 1 } },
    });
    expect(transaction.reportStatusHistory.create).toHaveBeenCalledWith({
      data: {
        reportId: 303,
        fromStatus: 'approved',
        toStatus: 'draft',
        changedById: 42,
        note: command.reason,
      },
    });
    expect(transaction.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'report.reopened',
          entityType: 'report',
          entityId: 303,
          metadata: {
            fromStatus: 'approved',
            reason: command.reason,
          },
        }),
      }),
    );
  });

  it('does not write history or audit after a conditional claim miss', async () => {
    const { transaction, repository } = setup();
    transaction.report.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      repository.reopenWithAudit({ command, actor, now }),
    ).resolves.toEqual({ status: 'predicate_miss' });
    expect(transaction.reportStatusHistory.create).not.toHaveBeenCalled();
    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });

  it('propagates history failures so the transaction can roll back', async () => {
    const { transaction, repository } = setup();
    transaction.reportStatusHistory.create.mockRejectedValue(
      new Error('history unavailable'),
    );

    await expect(
      repository.reopenWithAudit({ command, actor, now }),
    ).rejects.toThrow('history unavailable');
    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });

  it('propagates audit failures after the domain write', async () => {
    const { transaction, repository } = setup();
    transaction.auditLog.create.mockRejectedValue(
      new Error('audit unavailable'),
    );

    await expect(
      repository.reopenWithAudit({ command, actor, now }),
    ).rejects.toThrow('audit unavailable');
  });

  it('retries a serializable transaction conflict once', async () => {
    const { prisma, repository } = setup();
    const serializationConflict = new Prisma.PrismaClientKnownRequestError(
      'Serialization failure',
      { code: 'P2034', clientVersion: 'test' },
    );
    prisma.$transaction.mockRejectedValueOnce(serializationConflict);

    await expect(
      repository.reopenWithAudit({ command, actor, now }),
    ).resolves.toEqual({ status: 'applied' });
    expect(prisma.$transaction).toHaveBeenCalledTimes(2);
  });
});

describe('ReportsRepository report review', () => {
  const command = {
    reportId: 303,
    expectedVersion: 7,
    decision: 'rejected',
    comment: 'Please correct the production figures.',
  } satisfies ReportReviewCommand;
  const actor = { id: 42, role: 'officer' } as const;
  const now = new Date('2026-11-22T18:00:00.000Z');

  function setup() {
    const transaction = {
      report: {
        findUnique: vi.fn().mockResolvedValue({ status: 'under_review' }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      reportStatusHistory: { create: vi.fn().mockResolvedValue({}) },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };
    const prisma = {
      report: { findFirst: vi.fn(), findUnique: vi.fn() },
      $transaction: vi.fn(
        async (run: (client: typeof transaction) => Promise<unknown>) =>
          run(transaction),
      ),
    };
    const client = prisma as unknown as PrismaService;
    return {
      prisma,
      transaction,
      repository: new ReportsRepository(client, new AuditLogService(client)),
    };
  }

  it('scopes data-entry review to a different non-null submitter', async () => {
    const { prisma, repository } = setup();
    prisma.report.findFirst.mockResolvedValue({
      id: 303,
      status: 'under_review',
      version: 7,
      submittedById: 99,
    });

    await expect(
      repository.findReviewState(303, { id: 42, role: 'data_entry' }),
    ).resolves.toMatchObject({ submittedById: 99 });
    expect(prisma.report.findFirst).toHaveBeenCalledWith({
      where: {
        id: 303,
        business: { is: { deletedAt: null } },
        AND: [{ submittedById: { not: null } }, { submittedById: { not: 42 } }],
      },
      select: { id: true, status: true, version: true, submittedById: true },
    });
  });

  it('atomically claims the version and writes decision, metadata, history, and audit', async () => {
    const { transaction, repository } = setup();

    await expect(
      repository.reviewWithAudit({ command, actor, now }),
    ).resolves.toEqual({
      status: 'applied',
    });
    expect(transaction.report.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        id: 303,
        version: 7,
        status: 'under_review',
        business: { is: { deletedAt: null } },
      }),
      data: {
        status: 'rejected',
        version: { increment: 1 },
        reviewedById: 42,
        reviewedAt: now,
        reviewNote: command.comment,
      },
    });
    expect(transaction.reportStatusHistory.create).toHaveBeenCalledWith({
      data: {
        reportId: 303,
        fromStatus: 'under_review',
        toStatus: 'rejected',
        changedById: 42,
        note: command.comment,
      },
    });
    expect(transaction.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'report.rejected' }),
      }),
    );
  });

  it('does not write history or audit after a conditional claim miss', async () => {
    const { transaction, repository } = setup();
    transaction.report.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      repository.reviewWithAudit({ command, actor, now }),
    ).resolves.toEqual({
      status: 'predicate_miss',
    });
    expect(transaction.reportStatusHistory.create).not.toHaveBeenCalled();
    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });
});

describe('ReportsRepository review queue', () => {
  const query: ReportReviewQueueQuery = {
    page: 2,
    limit: 20,
    search: 'BC-2026-quarterly',
    businessId: 14,
    submittedFrom: '2026-11-01T00:00:00.000Z',
    submittedTo: '2026-11-30T23:59:59.999Z',
  };
  const row = {
    id: 12,
    version: 7,
    status: 'under_review',
    submittedAt: new Date('2026-11-08T16:40:00.000Z'),
    businessId: 14,
    businessName: 'Công ty A',
    zoneId: 2,
    zoneName: 'KCN Hòa Khánh',
    periodId: 5,
    periodName: 'Quý IV/2026',
    periodStartDate: new Date('2026-10-01T00:00:00.000Z'),
    cycleType: 'quarterly',
    submittedById: 62,
    submittedByFullName: 'Trần Minh Quân',
  };

  function setup() {
    const prisma = {
      $queryRaw: vi.fn().mockResolvedValue([row]),
      auditLog: { findMany: vi.fn().mockResolvedValue([]) },
    };
    const client = prisma as unknown as PrismaService;
    const repository = new ReportsRepository(
      client,
      new AuditLogService(client),
    ) as unknown as {
      findReviewQueuePage: (
        input: ReportReviewQueueQuery,
        actor: { id: number; role: string },
        skip: number,
        take: number,
      ) => Promise<unknown>;
      countReviewQueue: (
        input: ReportReviewQueueQuery,
        actor: { id: number; role: string },
      ) => Promise<number>;
    };
    return { prisma, repository };
  }

  it('returns lightweight rows and resolves the report creation audit actor', async () => {
    const { prisma, repository } = setup();
    prisma.auditLog.findMany.mockResolvedValue([
      {
        entityId: 12,
        actor: { id: 42, fullName: 'Nguyễn Văn A' },
      },
    ]);

    await expect(
      repository.findReviewQueuePage(query, { id: 42, role: 'admin' }, 20, 20),
    ).resolves.toEqual([
      {
        id: 12,
        version: 7,
        status: 'under_review',
        submittedAt: row.submittedAt,
        business: {
          id: 14,
          name: 'Công ty A',
          zone: { id: 2, name: 'KCN Hòa Khánh' },
        },
        period: {
          id: 5,
          name: 'Quý IV/2026',
          startDate: row.periodStartDate,
          cycleType: 'quarterly',
        },
        createdBy: { id: 42, fullName: 'Nguyễn Văn A' },
        submittedBy: { id: 62, fullName: 'Trần Minh Quân' },
      },
    ]);
    expect(prisma.auditLog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          action: 'report.created',
          entityType: 'report',
          entityId: { in: [12] },
        },
      }),
    );
  });

  it('keeps an unresolved legacy creator nullable and counts with the same queue query', async () => {
    const { prisma, repository } = setup();
    prisma.$queryRaw
      .mockResolvedValueOnce([row])
      .mockResolvedValueOnce([{ count: BigInt(1) }]);

    await expect(
      repository.findReviewQueuePage(
        { page: 1, limit: 20 },
        { id: 42, role: 'data_entry' },
        0,
        20,
      ),
    ).resolves.toMatchObject([{ createdBy: null }]);
    await expect(
      repository.countReviewQueue(
        { page: 1, limit: 20 },
        { id: 42, role: 'data_entry' },
      ),
    ).resolves.toBe(1);
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(2);
  });
});
