import { describe, expect, it, vi } from 'vitest';

import type { BusinessReportHistoryQuery } from '@ecopark-hub/api-contract';

import { isEnveloped } from '@shared/dto/api-response.js';

import { BusinessReportHistoryController } from './business-report-history.controller.js';
import type { ReportsService } from './reports.service.js';

describe('BusinessReportHistoryController API Contract', () => {
  const listBusinessHistory = vi.fn();
  const controller = new BusinessReportHistoryController({
    listBusinessHistory,
  } as unknown as ReportsService);

  it('forwards the business path, query, actor, and returns the envelope', async () => {
    const query = {
      page: 2,
      limit: 5,
      status: 'approved',
      search: '2026',
    } satisfies BusinessReportHistoryQuery;
    const pagination = {
      type: 'offset' as const,
      page: 2,
      limit: 5,
      total: 2,
      totalPages: 1,
    };
    listBusinessHistory.mockResolvedValueOnce({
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
      { businessId: 101 },
      query,
    );

    expect(listBusinessHistory).toHaveBeenCalledWith(query, 101, {
      id: 42,
      role: 'officer',
    });
    expect(isEnveloped(result)).toBe(true);
    expect(result).toMatchObject({
      data: { items: [] },
      meta: { pagination },
    });
  });

  it('throws UNAUTHORIZED when the actor is missing', async () => {
    await expect(
      controller.listHistory(
        { user: undefined } as never,
        { businessId: 101 },
        {
          page: 1,
          limit: 20,
        },
      ),
    ).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 });
    expect(listBusinessHistory).not.toHaveBeenCalled();
  });
});
