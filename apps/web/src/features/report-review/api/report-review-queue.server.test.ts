import { describe, expect, it } from 'vitest';

import { buildReportReviewQueuePath } from './report-review-queue.server';

describe('buildReportReviewQueuePath', () => {
  it('returns the bare review queue path when no filters are given', () => {
    expect(buildReportReviewQueuePath()).toBe('/reports/review-queue');
  });

  it('serializes pagination and filter parameters without empty values', () => {
    expect(
      buildReportReviewQueuePath({
        page: 1,
        limit: 3,
        search: 'Dana-Ý',
        businessId: 14,
        submittedFrom: '2026-11-01T00:00:00.000Z',
        submittedTo: '2026-11-30T23:59:59.999Z',
      }),
    ).toBe(
      '/reports/review-queue?page=1&limit=3&search=Dana-%C3%9D&businessId=14&submittedFrom=2026-11-01T00%3A00%3A00.000Z&submittedTo=2026-11-30T23%3A59%3A59.999Z',
    );
  });
});
