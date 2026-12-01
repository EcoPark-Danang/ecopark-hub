import { z } from 'zod';

import {
  REPORT_STEP_KEYS,
  type ReportStepKey,
  reportReviewRequestSchema,
  reportStatusSchema,
  reportStepStatusSchema,
} from '@ecopark-hub/api-contract';

export const MAX_REPORT_ID = 2_147_483_647;

export const reportReviewParamsSchema = z.object({
  reportId: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().positive().max(MAX_REPORT_ID)),
});

export const reportReviewBodySchema = reportReviewRequestSchema.superRefine(
  (body, context) => {
    if (body.decision === 'rejected' && !body.comment) {
      context.addIssue({
        code: 'custom',
        path: ['comment'],
        message: 'Vui lòng nhập ý kiến thẩm định khi yêu cầu bổ sung.',
      });
    }
  },
);

function stepRecord<T extends z.ZodType>(item: T) {
  return z.object(
    Object.fromEntries(REPORT_STEP_KEYS.map((key) => [key, item])) as Record<
      ReportStepKey,
      T
    >,
  );
}

/** `GET /reports/:reportId` fields the review screen reads. */
export const reportReviewResponseSchema = z.object({
  id: z.number().int().positive(),
  status: reportStatusSchema,
  version: z.number().int().positive(),
  progress: stepRecord(
    z.object({
      status: reportStepStatusSchema,
      completedAt: z.string().nullable(),
    }),
  ),
  businessSnapshot: z
    .object({
      name: z.string(),
      taxCode: z.string(),
      address: z.string().nullable(),
    })
    .nullable(),
  periodSnapshot: z.object({ name: z.string() }).nullable(),
  /** Each completed step follows its `*Section` type in the API contract. */
  sections: stepRecord(z.record(z.string(), z.unknown()).nullable()),
  submittedAt: z.string().nullable(),
  reviewNote: z.string().nullable().optional(),
});

export type ReportReviewResponse = z.infer<typeof reportReviewResponseSchema>;
