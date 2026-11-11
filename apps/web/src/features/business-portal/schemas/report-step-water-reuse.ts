import { z } from 'zod';

export const waterReuseReportSchema = z.object({
  reuseVolume: z.number().positive(),
  reusePurposes: z
    .array(
      z.enum([
        'floor_cleaning',
        'landscaping',
        'cooling_tower',
        'main_production',
        'fire_water',
        'other',
      ]),
    )
    .min(1, 'Vui lòng chọn ít nhất một mục đích tái sử dụng'),
  reusePurposeOther: z.string(),
  qualityStandards: z
    .array(z.enum(['pollutant_parameters', 'industry_standard', 'special']))
    .min(1, 'Vui lòng chọn ít nhất một yêu cầu chất lượng'),
  pollutantQuality: z.string(),
  industryQuality: z.string(),
  specialQuality: z.string(),
  maxReuseCost: z.number().nonnegative(),
  pilotReadiness: z.enum([
    'ready_now',
    'support_needed',
    'considering',
    'not_ready',
  ]),
  obstacles: z.array(
    z.enum(['investment_cost', 'quality_stability', 'technology', 'standards']),
  ),
  symbiosisEnabled: z.boolean(),
});

export type WaterReuseReportValues = z.infer<typeof waterReuseReportSchema>;
