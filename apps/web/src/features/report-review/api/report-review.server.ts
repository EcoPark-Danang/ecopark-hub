import { cache } from 'react';

import 'server-only';

import { ApiError } from '@/lib/api/errors';
import { serverFetchForPage } from '@/lib/api/server';
import { getCurrentUser } from '@/lib/auth/current-user';

import type { ReportReviewDetail } from '../types';
import { toReportReviewDetail } from './report-review.mapper';
import {
  MAX_REPORT_ID,
  reportReviewResponseSchema,
} from './report-review.schema';

export function parseReportId(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const reportId = Number(value);

  return Number.isSafeInteger(reportId) &&
    reportId > 0 &&
    reportId <= MAX_REPORT_ID
    ? reportId
    : null;
}

export type ReportReviewResult =
  | { status: 'ok'; detail: ReportReviewDetail }
  | { status: 'not_found' }
  | { status: 'session_unavailable' };

/**
 * Loads the review view model from `GET /reports/:reportId`. Cached per
 * request, so the layout and the step page share one API call.
 */
export const getReportReview = cache(
  async (reportIdParam: string): Promise<ReportReviewResult> => {
    const reportId = parseReportId(reportIdParam);

    if (reportId === null) {
      return { status: 'not_found' };
    }

    const session = await getCurrentUser();

    if (session.status === 'unavailable') {
      return { status: 'session_unavailable' };
    }

    try {
      const response = await serverFetchForPage(`/reports/${reportId}`, {
        method: 'GET',
        token: session.accessToken,
        schema: reportReviewResponseSchema,
      });

      return { status: 'ok', detail: toReportReviewDetail(response) };
    } catch (error) {
      // Foreign and missing reports both answer 404.
      if (error instanceof ApiError && error.status === 404) {
        return { status: 'not_found' };
      }

      throw error;
    }
  },
);
