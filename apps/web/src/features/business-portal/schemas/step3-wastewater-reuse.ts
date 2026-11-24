import { z } from 'zod';

import {
  type FormDefaults,
  hydrateSection,
  sectionNumber,
  toNullableNumber,
} from '../report-section-values';

export const PROCESS_SHARE_TOTAL = 100;
const PROCESS_SHARE_TOLERANCE = 0.01;

const processRowSchema = z.object({
  stage: z.string().min(1),
  percentage: z.number().min(0).max(100),
});

const treatmentSystemSchema = z.object({
  name: z.string().min(1),
  // Optional per contract 6.3: a system may have no known capacity.
  capacity: z.number().min(0).optional(),
});

const pollutantSchema = z.object({
  parameter: z.string().min(1),
  unit: z.string(),
  influent: z.number().nonnegative().nullable(),
  effluent: z.number().nonnegative().nullable(),
  standard: z.string(),
});

const REUSE_PURPOSES = [
  'floor_cleaning',
  'landscaping',
  'cooling_tower',
  'main_production',
  'fire_water',
  'other',
] as const;

const QUALITY_STANDARDS = [
  'pollutant_parameters',
  'industry_standard',
  'special',
] as const;

export const step3WastewaterReuseSchema = z
  .object({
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
    operatingCost: z.string().trim().max(255).optional(),
    dischargeMode: z.enum([
      'direct_treatment_plant',
      'no_connection',
      'receiving_water',
    ]),
    reuseDemand: z.enum(['yes', 'no']),
    // Reuse details are only required when the business has reuse demand.
    reuseVolume: z.number().positive().optional(),
    reusePurposes: z.array(z.enum(REUSE_PURPOSES)),
    reusePurposeOther: z.string(),
    qualityStandard: z.enum(QUALITY_STANDARDS).optional(),
    pollutantQuality: z.string(),
    industryQuality: z.string(),
    specialQuality: z.string(),
    maxReuseCost: z.number().nonnegative().optional(),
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
  })
  .superRefine((values, context) => {
    if (values.reuseDemand !== 'yes') return;
    if (values.reuseVolume === undefined) {
      context.addIssue({
        code: 'custom',
        message: 'Vui lòng nhập lưu lượng mong muốn tái sử dụng',
        path: ['reuseVolume'],
      });
    }
    if (values.reusePurposes.length === 0) {
      context.addIssue({
        code: 'custom',
        message: 'Vui lòng chọn ít nhất một mục đích tái sử dụng',
        path: ['reusePurposes'],
      });
    }
    if (values.qualityStandard === undefined) {
      context.addIssue({
        code: 'custom',
        message: 'Vui lòng chọn yêu cầu chất lượng',
        path: ['qualityStandard'],
      });
    }
    if (values.maxReuseCost === undefined) {
      context.addIssue({
        code: 'custom',
        message: 'Vui lòng nhập chi phí tối đa chấp nhận chi trả',
        path: ['maxReuseCost'],
      });
    }
  });

export type Step3WastewaterReuseValues = z.infer<
  typeof step3WastewaterReuseSchema
>;

/** Reuse details that only make sense when the business has reuse demand. */
type ReuseDetailKey =
  | 'reuseVolume'
  | 'reusePurposes'
  | 'reusePurposeOther'
  | 'qualityStandard'
  | 'pollutantQuality'
  | 'industryQuality'
  | 'specialQuality'
  | 'maxReuseCost'
  | 'pilotReadiness'
  | 'obstacles'
  | 'obstaclesOther';

export type Step3WastewaterReusePayload = Omit<
  Step3WastewaterReuseValues,
  ReuseDetailKey
> &
  Partial<Pick<Step3WastewaterReuseValues, ReuseDetailKey>>;

/**
 * Builds the payload sent to the API. Without reuse demand the hidden reuse
 * details are emptied, while the form state keeps them in case the user
 * switches back to "yes".
 */
export function toStep3Payload(
  values: Step3WastewaterReuseValues,
): Step3WastewaterReusePayload {
  if (values.reuseDemand === 'yes') {
    // Only the text of the selected quality standard is relevant.
    const standard = values.qualityStandard;
    return {
      ...values,
      pollutantQuality:
        standard === 'pollutant_parameters' ? values.pollutantQuality : '',
      industryQuality:
        standard === 'industry_standard' ? values.industryQuality : '',
      specialQuality: standard === 'special' ? values.specialQuality : '',
    };
  }

  const {
    reuseVolume: _reuseVolume,
    qualityStandard: _qualityStandard,
    maxReuseCost: _maxReuseCost,
    pilotReadiness: _pilotReadiness,
    ...rest
  } = values;

  return {
    ...rest,
    reusePurposes: [],
    reusePurposeOther: '',
    pollutantQuality: '',
    industryQuality: '',
    specialQuality: '',
    obstacles: [],
    obstaclesOther: '',
  };
}

/**
 * Restores the form. Completed sections send an unknown treatment capacity
 * as `null`; the form keeps it empty.
 */
export function fromStep3Section(
  defaults: FormDefaults<Step3WastewaterReuseValues>,
  section: Record<string, unknown> | null,
): FormDefaults<Step3WastewaterReuseValues> {
  const values = hydrateSection(defaults, section);
  return {
    ...values,
    treatmentSystems: values.treatmentSystems.map((system) => ({
      ...system,
      capacity: sectionNumber(system.capacity),
    })),
  };
}

/** Step 3 payload (contract 6.3) with empty optional numbers as `null`. */
export function toStep3RequestData(
  values: Step3WastewaterReuseValues,
): Record<string, unknown> {
  const payload = toStep3Payload(values);
  return {
    ...payload,
    treatmentSystems: payload.treatmentSystems.map((system) => ({
      ...system,
      capacity: toNullableNumber(system.capacity),
    })),
    ...(payload.reuseDemand === 'yes'
      ? {
          reuseVolume: toNullableNumber(payload.reuseVolume),
          maxReuseCost: toNullableNumber(payload.maxReuseCost),
        }
      : {}),
  };
}
