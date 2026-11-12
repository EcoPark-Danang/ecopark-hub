import { z } from 'zod';

import { wastewaterReportSchema } from '@/features/business-portal/schemas/report-step-wastewater';
import { waterReuseReportSchema } from '@/features/business-portal/schemas/report-step-water-reuse';

export const step3WastewaterReuseSchema = wastewaterReportSchema
  .omit({ dischargePermit: true })
  .merge(waterReuseReportSchema)
  .extend({ operatingCost: z.string().trim().optional() });

export type Step3WastewaterReuseValues = z.infer<
  typeof step3WastewaterReuseSchema
>;
