import { z } from 'zod';

export const createReportDraftSchema = z.strictObject({
  businessId: z.int32().positive().optional(),
  periodId: z.int32().positive(),
});

export type CreateReportDraftDto = z.infer<typeof createReportDraftSchema>;

export type CreateReportDraftCommand = {
  businessId: number;
  periodId: number;
};
