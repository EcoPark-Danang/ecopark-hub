import {
  type BusinessReportHistoryListData,
  businessReportHistoryListDataSchema,
  businessReportHistoryListResponseSchema,
  businessReportHistoryQuerySchema,
} from './business-report-history.js';
import { describe, expect, expectTypeOf, it } from 'vitest';

const historyItem = {
  id: 12,
  business: { id: 101, name: 'Công ty A' },
  period: { id: 5, name: 'Quý IV/2026' },
  submissionNumber: 2,
  createdBy: { id: 62, fullName: 'Trần Minh Quân' },
  submittedAt: '2026-11-08T16:40:00.000Z',
  status: 'under_review' as const,
  review: null,
  newCommentCount: 0,
};

const counts = {
  all: 2,
  draft: 1,
  under_review: 1,
  approved: 0,
  rejected: 0,
  overdue: 0,
};

describe('business-scoped report history contract', () => {
  it('defaults query pagination and normalizes supported filters', () => {
    expect(
      businessReportHistoryQuerySchema.parse({
        status: 'approved',
        search: '  2026  ',
        page: '2',
        limit: '50',
      }),
    ).toEqual({
      page: 2,
      limit: 50,
      status: 'approved',
      search: '2026',
    });

    expect(businessReportHistoryQuerySchema.parse({})).toEqual({
      page: 1,
      limit: 20,
    });
  });

  it('accepts mixed statuses and nullable creator/review fields', () => {
    const data: BusinessReportHistoryListData = {
      items: [
        historyItem,
        {
          ...historyItem,
          id: 13,
          status: 'draft',
          createdBy: null,
          submittedAt: null,
          review: null,
        },
      ],
      counts,
    };

    expect(businessReportHistoryListDataSchema.parse(data)).toEqual(data);
  });

  it('accepts the strict paginated response envelope', () => {
    const response = {
      data: { items: [historyItem], counts },
      meta: {
        pagination: {
          type: 'offset' as const,
          page: 1,
          limit: 20,
          total: 1,
          totalPages: 1,
        },
      },
    };

    expect(businessReportHistoryListResponseSchema.parse(response)).toEqual(
      response,
    );
  });

  it('exposes the business-scoped list data type', () => {
    expectTypeOf<BusinessReportHistoryListData>().toHaveProperty('items');
    expectTypeOf<BusinessReportHistoryListData>().toHaveProperty('counts');
  });

  it.each([
    [{ status: 'needs_revision' }, 'status'],
    [{ page: 0 }, 'page'],
    [{ limit: 101 }, 'limit'],
    [{ page: true }, 'page'],
    [{ businessId: 101 }, 'businessId'],
    [{ hasNewComments: true }, 'hasNewComments'],
    [{ unexpected: true }, 'unexpected'],
  ])('rejects invalid query input in %j (%s)', (input, _label) => {
    expect(businessReportHistoryQuerySchema.safeParse(input).success).toBe(
      false,
    );
  });

  it('rejects malformed response fields', () => {
    expect(
      businessReportHistoryListResponseSchema.safeParse({
        data: { items: [{ ...historyItem, newCommentCount: -1 }], counts },
        meta: {
          pagination: {
            type: 'offset',
            page: 1,
            limit: 20,
            total: 1,
            totalPages: 1,
          },
        },
      }).success,
    ).toBe(false);
  });
});
