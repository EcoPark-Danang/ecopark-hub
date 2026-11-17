import { z } from 'zod';

export const PROCESS_SHARE_TOTAL = 100;
const PROCESS_SHARE_TOLERANCE = 0.01;

const processRowSchema = z.object({
  stage: z.string().min(1),
  percentage: z.number().min(0).max(100),
});

const treatmentSystemSchema = z.object({
  name: z.string().min(1),
  capacity: z.number().min(0),
});

const pollutantSchema = z.object({
  parameter: z.string().min(1),
  unit: z.string(),
  influent: z.string(),
  effluent: z.string(),
  standard: z.string(),
});

export const step3WastewaterReuseSchema = z.object({
  wastewaterFlow: z.number().positive(),
  processRows: z
    .array(processRowSchema)
    .min(1, 'Vui lòng thêm ít nhất một công đoạn phát sinh')
    .refine(
      (rows) =>
        Math.abs(
          rows.reduce((total, row) => total + row.percentage, 0) -
            PROCESS_SHARE_TOTAL,
        ) < PROCESS_SHARE_TOLERANCE,
      { message: 'Tổng tỷ lệ phân bổ theo công đoạn phải bằng 100%' },
    ),
  treatmentCapacity: z.number().nonnegative(),
  treatmentSystems: z.array(treatmentSystemSchema).min(1),
  pollutants: z.array(pollutantSchema).min(1),
  operatingCost: z.string().trim().optional(),
  dischargeMode: z.enum([
    'direct_treatment_plant',
    'no_connection',
    'receiving_water',
  ]),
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
    z.enum(['investment_cost', 'quality_stability', 'technology', 'other']),
  ),
  obstaclesOther: z.string(),
});

export type Step3WastewaterReuseValues = z.infer<
  typeof step3WastewaterReuseSchema
>;
