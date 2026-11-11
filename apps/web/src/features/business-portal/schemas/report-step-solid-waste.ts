import { z } from 'zod';

const wasteRow = z.object({
  category: z.string().min(1),
  amount: z.number().nonnegative(),
  handling: z.string(),
});

export const solidWasteReportSchema = z.object({
  ordinaryWaste: z.number().nonnegative(),
  hazardousWaste: z.number().nonnegative(),
  byproductWaste: z.number().nonnegative(),
  ordinaryRows: z.array(wasteRow).min(1),
  hazardousRows: z.array(wasteRow).min(1),
  ordinaryArea: z.number().nonnegative(),
  hazardousArea: z.number().nonnegative(),
  equipment: z
    .array(
      z.object({
        name: z.string().min(1),
        ordinaryCount: z.number().nonnegative(),
        hazardousCount: z.number().nonnegative(),
        note: z.string(),
      }),
    )
    .min(1),
  ordinaryContract: z.enum(['signed', 'not_signed']),
  ordinaryCollector: z.string(),
  ordinaryFrequency: z.string(),
  hazardousContract: z.enum(['signed', 'not_signed']),
  hazardousCollector: z.string(),
  hazardousFrequency: z.string(),
});

export type SolidWasteReportValues = z.infer<typeof solidWasteReportSchema>;
