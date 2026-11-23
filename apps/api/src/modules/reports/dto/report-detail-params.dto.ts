import { z } from 'zod';

export const reportDetailParamsSchema = z.strictObject({
  reportId: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.int32().positive()),
});

export type ReportDetailParamsDto = z.infer<typeof reportDetailParamsSchema>;
