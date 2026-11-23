import { cache } from 'react';

import 'server-only';

import { createSampleReportReview } from '../data/sample-report-review';
import type { ReportReviewDetail } from '../types';

export function parseReportId(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const reportId = Number(value);

  return Number.isSafeInteger(reportId) && reportId > 0 ? reportId : null;
}

/**
 * Loads the review view model for a report.
 *
 * TODO: switch to `GET /api/reports/:reportId` once the endpoint returns the
 * normalized step sections instead of placeholders.
 */
export const getReportReview = cache(
  async (reportIdParam: string): Promise<ReportReviewDetail | null> => {
    const reportId = parseReportId(reportIdParam);

    if (reportId === null) {
      return null;
    }

    return createSampleReportReview(reportId);
  },
);
