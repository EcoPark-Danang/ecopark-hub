import { describe, expect, it } from 'vitest';

import { getReviewAccess } from './review-access';

describe('getReviewAccess', () => {
  it.each([
    ['under_review', 'review'],
    ['approved', 'read_only'],
    ['rejected', 'read_only'],
    ['draft', 'not_submitted'],
    ['overdue', 'not_submitted'],
  ] as const)('maps %s to %s', (status, access) => {
    expect(getReviewAccess(status)).toBe(access);
  });
});
