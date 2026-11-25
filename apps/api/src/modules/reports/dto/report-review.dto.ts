import type { z } from 'zod';

import type { ReportReviewRequest } from '@ecopark-hub/api-contract';
import * as ApiContract from '@ecopark-hub/api-contract';

const apiReportReviewRequestSchema =
  ApiContract.reportReviewRequestSchema.superRefine((body, context) => {
    if (body.decision === 'rejected' && !body.comment) {
      context.addIssue({
        code: 'custom',
        path: ['comment'],
        message: 'A comment is required when rejecting a report.',
      });
    }
  });

export type ReportReviewBodyDto = ReportReviewRequest;

export type ReportReviewCommand = ReportReviewBodyDto & {
  reportId: number;
  expectedVersion: number;
};

export function parseReportReviewBody(body: unknown): ReportReviewBodyDto {
  return apiReportReviewRequestSchema.parse(body);
}

export const reportReviewBodySchema: z.ZodType<ReportReviewBodyDto> =
  apiReportReviewRequestSchema;
