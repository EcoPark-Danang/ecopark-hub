import { z } from 'zod';

export const ecoIndustrialReportSchema = z.object({
  eipKnowledge: z.enum(['well_known', 'unknown']),
  leadershipInterest: z.enum(['high', 'medium', 'low']),
  readinessJoin: z.enum(['yes', 'no']),
  readinessReason: z.string(),
  supportNeeds: z
    .array(z.enum(['finance', 'technology', 'policy', 'training']))
    .min(1, 'Vui lòng chọn ít nhất một hạng mục hỗ trợ'),
});

export type EcoIndustrialReportValues = z.infer<
  typeof ecoIndustrialReportSchema
>;
