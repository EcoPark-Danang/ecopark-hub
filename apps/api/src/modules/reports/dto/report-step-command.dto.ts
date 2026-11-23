import { z } from 'zod';

import type { ReportStepRouteDto } from './report-step-route.dto.js';

export const REPORT_STEP_BODY_MAX_BYTES = 256 * 1024;

const reportStepBodySizeSchema = z
  .int()
  .nonnegative()
  .max(
    REPORT_STEP_BODY_MAX_BYTES,
    'The report step body must be at most 256 KiB.',
  );

const reportStepBodySchema = z.strictObject({
  data: z.unknown().refine((value) => value !== undefined, 'Required.'),
});

export type ReportStepBodyDto = z.infer<typeof reportStepBodySchema>;

export function parseReportStepBody(
  body: unknown,
  rawByteLength: number,
): ReportStepBodyDto {
  reportStepBodySizeSchema.parse(rawByteLength);
  return reportStepBodySchema.parse(body);
}

export type ReportStepCommand = ReportStepRouteDto &
  ReportStepBodyDto & { expectedVersion: number };
