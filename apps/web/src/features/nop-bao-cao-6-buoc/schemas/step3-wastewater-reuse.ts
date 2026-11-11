import type { z } from 'zod';

import { wastewaterReportSchema } from '@/features/business-portal/schemas/report-step-wastewater';
import { waterReuseReportSchema } from '@/features/business-portal/schemas/report-step-water-reuse';

export const step3WastewaterReuseSchema = wastewaterReportSchema.merge(
  waterReuseReportSchema,
);

export type Step3WastewaterReuseValues = z.infer<
  typeof step3WastewaterReuseSchema
>;
