import { z } from 'zod';

export const createReportDraftSchema = z.strictObject({
  businessId: z.int32().positive(),
  periodId: z.int32().positive(),
});

export type CreateReportDraftDto = z.infer<typeof createReportDraftSchema>;
