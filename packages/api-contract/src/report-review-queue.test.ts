import {
  type ReportReviewQueueItem,
  reportReviewQueueListDataSchema,
  reportReviewQueueQuerySchema,
  reportReviewQueueResponseSchema,
} from './index.js';
import { describe, expect, expectTypeOf, it } from 'vitest';

const queueItem: ReportReviewQueueItem = {
  id: 12,
  reportCode: 'BC-2026-Q4-0012',
  business: { id: 14, name: 'Công ty TNHH Bao bì Thuận Phát' },
  period: { id: 5, name: 'Quý IV/2026' },
  createdBy: null,
  submittedBy: { id: 62, fullName: 'Trần Minh Quân' },
  submittedAt: '2026-11-08T16:40:00.000Z',
  status: 'under_review',
  version: 7,
};

describe('report review queue contract', () => {
  it('defaults pagination and accepts documented filters', () => {
    expect(
      reportReviewQueueQuerySchema.parse({
        search: ' Bao bì ',
        businessId: '14',
        submittedFrom: '2026-11-01T00:00:00.000Z',
        submittedTo: '2026-11-30T23:59:59.000Z',
      }),
    ).toEqual({
      page: 1,
      limit: 20,
      search: 'Bao bì',
      businessId: 14,
      submittedFrom: '2026-11-01T00:00:00.000Z',
      submittedTo: '2026-11-30T23:59:59.000Z',
    });
  });

  it('accepts only under-review queue items with a required submitter', () => {
    expect(
      reportReviewQueueListDataSchema.parse({ items: [queueItem] }).items,
    ).toEqual([queueItem]);
  });

  it('accepts an empty page with zero total pages', () => {
    expect(
      reportReviewQueueResponseSchema.parse({
        data: { items: [] },
        meta: {
          pagination: {
            type: 'offset',
            page: 1,
            limit: 20,
            total: 0,
            totalPages: 0,
          },
        },
      }).data.items,
    ).toEqual([]);
  });

  it('exposes the fixed queue status as a literal type', () => {
    expectTypeOf<
      ReportReviewQueueItem['status']
    >().toEqualTypeOf<'under_review'>();
  });

  it.each([
    [{ page: 0 }, 'page'],
    [{ limit: 101 }, 'limit'],
    [{ businessId: -1 }, 'businessId'],
    [{ submittedFrom: '2026-11-01' }, 'submittedFrom'],
    [{ submittedTo: 'not-a-date' }, 'submittedTo'],
    [{ status: 'under_review' }, 'status'],
    [{ unexpected: true }, 'unexpected'],
  ])('rejects invalid queue input in %j (%s)', (input, _label) => {
    expect(reportReviewQueueQuerySchema.safeParse(input).success).toBe(false);
  });
});
