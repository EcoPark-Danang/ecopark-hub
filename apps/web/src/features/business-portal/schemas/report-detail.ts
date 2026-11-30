import { z } from 'zod';

import {
  REPORT_STEP_KEYS,
  type ReportStepKey,
  reportStatusSchema,
  reportStepKeySchema,
  reportStepStatusSchema,
} from '@ecopark-hub/api-contract';

const progressItemSchema = z.object({
  status: reportStepStatusSchema,
  completedAt: z.string().nullable(),
  completedById: z.number().int().nullable(),
});

const sectionSchema = z.record(z.string(), z.unknown()).nullable();

function stepRecord<T extends z.ZodType>(item: T) {
  return z.object(
    Object.fromEntries(REPORT_STEP_KEYS.map((key) => [key, item])) as Record<
      ReportStepKey,
      T
    >,
  );
}

export const reportDetailSchema = z.object({
  id: z.number().int().positive(),
  businessId: z.number().int().positive(),
  periodId: z.number().int().positive(),
  status: reportStatusSchema,
  version: z.number().int().positive(),
  currentStep: reportStepKeySchema.nullable(),
  completedSteps: z.array(reportStepKeySchema),
  progress: stepRecord(progressItemSchema),
  /** Each step parses its own section; drafts may be partial. */
  sections: stepRecord(sectionSchema),
});

export type ReportDetail = z.infer<typeof reportDetailSchema>;

export type ReportSection = Record<string, unknown> | null;

export const reportIdSchema = z.coerce
  .number()
  .int()
  .positive()
  .max(2_147_483_647);

export const reportParamsSchema = z.object({
  reportId: reportIdSchema,
});

export const reportStepParamsSchema = z.object({
  reportId: reportIdSchema,
  stepKey: reportStepKeySchema,
});

export const reportStepBodySchema = z.object({
  data: z.record(z.string(), z.unknown()),
});

export const reportSubmitBodySchema = z.strictObject({
  confirmation: z.literal(true),
});
