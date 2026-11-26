import {
  type ReportHistoryListData,
  type ReportHistoryListItem,
  reportHistoryListDataSchema,
  reportHistoryListResponseSchema,
  reportHistoryQuerySchema,
} from './index.js';
import { describe, expect, expectTypeOf, it } from 'vitest';

const listItem: ReportHistoryListItem = {
  id: 12,
  reportCode: 'BC-2026-Q4-0012',
  business: { id: 14, name: 'Công ty TNHH Bao bì Thuận Phát' },
  period: { id: 5, name: 'Quý IV/2026' },
  submissionNumber: 2,
  createdBy: { id: 62, fullName: 'Trần Minh Quân' },
  submittedAt: '2026-11-08T16:40:00.000Z',
  status: 'under_review',
  review: {
    reviewer: null,
    reviewedAt: null,
    note: null,
  },
  newCommentCount: 2,
};

describe('report history contract', () => {
  it('defaults list pagination and accepts supported filters', () => {
    expect(
      reportHistoryQuerySchema.parse({
        status: 'approved',
        search: ' BC-2026 ',
        hasNewComments: 'true',
        businessId: '14',
      }),
    ).toEqual({
      page: 1,
      limit: 20,
      status: 'approved',
      search: 'BC-2026',
      hasNewComments: true,
      businessId: 14,
    });
  });

  it('accepts a nullable creator and review summary for a legacy draft', () => {
    const draft = {
      ...listItem,
      status: 'draft' as const,
      createdBy: null,
      submittedAt: null,
      review: null,
      newCommentCount: 0,
    };

    expect(
      reportHistoryListDataSchema.parse({
        items: [draft],
        counts: {
          all: 1,
          draft: 1,
          under_review: 0,
          approved: 0,
          rejected: 0,
          overdue: 0,
        },
      }).items,
    ).toEqual([draft]);
  });

  it('parses the complete paginated list response envelope', () => {
    const listResponse = {
      data: {
        items: [listItem],
        counts: {
          all: 1,
          draft: 0,
          under_review: 1,
          approved: 0,
          rejected: 0,
          overdue: 0,
        },
      },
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

    expect(reportHistoryListResponseSchema.parse(listResponse)).toEqual(
      listResponse,
    );
  });

  it('exposes the list data types', () => {
    expectTypeOf<ReportHistoryListData>().toHaveProperty('items');
    expectTypeOf<ReportHistoryListData>().toHaveProperty('counts');
  });

  it.each([
    [{ page: 0 }, 'page'],
    [{ limit: 101 }, 'limit'],
    [{ status: 'needs_revision' }, 'status'],
    [{ hasNewComments: 'maybe' }, 'hasNewComments'],
    [{ businessId: -1 }, 'businessId'],
    [{ page: true }, 'page'],
    [{ limit: ['2'] }, 'limit'],
    [{ unexpected: true }, 'unexpected'],
  ])('rejects invalid query input in %j (%s)', (input, _label) => {
    expect(reportHistoryQuerySchema.safeParse(input).success).toBe(false);
  });
});
