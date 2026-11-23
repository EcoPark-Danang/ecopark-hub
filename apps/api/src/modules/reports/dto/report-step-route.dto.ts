import { z } from 'zod';

import { ERROR_CATALOG, reportStepKeySchema } from '@ecopark-hub/api-contract';

import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';

const positiveInt32 = z.int32().positive();

export const reportStepRouteSchema = z.strictObject({
  reportId: z.string().regex(/^\d+$/).transform(Number).pipe(positiveInt32),
  stepKey: reportStepKeySchema,
});

export type ReportStepRouteDto = z.infer<typeof reportStepRouteSchema>;

const reportStepIfMatchSchema = z
  .string()
  .regex(/^"[1-9]\d*"$/, 'Expected a quoted positive integer.')
  .transform((tag) => Number(tag.slice(1, -1)))
  .pipe(positiveInt32);

export function parseReportStepIfMatch(value: unknown): number {
  if (value === undefined) {
    const code = ErrorCode.PRECONDITION_REQUIRED;
    throw new AppError({
      code,
      ...ERROR_CATALOG[code],
      details: { requiredHeader: 'If-Match' },
    });
  }

  return reportStepIfMatchSchema.parse(value);
}
