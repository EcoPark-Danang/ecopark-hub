import { HttpStatus } from '@nestjs/common';

import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import { isEnveloped } from '@shared/dto/api-response.js';

import { ReportsController } from './reports.controller.js';
import type { ReportsService } from './reports.service.js';

describe('ReportsController API Contract', () => {
  const mockReportsService = {
    getSetup: vi.fn(),
    createOrResumeDraft: vi.fn(),
  } as unknown as ReportsService;

  const controller = new ReportsController(mockReportsService);

  const mockResponse = () =>
    ({
      status: vi.fn().mockReturnThis(),
    }) as unknown as Response;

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
      const body = { businessId: 101, periodId: 202 };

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
});
