import { z } from 'zod';

export const reportsSetupQuerySchema = z.strictObject({
  businessId: z
    .union([z.number(), z.string().regex(/^\d+$/).transform(Number)])
    .pipe(z.int32().positive())
    .optional(),
});

export type ReportsSetupQueryDto = z.infer<typeof reportsSetupQuerySchema>;
