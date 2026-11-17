import { z } from 'zod';

export const emissionsReportSchema = z
  .object({
    hasEmission: z.enum(['yes', 'no']),
    emissionSources: z.array(
      z.enum(['boiler', 'fuel_combustion', 'coating', 'chemical', 'other']),
    ),
    otherSource: z.string(),
    totalFlow: z.string(),
    // Emission details below are only validated when hasEmission is 'yes'.
    pollutants: z.array(
      z.object({
        parameter: z.string(),
        concentration: z.string(),
      }),
    ),
    treatmentStatus: z.enum(['has_system', 'direct']),
    treatmentTechnology: z.string(),
    treatmentEfficiency: z.number().min(0).max(100).optional(),
    treatmentCost: z.number().nonnegative().optional(),
    ghgStatus: z.enum(['done', 'no']),
    ghgTotal: z.string(),
    solutions: z.array(
      z.enum([
        'energy_saving',
        'heat_reuse',
        'renewable_energy',
        'gas_recovery',
        'other',
        'none',
      ]),
    ),
    otherSolution: z.string(),
    reductionPotential: z.number().min(0).max(100).optional(),
  })
  .superRefine((values, context) => {
    if (values.hasEmission !== 'yes') return;
    if (values.pollutants.length === 0) {
      context.addIssue({
        code: 'custom',
        message: 'Vui lòng thêm ít nhất một chỉ tiêu ô nhiễm',
        path: ['pollutants'],
      });
    }
    values.pollutants.forEach((pollutant, index) => {
      if (pollutant.parameter.trim() === '') {
        context.addIssue({
          code: 'custom',
          message: 'Vui lòng nhập tên chỉ tiêu',
          path: ['pollutants', index, 'parameter'],
        });
      }
    });
    if (
      !values.solutions.includes('none') &&
      values.reductionPotential === undefined
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Vui lòng nhập tiềm năng giảm phát thải',
        path: ['reductionPotential'],
      });
    }
    if (values.treatmentStatus !== 'has_system') {
      return;
    }
    if (values.treatmentEfficiency === undefined) {
      context.addIssue({
        code: 'custom',
        message: 'Vui lòng nhập hiệu suất xử lý',
        path: ['treatmentEfficiency'],
      });
    }
    if (values.treatmentCost === undefined) {
      context.addIssue({
        code: 'custom',
        message: 'Vui lòng nhập chi phí vận hành',
        path: ['treatmentCost'],
      });
    }
  });

export type EmissionsReportValues = z.infer<typeof emissionsReportSchema>;

type EmissionDetailKey = 'treatmentStatus' | 'ghgStatus';

export type EmissionsReportPayload = Omit<
  EmissionsReportValues,
  EmissionDetailKey
> &
  Partial<Pick<EmissionsReportValues, EmissionDetailKey>>;

/**
 * Builds the payload sent to the API. Without emissions the hidden details
 * are emptied, while the form state keeps them in case the user switches
 * back to "yes".
 */
export function toEmissionsPayload(
  values: EmissionsReportValues,
): EmissionsReportPayload {
  if (values.hasEmission === 'yes') return values;

  const {
    treatmentStatus: _treatmentStatus,
    ghgStatus: _ghgStatus,
    treatmentEfficiency: _treatmentEfficiency,
    treatmentCost: _treatmentCost,
    reductionPotential: _reductionPotential,
    ...rest
  } = values;

  return {
    ...rest,
    emissionSources: [],
    otherSource: '',
    totalFlow: '',
    pollutants: [],
    treatmentTechnology: '',
    ghgTotal: '',
    solutions: [],
    otherSolution: '',
  };
}
