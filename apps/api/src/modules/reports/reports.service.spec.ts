import { describe, expect, it, vi } from 'vitest';

import { ErrorCode } from '@shared/errors/error-code.js';

import { REPORT_AUDIT_ACTIONS } from './reports.constants.js';
import { ReportsMapper } from './reports.mapper.js';
import { REPORT_MESSAGES } from './reports.messages.js';
import { ReportsService } from './reports.service.js';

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
        { findOwnSetupBusiness, listSetupPeriods } as never,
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
          cycleTypeId: 6,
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
        { findSetupBusiness, listSetupPeriods } as never,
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
          cycleTypeId: 6,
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
    it('creates a new draft and writes audit record with REPORT_AUDIT_ACTIONS.created', async () => {
      const findOwnSetupBusiness = vi.fn().mockResolvedValue(businessRecord);
      const findEligiblePeriod = vi.fn().mockResolvedValue({ id: 202 });
      const createOrFindDraftWithAudit = vi.fn().mockResolvedValue({
        created: true,
        report: draftReport,
      });

      const service = new ReportsService(
        {
          findOwnSetupBusiness,
          findEligiblePeriod,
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
        expect.objectContaining({
          action: REPORT_AUDIT_ACTIONS.created,
          actorId: 42,
          entityType: 'report',
          metadata: { businessId: 101, periodId: 202 },
        }),
      );
    });

    it('throws AppError FORBIDDEN if business actor attempts to create draft for a different business', async () => {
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
        code: ErrorCode.FORBIDDEN,
        status: 403,
      });
    });

    it('throws AppError PERIOD_NOT_ELIGIBLE when selected period is ineligible', async () => {
      const findSetupBusiness = vi.fn().mockResolvedValue(businessRecord);
      const findEligiblePeriod = vi.fn().mockResolvedValue(null);
      const service = new ReportsService(
        { findSetupBusiness, findEligiblePeriod } as never,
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
      const findEligiblePeriod = vi.fn().mockResolvedValue({ id: 202 });
      const createOrFindDraftWithAudit = vi.fn().mockResolvedValue({
        created: false,
        report: { ...draftReport, status: 'approved' },
      });

      const service = new ReportsService(
        {
          findSetupBusiness,
          findEligiblePeriod,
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
      const findEligiblePeriod = vi.fn().mockResolvedValue({ id: 202 });
      const createOrFindDraftWithAudit = vi.fn().mockResolvedValue({
        created: false,
        report: { ...draftReport, status: 'rejected' },
      });

      const service = new ReportsService(
        {
          findSetupBusiness,
          findEligiblePeriod,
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
