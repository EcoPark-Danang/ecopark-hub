import { describe, expect, it, vi } from 'vitest';

import type {
  BusinessReportHistoryQuery,
  ReportDetail,
  ReportReviewQueueQuery,
} from '@ecopark-hub/api-contract';

import { ErrorCode } from '@shared/errors/error-code.js';

import type { ReportReopenCommand } from './dto/report-reopen.dto.js';
import type { ReportReviewCommand } from './dto/report-review.dto.js';
import type { ReportStepCommand } from './dto/report-step-command.dto.js';
import type { ReportSubmitCommand } from './dto/report-submit.dto.js';
import { REPORT_AUDIT_ACTIONS } from './reports.constants.js';
import { ReportsMapper } from './reports.mapper.js';
import { REPORT_MESSAGES } from './reports.messages.js';
import type { ReportStepMutationRecord } from './reports.repository.js';
import { ReportsService, ReportsStepsService } from './reports.service.js';

const noReportedCycles = () => vi.fn().mockResolvedValue([]);

describe('ReportsService', () => {
  const mapper = new ReportsMapper();

  const businessRecord = {
    id: 101,
    name: 'Công ty Ecopark A',
    taxCode: '0401234567',
    reportCycleTypeId: 6,
  };

  const periodRecord = {
    id: 202,
    name: 'Báo cáo năm 2026',
    startDate: new Date('2026-01-01T00:00:00.000Z'),
    endDate: new Date('2026-12-31T00:00:00.000Z'),
    archivedAt: null,
    submissionDeadline: new Date('2026-12-31T23:59:59.000Z'),
    cycleType: { code: 'annual' },
    reports: [],
  };

  const draftReport = {
    id: 303,
    status: 'draft' as const,
    version: 1,
    stepProgress: [
      { stepKey: 'general_production' as const, status: 'draft' as const },
      {
        stepKey: 'environment_eco_industrial' as const,
        status: 'draft' as const,
      },
      { stepKey: 'wastewater_reuse' as const, status: 'draft' as const },
      { stepKey: 'solid_waste' as const, status: 'draft' as const },
      { stepKey: 'byproduct_exchange' as const, status: 'draft' as const },
      { stepKey: 'emissions' as const, status: 'draft' as const },
    ],
  };

  describe('reopenReport', () => {
    const command: ReportReopenCommand = {
      reportId: 303,
      expectedVersion: 7,
      reason: 'Corrected official production figures.',
    };
    const admin = { id: 42, role: 'admin' } as const;
    const approvedState = { id: 303, status: 'approved', version: 7 };

    it('returns NOT_FOUND when the report does not exist', async () => {
      const findReopenState = vi.fn().mockResolvedValue(null);
      const reopenWithAudit = vi.fn();
      const service = new ReportsService(
        { findReopenState, reopenWithAudit } as never,
        mapper,
      );

      await expect(service.reopenReport(command, admin)).rejects.toMatchObject({
        code: 'NOT_FOUND',
        status: 404,
      });
      expect(reopenWithAudit).not.toHaveBeenCalled();
    });

    it('returns FORBIDDEN when report scope is not authorized', async () => {
      const findReopenState = vi.fn().mockResolvedValue('forbidden');
      const reopenWithAudit = vi.fn();
      const service = new ReportsService(
        { findReopenState, reopenWithAudit } as never,
        mapper,
      );

      await expect(service.reopenReport(command, admin)).rejects.toMatchObject({
        code: 'FORBIDDEN',
        status: 403,
      });
      expect(reopenWithAudit).not.toHaveBeenCalled();
    });

    it('returns REPORT_STATUS_INVALID for a non-approved report', async () => {
      const findReopenState = vi.fn().mockResolvedValue({
        ...approvedState,
        status: 'under_review',
      });
      const reopenWithAudit = vi.fn();
      const service = new ReportsService(
        { findReopenState, reopenWithAudit } as never,
        mapper,
      );

      await expect(service.reopenReport(command, admin)).rejects.toMatchObject({
        code: 'REPORT_STATUS_INVALID',
        status: 409,
      });
      expect(reopenWithAudit).not.toHaveBeenCalled();
    });

    it('returns REPORT_EDIT_CONFLICT for a stale version', async () => {
      const findReopenState = vi.fn().mockResolvedValue({
        ...approvedState,
        version: 8,
      });
      const reopenWithAudit = vi.fn();
      const service = new ReportsService(
        { findReopenState, reopenWithAudit } as never,
        mapper,
      );

      await expect(service.reopenReport(command, admin)).rejects.toMatchObject({
        code: 'REPORT_EDIT_CONFLICT',
        status: 412,
        details: { currentVersion: 8 },
      });
      expect(reopenWithAudit).not.toHaveBeenCalled();
    });

    it('rechecks and reports the current version when the conditional claim misses', async () => {
      const findReopenState = vi
        .fn()
        .mockResolvedValueOnce(approvedState)
        .mockResolvedValueOnce({ ...approvedState, version: 8 });
      const reopenWithAudit = vi
        .fn()
        .mockResolvedValue({ status: 'predicate_miss' });
      const service = new ReportsService(
        { findReopenState, reopenWithAudit } as never,
        mapper,
      );

      await expect(service.reopenReport(command, admin)).rejects.toMatchObject({
        code: 'REPORT_EDIT_CONFLICT',
        details: { currentVersion: 8 },
      });
      expect(findReopenState).toHaveBeenCalledTimes(2);
    });

    it('returns updated detail after an applied reopen', async () => {
      const findReopenState = vi.fn().mockResolvedValue(approvedState);
      const reopenWithAudit = vi.fn().mockResolvedValue({ status: 'applied' });
      const service = new ReportsService(
        { findReopenState, reopenWithAudit } as never,
        mapper,
      );
      const detail = { id: 303, status: 'draft', version: 8 } as never;
      vi.spyOn(service, 'getDetail').mockResolvedValue(detail);

      await expect(service.reopenReport(command, admin)).resolves.toBe(detail);
      expect(reopenWithAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          command,
          actor: admin,
          now: expect.any(Date),
        }),
      );
      expect(service.getDetail).toHaveBeenCalledWith(303, admin);
    });
  });

  describe('reviewReport', () => {
    const command: ReportReviewCommand = {
      reportId: 303,
      expectedVersion: 7,
      decision: 'approved',
    };
    const underReview = {
      id: 303,
      status: 'under_review' as const,
      version: 7,
      submittedById: 99,
    };

    it.each([
      { id: 42, role: 'business' },
      { id: 42, role: 'viewer' },
    ])('forbids non-reviewer role %#', async (actor) => {
      const findReviewState = vi.fn();
      const service = new ReportsService({ findReviewState } as never, mapper);

      await expect(service.reviewReport(command, actor)).rejects.toMatchObject({
        code: 'FORBIDDEN',
        status: 403,
      });
      expect(findReviewState).not.toHaveBeenCalled();
    });

    it('forbids a data-entry actor from reviewing their own submission', async () => {
      const findReviewState = vi.fn().mockResolvedValue('forbidden');
      const reviewWithAudit = vi.fn();
      const service = new ReportsService(
        { findReviewState, reviewWithAudit } as never,
        mapper,
      );

      await expect(
        service.reviewReport(command, { id: 99, role: 'data_entry' }),
      ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
      expect(reviewWithAudit).not.toHaveBeenCalled();
    });

    it('rejects a report that is not under review', async () => {
      const findReviewState = vi
        .fn()
        .mockResolvedValue({ ...underReview, status: 'approved' });
      const reviewWithAudit = vi.fn();
      const service = new ReportsService(
        { findReviewState, reviewWithAudit } as never,
        mapper,
      );

      await expect(
        service.reviewReport(command, { id: 42, role: 'admin' }),
      ).rejects.toMatchObject({ code: 'REPORT_STATUS_INVALID', status: 409 });
      expect(reviewWithAudit).not.toHaveBeenCalled();
    });

    it('returns updated detail after an applied review', async () => {
      const findReviewState = vi.fn().mockResolvedValue(underReview);
      const reviewWithAudit = vi.fn().mockResolvedValue({ status: 'applied' });
      const service = new ReportsService(
        { findReviewState, reviewWithAudit } as never,
        mapper,
      );
      const detail = { id: 303, status: 'approved', version: 8 } as never;
      vi.spyOn(service, 'getDetail').mockResolvedValue(detail);

      await expect(
        service.reviewReport(command, { id: 42, role: 'officer' }),
      ).resolves.toBe(detail);
      expect(reviewWithAudit).toHaveBeenCalledWith(
        expect.objectContaining({
          command,
          actor: { id: 42, role: 'officer' },
          now: expect.any(Date),
        }),
      );
    });
  });

  describe('submitReport', () => {
    it('rejects a report with incomplete steps before writing', async () => {
      const findSubmitState = vi.fn().mockResolvedValue({
        id: 303,
        status: 'draft',
        version: 4,
        period: {
          startDate: new Date('2026-01-01T00:00:00.000Z'),
          submissionDeadline: new Date('2026-12-31T23:59:59.000Z'),
          archivedAt: null,
        },
        stepProgress: [
          { stepKey: 'general_production', status: 'completed' },
          { stepKey: 'environment_eco_industrial', status: 'draft' },
          { stepKey: 'wastewater_reuse', status: 'completed' },
          { stepKey: 'solid_waste', status: 'completed' },
          { stepKey: 'byproduct_exchange', status: 'completed' },
          { stepKey: 'emissions', status: 'completed' },
        ],
      });
      const submitWithAudit = vi.fn();
      const command: ReportSubmitCommand = {
        reportId: 303,
        expectedVersion: 4,
        confirmation: true,
      };
      const service = new ReportsService(
        { findSubmitState, submitWithAudit } as never,
        mapper,
      );

      await expect(
        service.submitReport(command, { id: 42, role: 'officer' }),
      ).rejects.toMatchObject({
        code: 'REPORT_NOT_READY',
        details: {
          issues: [
            {
              path: 'steps.environment-eco-industrial',
              message: 'Bước này chưa hoàn thành.',
            },
          ],
        },
      });
      expect(submitWithAudit).not.toHaveBeenCalled();
    });
  });

  describe('getSetup', () => {
    it('returns a list of businesses with empty periods for officer when businessId is omitted', async () => {
      const listSetupBusinesses = vi.fn().mockResolvedValue([
        { id: 101, name: 'Công ty A', taxCode: '0401234567' },
        { id: 102, name: 'Công ty B', taxCode: '0409999999' },
      ]);
      const service = new ReportsService(
        { listSetupBusinesses } as never,
        mapper,
      );

      const result = await service.getSetup({}, { id: 1, role: 'officer' });

      expect(listSetupBusinesses).toHaveBeenCalledTimes(1);
      expect(result.businesses).toHaveLength(2);
      expect(result.periods).toEqual([]);
    });

    it('returns own business and eligible periods for business actor', async () => {
      const findOwnSetupBusiness = vi.fn().mockResolvedValue(businessRecord);
      const listSetupPeriods = vi.fn().mockResolvedValue([periodRecord]);
      const service = new ReportsService(
        {
          findOwnSetupBusiness,
          listSetupPeriods,
          findReportedCyclesByYear: noReportedCycles(),
        } as never,
        mapper,
      );

      const result = await service.getSetup(
        { businessId: 999 },
        { id: 42, role: 'business' },
      );

      expect(findOwnSetupBusiness).toHaveBeenCalledWith(42);
      expect(listSetupPeriods).toHaveBeenCalledWith(
        expect.objectContaining({
          businessId: 101,
          cycleScope: {
            OR: [
              { cycleType: { is: { code: 'supplementary' } } },
              { cycleTypeId: 6 },
            ],
          },
          includeClosed: false,
        }),
      );
      expect(result.businesses).toHaveLength(1);
      expect(result.businesses[0]?.id).toBe(101);
      expect(result.periods).toHaveLength(1);
    });

    it('returns selected business and periods including closed for officer actor', async () => {
      const findSetupBusiness = vi.fn().mockResolvedValue(businessRecord);
      const listSetupPeriods = vi.fn().mockResolvedValue([periodRecord]);
      const service = new ReportsService(
        {
          findSetupBusiness,
          listSetupPeriods,
          findReportedCyclesByYear: noReportedCycles(),
        } as never,
        mapper,
      );

      const result = await service.getSetup(
        { businessId: 101 },
        { id: 1, role: 'officer' },
      );

      expect(findSetupBusiness).toHaveBeenCalledWith(101);
      expect(listSetupPeriods).toHaveBeenCalledWith(
        expect.objectContaining({
          businessId: 101,
          cycleScope: {
            OR: [
              { cycleType: { is: { code: 'supplementary' } } },
              { cycleTypeId: 6 },
            ],
          },
          includeClosed: true,
        }),
      );
      expect(result.businesses).toHaveLength(1);
      expect(result.periods).toHaveLength(1);
    });

    it('throws AppError NOT_FOUND when business is missing', async () => {
      const findSetupBusiness = vi.fn().mockResolvedValue(null);
      const service = new ReportsService(
        { findSetupBusiness } as never,
        mapper,
      );

      await expect(
        service.getSetup({ businessId: 999 }, { id: 1, role: 'officer' }),
      ).rejects.toMatchObject({
        code: ErrorCode.NOT_FOUND,
        message: REPORT_MESSAGES.businessNotFound,
        status: 404,
      });
    });

    it('throws AppError FORBIDDEN when actor role is unauthorized', async () => {
      const service = new ReportsService({} as never, mapper);

      await expect(
        service.getSetup({}, { id: 1, role: 'viewer' }),
      ).rejects.toMatchObject({
        code: ErrorCode.FORBIDDEN,
        status: 403,
      });
    });
  });

  describe('createOrResumeDraft', () => {
    it('derives the business for a business actor when businessId is omitted', async () => {
      const findOwnSetupBusiness = vi.fn().mockResolvedValue(businessRecord);
      const createOrFindDraftWithAudit = vi.fn().mockResolvedValue({
        created: true,
        report: draftReport,
      });
      const service = new ReportsService(
        { findOwnSetupBusiness, createOrFindDraftWithAudit } as never,
        mapper,
      );

      await service.createOrResumeDraft(
        { periodId: 202 },
        { id: 42, role: 'business' },
      );

      expect(findOwnSetupBusiness).toHaveBeenCalledWith(42);
      expect(createOrFindDraftWithAudit).toHaveBeenCalledWith(
        { businessId: 101, periodId: 202 },
        expect.any(Object),
        expect.any(Object),
      );
    });

    it('rejects a legacy business ID that differs from the actor business', async () => {
      const findOwnSetupBusiness = vi
        .fn()
        .mockResolvedValue({ ...businessRecord, id: 101 });
      const createOrFindDraftWithAudit = vi.fn();
      const logger = { warn: vi.fn() };
      const service = new ReportsService(
        { findOwnSetupBusiness, createOrFindDraftWithAudit } as never,
        mapper,
        logger as never,
      );

      await expect(
        service.createOrResumeDraft(
          { businessId: 999, periodId: 202 },
          { id: 42, role: 'business' },
        ),
      ).rejects.toMatchObject({
        code: ErrorCode.REPORT_BUSINESS_CONTEXT_MISMATCH,
        status: 409,
      });
      expect(createOrFindDraftWithAudit).not.toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 42,
          actorBusinessId: 101,
          inputBusinessId: 999,
          periodId: 202,
        }),
        'report.business_context_mismatch',
      );
    });

    it('rejects a staff draft request without businessId', async () => {
      const findSetupBusiness = vi.fn();
      const createOrFindDraftWithAudit = vi.fn();
      const service = new ReportsService(
        { findSetupBusiness, createOrFindDraftWithAudit } as never,
        mapper,
      );

      await expect(
        service.createOrResumeDraft(
          { periodId: 202 },
          { id: 1, role: 'officer' },
        ),
      ).rejects.toMatchObject({
        code: ErrorCode.VALIDATION_ERROR,
        status: 400,
      });
      expect(findSetupBusiness).not.toHaveBeenCalled();
      expect(createOrFindDraftWithAudit).not.toHaveBeenCalled();
    });

    it('creates a new draft and writes audit record with REPORT_AUDIT_ACTIONS.created', async () => {
      const findOwnSetupBusiness = vi.fn().mockResolvedValue(businessRecord);
      const createOrFindDraftWithAudit = vi.fn().mockResolvedValue({
        created: true,
        report: draftReport,
      });

      const service = new ReportsService(
        {
          findOwnSetupBusiness,
          createOrFindDraftWithAudit,
        } as never,
        mapper,
      );

      const result = await service.createOrResumeDraft(
        { businessId: 101, periodId: 202 },
        { id: 42, role: 'business' },
      );

      expect(result.created).toBe(true);
      expect(result.summary.id).toBe(303);
      expect(result.summary.status).toBe('draft');
      expect(createOrFindDraftWithAudit).toHaveBeenCalledWith(
        { businessId: 101, periodId: 202 },
        {
          includeClosed: false,
          now: expect.any(Date),
          calendarDate: expect.any(Date),
        },
        expect.objectContaining({
          action: REPORT_AUDIT_ACTIONS.created,
          actorId: 42,
          entityType: 'report',
          metadata: { businessId: 101, periodId: 202 },
        }),
      );
    });

    it('throws a context mismatch if business actor attempts to create draft for a different business', async () => {
      const findOwnSetupBusiness = vi
        .fn()
        .mockResolvedValue({ ...businessRecord, id: 101 });
      const service = new ReportsService(
        { findOwnSetupBusiness } as never,
        mapper,
      );

      await expect(
        service.createOrResumeDraft(
          { businessId: 999, periodId: 202 },
          { id: 42, role: 'business' },
        ),
      ).rejects.toMatchObject({
        code: ErrorCode.REPORT_BUSINESS_CONTEXT_MISMATCH,
        status: 409,
      });
    });

    it('throws AppError PERIOD_NOT_ELIGIBLE when selected period is ineligible', async () => {
      const findSetupBusiness = vi.fn().mockResolvedValue(businessRecord);
      const createOrFindDraftWithAudit = vi.fn().mockResolvedValue(null);
      const service = new ReportsService(
        {
          findSetupBusiness,
          createOrFindDraftWithAudit,
        } as never,
        mapper,
      );

      await expect(
        service.createOrResumeDraft(
          { businessId: 101, periodId: 202 },
          { id: 1, role: 'officer' },
        ),
      ).rejects.toMatchObject({
        code: ErrorCode.PERIOD_NOT_ELIGIBLE,
        status: 409,
      });
    });

    it('throws AppError REPORT_IMMUTABLE when existing report is in immutable status', async () => {
      const findSetupBusiness = vi.fn().mockResolvedValue(businessRecord);
      const createOrFindDraftWithAudit = vi.fn().mockResolvedValue({
        created: false,
        report: { ...draftReport, status: 'approved' },
      });

      const service = new ReportsService(
        {
          findSetupBusiness,
          createOrFindDraftWithAudit,
        } as never,
        mapper,
      );

      await expect(
        service.createOrResumeDraft(
          { businessId: 101, periodId: 202 },
          { id: 1, role: 'officer' },
        ),
      ).rejects.toMatchObject({
        code: ErrorCode.REPORT_IMMUTABLE,
        status: 409,
      });
    });

    it('resumes draft report when existing report status is draft or rejected', async () => {
      const findSetupBusiness = vi.fn().mockResolvedValue(businessRecord);
      const createOrFindDraftWithAudit = vi.fn().mockResolvedValue({
        created: false,
        report: { ...draftReport, status: 'rejected' },
      });

      const service = new ReportsService(
        {
          findSetupBusiness,
          createOrFindDraftWithAudit,
        } as never,
        mapper,
      );

      const result = await service.createOrResumeDraft(
        { businessId: 101, periodId: 202 },
        { id: 1, role: 'officer' },
      );

      expect(result.created).toBe(false);
      expect(result.summary.status).toBe('rejected');
    });
  });
});

describe('ReportsService review queue', () => {
  const query: ReportReviewQueueQuery = {
    page: 2,
    limit: 20,
    search: 'Công ty A',
    businessId: 14,
    submittedFrom: '2026-11-01T00:00:00.000Z',
    submittedTo: '2026-11-30T23:59:59.999Z',
  };
  const record = {
    id: 12,
    version: 7,
    status: 'under_review' as const,
    submittedAt: new Date('2026-11-08T16:40:00.000Z'),
    business: {
      id: 14,
      name: 'Công ty A',
      zone: { id: 2, name: 'KCN Hòa Khánh' },
    },
    period: {
      id: 5,
      name: 'Quý IV/2026',
      startDate: new Date('2026-10-01T00:00:00.000Z'),
      cycleType: 'quarterly',
    },
    createdBy: { id: 42, fullName: 'Nguyễn Văn A' },
    submittedBy: { id: 62, fullName: 'Trần Minh Quân' },
  };

  function setup() {
    const findReviewQueuePage = vi.fn().mockResolvedValue([record]);
    const countReviewQueue = vi.fn().mockResolvedValue(1);
    const service = new ReportsService(
      { findReviewQueuePage, countReviewQueue } as never,
      new ReportsMapper(),
    ) as unknown as ReportsService & {
      listReviewQueue: (
        input: ReportReviewQueueQuery,
        actor: { id: number; role: string },
      ) => Promise<unknown>;
    };
    return { findReviewQueuePage, countReviewQueue, service };
  }

  it.each(['admin', 'officer', 'data_entry'])(
    'returns a mapped queue for %s with offset metadata',
    async (role) => {
      const { findReviewQueuePage, countReviewQueue, service } = setup();
      const actor = { id: 42, role };

      await expect(service.listReviewQueue(query, actor)).resolves.toEqual({
        items: [
          {
            id: 12,
            business: {
              id: 14,
              name: 'Công ty A',
              zone: { id: 2, name: 'KCN Hòa Khánh' },
            },
            period: { id: 5, name: 'Quý IV/2026' },
            createdBy: { id: 42, fullName: 'Nguyễn Văn A' },
            submittedBy: { id: 62, fullName: 'Trần Minh Quân' },
            submittedAt: '2026-11-08T16:40:00.000Z',
            status: 'under_review',
            version: 7,
          },
        ],
        pagination: {
          type: 'offset',
          page: 2,
          limit: 20,
          total: 1,
          totalPages: 1,
        },
      });
      expect(findReviewQueuePage).toHaveBeenCalledWith(query, actor, 20, 20);
      expect(countReviewQueue).toHaveBeenCalledWith(query, actor);
    },
  );

  it.each(['business', 'viewer'])(
    'forbids %s before repository access',
    async (role) => {
      const { findReviewQueuePage, countReviewQueue, service } = setup();

      await expect(
        service.listReviewQueue(query, { id: 42, role }),
      ).rejects.toMatchObject({ code: ErrorCode.FORBIDDEN, status: 403 });
      expect(findReviewQueuePage).not.toHaveBeenCalled();
      expect(countReviewQueue).not.toHaveBeenCalled();
    },
  );
});

describe('ReportsService history list', () => {
  it('returns creator-scoped history items with offset pagination', async () => {
    const item = {
      id: 12,
      business: { id: 14, name: 'Công ty A' },
      period: { id: 5, name: 'Quý IV/2026' },
      submissionNumber: 2,
      createdBy: { id: 42, fullName: 'Creator' },
      submittedAt: null,
      status: 'draft' as const,
      review: null,
      newCommentCount: 0,
    };
    const findHistoryPage = vi.fn().mockResolvedValue({
      items: [item],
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
    const service = new ReportsService(
      { findHistoryPage } as never,
      {} as never,
    );

    await expect(
      service.listHistory({ page: 1, limit: 20 }, { id: 42, role: 'business' }),
    ).resolves.toEqual({
      data: { items: [item], counts: expect.any(Object) },
      pagination: {
        type: 'offset',
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
      },
    });
    expect(findHistoryPage).toHaveBeenCalledWith(
      { page: 1, limit: 20 },
      { id: 42, role: 'business' },
    );
  });

  it.each(['admin', 'viewer'])(
    'forbids %s from creator history',
    async (role) => {
      const service = new ReportsService({} as never, {} as never);

      await expect(
        service.listHistory({ page: 1, limit: 20 }, { id: 42, role }),
      ).rejects.toMatchObject({ code: ErrorCode.FORBIDDEN, status: 403 });
    },
  );
});

describe('ReportsService business-scoped report history', () => {
  const query = { page: 1, limit: 20 } satisfies BusinessReportHistoryQuery;

  it('returns all business-scoped history with offset pagination', async () => {
    const result = {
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
    };
    const findBusinessHistoryPage = vi.fn().mockResolvedValue(result);
    const service = new ReportsService(
      { findBusinessHistoryPage } as never,
      {} as never,
    );

    await expect(
      service.listBusinessHistory(query, 101, { id: 42, role: 'viewer' }),
    ).resolves.toEqual({
      data: { items: [], counts: result.counts },
      pagination: {
        type: 'offset',
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      },
    });
    expect(findBusinessHistoryPage).toHaveBeenCalledWith(query, 101);
  });

  it('maps a missing or deleted business to NOT_FOUND before report access', async () => {
    const findBusinessHistoryPage = vi.fn().mockResolvedValue(null);
    const service = new ReportsService(
      { findBusinessHistoryPage } as never,
      {} as never,
    );

    await expect(
      service.listBusinessHistory(query, 999, { id: 42, role: 'admin' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 });
  });

  it.each(['business', 'data_entry'])(
    'forbids %s from business-scoped history',
    async (role) => {
      const findBusinessHistoryPage = vi.fn();
      const service = new ReportsService(
        { findBusinessHistoryPage } as never,
        {} as never,
      );

      await expect(
        service.listBusinessHistory(query, 101, { id: 42, role }),
      ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
      expect(findBusinessHistoryPage).not.toHaveBeenCalled();
    },
  );
});

describe('ReportsStepsService', () => {
  const business = { id: 42, role: 'business' };
  const command = {
    reportId: 303,
    stepKey: 'general-production',
    expectedVersion: 1,
    data: { contactName: 'Test' },
  } satisfies ReportStepCommand;
  const report = {
    id: 303,
    status: 'draft',
    version: 1,
    period: {
      startDate: new Date('2020-01-01T00:00:00.000Z'),
      submissionDeadline: new Date('2099-01-01T00:00:00.000Z'),
      archivedAt: null,
    },
    // Deliberately unordered to exercise registry order instead of row order.
    stepProgress: [
      { stepKey: 'emissions', status: 'draft' },
      { stepKey: 'general_production', status: 'draft' },
      { stepKey: 'environment_eco_industrial', status: 'draft' },
      { stepKey: 'wastewater_reuse', status: 'draft' },
      { stepKey: 'solid_waste', status: 'draft' },
      { stepKey: 'byproduct_exchange', status: 'draft' },
    ],
  } satisfies ReportStepMutationRecord;

  const detail: ReportDetail = {
    id: 303,
    businessId: 101,
    periodId: 202,
    status: 'draft',
    version: 2,
    currentStep: 'general-production',
    completedSteps: [],
    progress: {
      'general-production': {
        status: 'draft',
        completedAt: null,
        completedById: null,
      },
      'environment-eco-industrial': {
        status: 'draft',
        completedAt: null,
        completedById: null,
      },
      'wastewater-reuse': {
        status: 'draft',
        completedAt: null,
        completedById: null,
      },
      'solid-waste': {
        status: 'draft',
        completedAt: null,
        completedById: null,
      },
      'byproduct-exchange': {
        status: 'draft',
        completedAt: null,
        completedById: null,
      },
      emissions: { status: 'draft', completedAt: null, completedById: null },
    },
    sections: {
      'general-production': command.data,
      'environment-eco-industrial': null,
      'wastewater-reuse': null,
      'solid-waste': null,
      'byproduct-exchange': null,
      emissions: null,
    },
    businessSnapshot: null,
    periodSnapshot: null,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-02T00:00:00.000Z',
    submittedAt: null,
    reviewedAt: null,
  };

  function setup(
    state: ReportStepMutationRecord | 'forbidden' | null = report,
  ) {
    const repository = {
      findStepMutationState: vi.fn().mockResolvedValue(state),
      applyStepMutation: vi.fn().mockResolvedValue({ status: 'applied' }),
    };
    const handoff = {
      getDetail: vi.fn().mockResolvedValue(detail),
      writeStep: vi.fn(),
    };
    return {
      ...repository,
      ...handoff,
      service: new ReportsStepsService(repository, handoff),
    };
  }

  const completedFirst = {
    ...report,
    stepProgress: report.stepProgress.map((step) =>
      step.stepKey === 'general_production'
        ? { ...step, status: 'completed' as const }
        : step,
    ),
  };

  it('gates a linked business draft write before loading the shared detail', async () => {
    const { service, findStepMutationState, applyStepMutation, getDetail } =
      setup();
    let finishWrite!: (value: { status: 'applied' }) => void;
    const pendingWrite = new Promise<{ status: 'applied' }>((resolve) => {
      finishWrite = resolve;
    });
    applyStepMutation.mockReturnValue(pendingWrite);

    const result = service.saveStepDraft(command, business);

    await vi.waitFor(() => expect(applyStepMutation).toHaveBeenCalledOnce());
    expect(findStepMutationState).toHaveBeenCalledExactlyOnceWith(
      303,
      business,
    );
    expect(applyStepMutation).toHaveBeenCalledExactlyOnceWith(
      { actor: business, command, operation: 'saveDraft' },
      expect.any(Date),
    );
    expect(getDetail).not.toHaveBeenCalled();
    finishWrite({ status: 'applied' });
    await expect(result).resolves.toBe(detail);
    expect(getDetail).toHaveBeenCalledExactlyOnceWith(303, business);
  });

  describe.each(['saveStepDraft', 'completeStep'] as const)(
    '%s',
    (operation) => {
      it.each(['data_entry', 'officer'])(
        'allows %s to edit a rejected report for a past period',
        async (role) => {
          const { service, applyStepMutation } = setup({
            ...report,
            status: 'rejected',
            period: {
              ...report.period,
              submissionDeadline: new Date('2020-12-31T00:00:00.000Z'),
            },
          });

          await expect(
            service[operation](command, { id: 7, role }),
          ).resolves.toBe(detail);
          expect(applyStepMutation).toHaveBeenCalledOnce();
        },
      );

      it('rejects roles outside step mutation scope before lookup', async () => {
        const { service, findStepMutationState, applyStepMutation } = setup();

        await expect(
          service[operation](command, { id: 7, role: 'admin' }),
        ).rejects.toMatchObject({
          code: ErrorCode.FORBIDDEN,
        });
        expect(findStepMutationState).not.toHaveBeenCalled();
        expect(applyStepMutation).not.toHaveBeenCalled();
      });

      it('returns FORBIDDEN for an unlinked business report', async () => {
        const { service, applyStepMutation, getDetail } = setup('forbidden');

        await expect(
          service[operation](command, business),
        ).rejects.toMatchObject({
          code: ErrorCode.FORBIDDEN,
          details: undefined,
        });
        expect(applyStepMutation).not.toHaveBeenCalled();
        expect(getDetail).not.toHaveBeenCalled();
      });

      it('returns NOT_FOUND for a missing report', async () => {
        const { service, applyStepMutation } = setup(null);

        await expect(
          service[operation](command, business),
        ).rejects.toMatchObject({
          code: ErrorCode.NOT_FOUND,
        });
        expect(applyStepMutation).not.toHaveBeenCalled();
      });

      it.each(['under_review', 'approved', 'overdue'] as const)(
        'rejects a report in %s status',
        async (status) => {
          const { service, applyStepMutation } = setup({ ...report, status });

          await expect(
            service[operation](command, business),
          ).rejects.toMatchObject({
            code: ErrorCode.REPORT_IMMUTABLE,
          });
          expect(applyStepMutation).not.toHaveBeenCalled();
        },
      );

      it('rejects skipped steps even after an earlier step is completed', async () => {
        const { service, applyStepMutation } = setup(completedFirst);

        await expect(
          service[operation](
            { ...command, stepKey: 'wastewater-reuse' },
            business,
          ),
        ).rejects.toMatchObject({
          code: ErrorCode.STEP_ORDER_CONFLICT,
        });
        expect(applyStepMutation).not.toHaveBeenCalled();
      });

      it('returns only the current version for an authorized stale request before writing', async () => {
        const { service, applyStepMutation, getDetail } = setup({
          ...report,
          version: 8,
        });

        await expect(
          service[operation](command, business),
        ).rejects.toMatchObject({
          code: ErrorCode.REPORT_EDIT_CONFLICT,
          status: 412,
          details: { currentVersion: 8 },
        });
        expect(applyStepMutation).not.toHaveBeenCalled();
        expect(getDetail).not.toHaveBeenCalled();
      });

      it('uses the current version when a concurrent writer wins after preflight', async () => {
        const { service, applyStepMutation, findStepMutationState, getDetail } =
          setup();
        applyStepMutation.mockResolvedValue({ status: 'predicate_miss' });
        findStepMutationState
          .mockResolvedValueOnce(report)
          .mockResolvedValueOnce({ ...report, version: 2 });

        await expect(
          service[operation](command, business),
        ).rejects.toMatchObject({
          code: ErrorCode.REPORT_EDIT_CONFLICT,
          details: { currentVersion: 2 },
        });
        expect(applyStepMutation).toHaveBeenCalledOnce();
        expect(getDetail).not.toHaveBeenCalled();
      });

      it('returns a generic conflict when the claim misses without a version change', async () => {
        const { service, applyStepMutation, findStepMutationState } = setup();
        applyStepMutation.mockResolvedValue({ status: 'predicate_miss' });
        findStepMutationState
          .mockResolvedValueOnce(report)
          .mockResolvedValueOnce(report);

        await expect(
          service[operation](command, business),
        ).rejects.toMatchObject({
          code: ErrorCode.CONFLICT,
          status: 409,
          details: undefined,
        });
      });

      it('does not disclose a version if business scope changed after preflight', async () => {
        const { service, applyStepMutation, findStepMutationState, getDetail } =
          setup();
        applyStepMutation.mockResolvedValue({ status: 'predicate_miss' });
        findStepMutationState
          .mockResolvedValueOnce(report)
          .mockResolvedValueOnce('forbidden');

        await expect(
          service[operation](command, business),
        ).rejects.toMatchObject({
          code: ErrorCode.FORBIDDEN,
          details: undefined,
        });
        expect(getDetail).not.toHaveBeenCalled();
      });

      it('rejects an expired business period before the report is marked overdue', async () => {
        const { service, applyStepMutation } = setup({
          ...report,
          period: {
            ...report.period,
            submissionDeadline: new Date('2020-12-31T00:00:00.000Z'),
          },
        });

        await expect(
          service[operation](command, business),
        ).rejects.toMatchObject({
          code: ErrorCode.PERIOD_NOT_ELIGIBLE,
        });
        expect(applyStepMutation).not.toHaveBeenCalled();
      });

      it('rejects an archived period for staff', async () => {
        const { service, applyStepMutation } = setup({
          ...report,
          period: {
            ...report.period,
            archivedAt: new Date('2021-01-01T00:00:00.000Z'),
          },
        });

        await expect(
          service[operation](command, { id: 7, role: 'officer' }),
        ).rejects.toMatchObject({ code: ErrorCode.PERIOD_NOT_ELIGIBLE });
        expect(applyStepMutation).not.toHaveBeenCalled();
      });

      it('returns immutable if the report changes status during a version claim', async () => {
        const { service, applyStepMutation, findStepMutationState } = setup();
        applyStepMutation.mockResolvedValue({ status: 'predicate_miss' });
        findStepMutationState
          .mockResolvedValueOnce(report)
          .mockResolvedValueOnce({ ...report, status: 'approved', version: 2 });

        await expect(
          service[operation](command, business),
        ).rejects.toMatchObject({
          code: ErrorCode.REPORT_IMMUTABLE,
          details: undefined,
        });
      });
    },
  );

  it('rejects a draft save on an already completed step', async () => {
    const { service, applyStepMutation } = setup(completedFirst);

    await expect(
      service.saveStepDraft(command, business),
    ).rejects.toMatchObject({
      code: ErrorCode.STEP_ALREADY_COMPLETED,
    });
    expect(applyStepMutation).not.toHaveBeenCalled();
  });

  it('allows complete to revisit a completed step', async () => {
    const { service, applyStepMutation } = setup(completedFirst);

    await expect(service.completeStep(command, business)).resolves.toBe(detail);
    expect(applyStepMutation).toHaveBeenCalledExactlyOnceWith(
      { actor: business, command, operation: 'complete' },
      expect.any(Date),
    );
  });

  it('allows the first incomplete step after a completed step', async () => {
    const { service } = setup(completedFirst);

    await expect(
      service.saveStepDraft(
        { ...command, stepKey: 'environment-eco-industrial' },
        business,
      ),
    ).resolves.toBe(detail);
  });

  it('allows complete to revisit the last step when all steps are completed', async () => {
    const { service } = setup({
      ...report,
      stepProgress: report.stepProgress.map((step) => ({
        ...step,
        status: 'completed',
      })),
    });

    await expect(
      service.completeStep({ ...command, stepKey: 'emissions' }, business),
    ).resolves.toBe(detail);
  });
});
