import type { ReportReviewDecision } from '@ecopark-hub/api-contract';

import { apiFetch } from '@/lib/api/client';

import type { ReportReviewDetail } from '../types';
import { toReportReviewDetail } from './report-review.mapper';
import { reportReviewResponseSchema } from './report-review.schema';

export type SubmitReportReviewInput = {
  reportId: number;
  /** Report version the review screen loaded with, sent as `If-Match`. */
  version: number;
  decision: ReportReviewDecision;
  /** Review comment; trimmed and omitted when empty on approval. */
  comment?: string;
};

export async function submitReportReview({
  reportId,
  version,
  decision,
  comment,
}: SubmitReportReviewInput): Promise<ReportReviewDetail> {
  const trimmedComment = comment?.trim();
  const response = await apiFetch(
    `/api/reports/${reportId}/review`,
    {
      method: 'POST',
      body: {
        decision,
        ...(trimmedComment ? { comment: trimmedComment } : {}),
      },
      headers: { 'If-Match': `"${version}"` },
    },
    reportReviewResponseSchema,
  );

  return toReportReviewDetail(response);
}
