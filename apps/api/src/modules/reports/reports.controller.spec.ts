import { HttpStatus } from '@nestjs/common';

import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import { isEnveloped } from '@shared/dto/api-response.js';

import { ReportsController } from './reports.controller.js';
import type { ReportsService } from './reports.service.js';

describe('ReportsController API Contract', () => {
  const mockSaveStepDraft = vi.fn();
  const mockCompleteStep = vi.fn();
  const mockSubmitReport = vi.fn();
  const mockReopenReport = vi.fn();
  const mockReviewReport = vi.fn();
  const mockListReviewQueue = vi.fn();
  const mockListHistory = vi.fn();
  const mockReportsService = {
    getSetup: vi.fn(),
    listReviewQueue: mockListReviewQueue,
    listHistory: mockListHistory,
    createOrResumeDraft: vi.fn(),
    saveStepDraft: mockSaveStepDraft,
    completeStep: mockCompleteStep,
    submitReport: mockSubmitReport,
    reopenReport: mockReopenReport,
    reviewReport: mockReviewReport,
  } as unknown as ReportsService;

  const controller = new ReportsController(mockReportsService);

  const mockResponse = () =>
    ({
      status: vi.fn().mockReturnThis(),
    }) as unknown as Response;

  describe('listReviewQueue', () => {
    it('forwards the validated query, actor, and returns the paginated envelope', async () => {
      mockListReviewQueue.mockResolvedValueOnce({
        items: [
          {
            id: 12,
            business: {
              id: 14,
              name: 'Công ty A',
              zone: { id: 2, name: 'KCN Hòa Khánh' },
            },
            period: { id: 5, name: 'Quý IV/2026' },
            createdBy: null,
            submittedBy: { id: 62, fullName: 'Trần Minh Quân' },
            submittedAt: '2026-11-08T16:40:00.000Z',
            status: 'under_review',
            version: 7,
          },
        ],
        pagination: {
          type: 'offset',
          page: 2,
          limit: 5,
          total: 8,
          totalPages: 2,
        },
      });

      const result = await controller.listReviewQueue(
        { user: { sub: 42, role: 'officer' } } as never,
        {
          page: 2,
          limit: 5,
          search: 'Công ty A',
          businessId: 14,
          submittedFrom: '2026-11-01T00:00:00.000Z',
          submittedTo: '2026-11-30T23:59:59.999Z',
        } as never,
      );

      expect(mockListReviewQueue).toHaveBeenCalledWith(
        {
          page: 2,
          limit: 5,
          search: 'Công ty A',
          businessId: 14,
          submittedFrom: '2026-11-01T00:00:00.000Z',
          submittedTo: '2026-11-30T23:59:59.999Z',
        },
        { id: 42, role: 'officer' },
      );
      expect(isEnveloped(result)).toBe(true);
      expect(result).toMatchObject({
        data: { items: expect.any(Array) },
        meta: { pagination: { page: 2, limit: 5, total: 8 } },
      });
    });

    it('throws UNAUTHORIZED when the actor is missing', async () => {
      await expect(
        controller.listReviewQueue({ user: undefined } as never, {
          page: 1,
          limit: 20,
        }),
      ).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 });
      expect(mockListReviewQueue).not.toHaveBeenCalled();
    });
  });

  describe('getSetup', () => {
    it('returns enveloped setup data for authenticated user', async () => {
      vi.mocked(mockReportsService.getSetup).mockResolvedValueOnce({
        businesses: [{ id: 101, name: 'Công ty A', taxCode: '0401234567' }],
        periods: [],
      });

      const request = { user: { sub: 42, role: 'business' } };
      const result = await controller.getSetup(request as never, {});

      expect(mockReportsService.getSetup).toHaveBeenCalledWith(
        {},
        { id: 42, role: 'business' },
      );
      expect(isEnveloped(result)).toBe(true);
      expect(result).toMatchObject({
        data: {
          businesses: [{ id: 101, name: 'Công ty A', taxCode: '0401234567' }],
          periods: [],
        },
      });
    });

    it('throws UNAUTHORIZED when authenticated actor is missing', async () => {
      await expect(
        controller.getSetup({ user: undefined } as never, {}),
      ).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
        status: 401,
      });
    });
  });

  describe('createDraft', () => {
    const draftSummary = {
      id: 303,
      status: 'draft' as const,
      version: 1,
      currentStep: 'general-production' as const,
      completedSteps: [],
    };

    it('returns status 201 and enveloped summary when new draft is created', async () => {
      vi.mocked(mockReportsService.createOrResumeDraft).mockResolvedValueOnce({
        created: true,
        summary: draftSummary,
      });

      const res = mockResponse();
      const request = { user: { sub: 42, role: 'business' } };
      const body = { periodId: 202 };

      const result = await controller.createDraft(
        request as never,
        body,
        res as never,
      );

      expect(mockReportsService.createOrResumeDraft).toHaveBeenCalledWith(
        body,
        { id: 42, role: 'business' },
      );
      expect(res.status).toHaveBeenCalledWith(HttpStatus.CREATED);
      expect(isEnveloped(result)).toBe(true);
      expect(result).toMatchObject({
        data: draftSummary,
      });
    });

    it('returns status 200 and enveloped summary when existing draft is resumed', async () => {
      vi.mocked(mockReportsService.createOrResumeDraft).mockResolvedValueOnce({
        created: false,
        summary: draftSummary,
      });

      const res = mockResponse();
      const request = { user: { sub: 1, role: 'officer' } };
      const body = { businessId: 101, periodId: 202 };

      const result = await controller.createDraft(
        request as never,
        body,
        res as never,
      );

      expect(res.status).toHaveBeenCalledWith(HttpStatus.OK);
      expect(isEnveloped(result)).toBe(true);
      expect(result).toMatchObject({
        data: draftSummary,
      });
    });

    it('throws UNAUTHORIZED when actor is missing', async () => {
      const res = mockResponse();
      await expect(
        controller.createDraft(
          { user: undefined } as never,
          { businessId: 101, periodId: 202 },
          res as never,
        ),
      ).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
        status: 401,
      });
    });
  });

  describe('listHistory', () => {
    it('returns the creator-scoped history envelope with pagination metadata', async () => {
      const query = { page: 1, limit: 20 };
      const pagination = {
        type: 'offset' as const,
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      };
      mockListHistory.mockResolvedValueOnce({
        data: {
          items: [],
          counts: {
            all: 0,
            draft: 0,
            under_review: 0,
            approved: 0,
            rejected: 0,
            overdue: 0,
          },
        },
        pagination,
      });

      const result = await controller.listHistory(
        { user: { sub: 42, role: 'officer' } } as never,
        query,
      );

      expect(mockListHistory).toHaveBeenCalledWith(query, {
        id: 42,
        role: 'officer',
      });
      expect(isEnveloped(result)).toBe(true);
      expect(result).toMatchObject({
        data: { items: [] },
        meta: { pagination },
      });
    });

    it('throws UNAUTHORIZED when actor is missing', async () => {
      await expect(
        controller.listHistory({ user: undefined } as never, {
          page: 1,
          limit: 20,
        }),
      ).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
        status: 401,
      });
    });
  });

  describe('saveStepDraft', () => {
    it('returns the full detail envelope after saving a partial step payload', async () => {
      const detail = {
        id: 303,
        status: 'draft',
        version: 2,
        currentStep: 'general-production',
        completedSteps: [],
      };
      mockSaveStepDraft.mockResolvedValueOnce(detail);

      const result = await controller.saveStepDraft(
        { reportId: '303', stepKey: 'general-production' } as never,
        { data: { contactName: 'Nguyen Van A' } },
        '"1"',
        { user: { sub: 42, role: 'business' } } as never,
      );

      expect(mockSaveStepDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          reportId: 303,
          stepKey: 'general-production',
          expectedVersion: 1,
          data: { contactName: 'Nguyen Van A' },
        }),
        { id: 42, role: 'business' },
      );
      expect(isEnveloped(result)).toBe(true);
      expect(result).toMatchObject({ data: detail });
    });

    it('requires If-Match before calling the service', async () => {
      await expect(
        controller.saveStepDraft(
          { reportId: '303', stepKey: 'general-production' } as never,
          { data: {} },
          undefined,
          { user: { sub: 42, role: 'business' } } as never,
        ),
      ).rejects.toMatchObject({
        code: 'PRECONDITION_REQUIRED',
        status: 428,
      });
      expect(mockSaveStepDraft).not.toHaveBeenCalled();
    });
  });

  describe('completeStep', () => {
    it('validates the full payload and returns the full detail envelope', async () => {
      const detail = { id: 303, status: 'draft', version: 2 };
      mockCompleteStep.mockResolvedValueOnce(detail);

      const result = await controller.completeStep(
        { reportId: '303', stepKey: 'general-production' } as never,
        {
          data: {
            contactName: 'Nguyen Van A',
            phone: '0900000000',
            productionField: 'Metal production',
            totalEmployees: 100,
            officialEmployees: 75,
            materials: 'Thép cán nóng (350 tấn/tháng)',
            capacityQuantity: 350,
            capacityUnit: 'tấn/tháng',
            cleanWaterSource: 'Utility',
            cleanWaterMonthly: 500,
            gridElectricityMonthly: 1000,
            electricityCostMonthly: 0,
          },
        },
        '"1"',
        { user: { sub: 42, role: 'business' } } as never,
      );

      expect(mockCompleteStep).toHaveBeenCalledWith(
        expect.objectContaining({
          reportId: 303,
          stepKey: 'general-production',
          expectedVersion: 1,
          data: expect.objectContaining({ capacityQuantity: 350 }),
        }),
        { id: 42, role: 'business' },
      );
      expect(isEnveloped(result)).toBe(true);
      expect(result).toMatchObject({ data: detail });
    });

    it('rejects an incomplete payload before calling the service', async () => {
      await expect(
        controller.completeStep(
          { reportId: '303', stepKey: 'general-production' } as never,
          { data: { contactName: 'Only partial draft' } },
          '"1"',
          { user: { sub: 42, role: 'business' } } as never,
        ),
      ).rejects.toMatchObject({ name: 'ZodError' });
      expect(mockCompleteStep).not.toHaveBeenCalled();
    });
  });

  describe('submitReport', () => {
    it('returns the full detail envelope after strict confirmation', async () => {
      const detail = {
        id: 303,
        status: 'under_review',
        version: 7,
        currentStep: null,
        completedSteps: [
          'general-production',
          'environment-eco-industrial',
          'wastewater-reuse',
          'solid-waste',
          'byproduct-exchange',
          'emissions',
        ],
      };
      mockSubmitReport.mockResolvedValueOnce(detail);

      const result = await controller.submitReport(
        { reportId: '303' } as never,
        { confirmation: true },
        '"6"',
        { user: { sub: 42, role: 'business' } } as never,
      );

      expect(mockSubmitReport).toHaveBeenCalledWith(
        { reportId: 303, expectedVersion: 6, confirmation: true },
        { id: 42, role: 'business' },
      );
      expect(isEnveloped(result)).toBe(true);
      expect(result).toMatchObject({ data: detail });
    });

    it.each([
      undefined,
      { confirmation: false },
      { confirmation: true, extra: 'nope' },
    ])(
      'rejects malformed submit body %j before calling the service',
      async (body) => {
        await expect(
          controller.submitReport({ reportId: '303' } as never, body, '"6"', {
            user: { sub: 42, role: 'business' },
          } as never),
        ).rejects.toBeDefined();
        expect(mockSubmitReport).not.toHaveBeenCalled();
      },
    );

    it('requires If-Match before calling the service', async () => {
      await expect(
        controller.submitReport(
          { reportId: '303' } as never,
          { confirmation: true },
          undefined,
          { user: { sub: 42, role: 'business' } } as never,
        ),
      ).rejects.toMatchObject({ code: 'PRECONDITION_REQUIRED', status: 428 });
      expect(mockSubmitReport).not.toHaveBeenCalled();
    });
  });

  describe('reopenReport', () => {
    it('returns the full detail envelope after parsing reason and version', async () => {
      const detail = { id: 303, status: 'draft', version: 8 };
      mockReopenReport.mockResolvedValueOnce(detail);

      const result = await controller.reopenReport(
        { reportId: '303' } as never,
        { reason: '  Corrected official figures. ' },
        '"7"',
        { user: { sub: 42, role: 'admin' } } as never,
      );

      expect(mockReopenReport).toHaveBeenCalledWith(
        {
          reportId: 303,
          expectedVersion: 7,
          reason: 'Corrected official figures.',
        },
        { id: 42, role: 'admin' },
      );
      expect(isEnveloped(result)).toBe(true);
      expect(result).toMatchObject({ data: detail });
    });

    it.each([undefined, { reason: '   ' }, { reason: 'valid', extra: true }])(
      'rejects malformed body %j before calling the service',
      async (body) => {
        await expect(
          controller.reopenReport({ reportId: '303' } as never, body, '"7"', {
            user: { sub: 42, role: 'admin' },
          } as never),
        ).rejects.toBeDefined();
        expect(mockReopenReport).not.toHaveBeenCalled();
      },
    );

    it('requires If-Match before calling the service', async () => {
      await expect(
        controller.reopenReport(
          { reportId: '303' } as never,
          { reason: 'Corrected figures.' },
          undefined,
          { user: { sub: 42, role: 'admin' } } as never,
        ),
      ).rejects.toMatchObject({ code: 'PRECONDITION_REQUIRED', status: 428 });
      expect(mockReopenReport).not.toHaveBeenCalled();
    });
  });

  describe('reviewReport', () => {
    it('returns the full detail envelope after parsing decision and version', async () => {
      const detail = { id: 303, status: 'approved', version: 8 };
      mockReviewReport.mockResolvedValueOnce(detail);

      const result = await controller.reviewReport(
        { reportId: '303' } as never,
        { decision: 'approved' },
        '"7"',
        { user: { sub: 42, role: 'officer' } } as never,
      );

      expect(mockReviewReport).toHaveBeenCalledWith(
        { reportId: 303, expectedVersion: 7, decision: 'approved' },
        { id: 42, role: 'officer' },
      );
      expect(isEnveloped(result)).toBe(true);
      expect(result).toMatchObject({ data: detail });
    });

    it('rejects a decision without its required conclusion comment', async () => {
      await expect(
        controller.reviewReport(
          { reportId: '303' } as never,
          { decision: 'rejected' },
          '"7"',
          { user: { sub: 42, role: 'admin' } } as never,
        ),
      ).rejects.toBeDefined();
      expect(mockReviewReport).not.toHaveBeenCalled();
    });
  });
});
