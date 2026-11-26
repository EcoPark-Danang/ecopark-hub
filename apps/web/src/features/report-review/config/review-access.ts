import type { ReportStatus } from '@ecopark-hub/api-contract';

/**
 * - `under_review`: the officer can add notes and conclude the review.
 * - `approved` / `rejected`: already reviewed, shown read-only.
 * - `draft` / `overdue`: not submitted, so there is nothing to review yet.
 */
export type ReviewAccess = 'review' | 'read_only' | 'not_submitted';

export function getReviewAccess(status: ReportStatus): ReviewAccess {
  switch (status) {
    case 'under_review':
      return 'review';
    case 'approved':
    case 'rejected':
      return 'read_only';
    case 'draft':
    case 'overdue':
      return 'not_submitted';
  }
}
