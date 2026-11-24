import { z } from 'zod';

import {
  type FormDefaults,
  hydrateSection,
  sectionNumber,
  toNullableNumber,
  withNullNumbers,
} from '../report-section-values';

export const emissionsReportSchema = z
  .object({
    hasEmission: z.enum(['yes', 'no']),
    emissionSources: z.array(
      z.enum(['boiler', 'fuel_combustion', 'coating', 'chemical', 'other']),
    ),
    otherSource: z.string(),
    /** Nm³/h; optional (contract 6.6). */
    totalFlow: z.number().nonnegative().optional(),
    // Emission details below are only validated when hasEmission is 'yes'.
    pollutants: z.array(
      z.object({
        parameter: z.string(),
        /** mg/Nm³; optional (contract 6.6). */
        concentration: z.number().nonnegative().optional(),
      }),
    ),
    treatmentStatus: z.enum(['has_system', 'direct']),
    treatmentTechnology: z.string(),
    treatmentEfficiency: z.number().min(0).max(100).optional(),
    treatmentCost: z.number().nonnegative().optional(),
    ghgStatus: z.enum(['done', 'no']),
    /** tCO₂e/năm; optional (contract 6.6). */
    ghgTotal: z.number().nonnegative().optional(),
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

const EMISSION_NUMBER_KEYS = [
  'totalFlow',
  'ghgTotal',
  'treatmentEfficiency',
  'treatmentCost',
  'reductionPotential',
] as const satisfies readonly (keyof EmissionsReportValues)[];

/**
 * Builds the step 6 payload (contract 6.6) with empty numbers as `null`.
 * Without emissions the hidden details are emptied, while the form state
 * keeps them in case the user switches back to "yes".
 */
export function toEmissionsPayload(
  values: EmissionsReportValues,
): Record<string, unknown> {
  if (values.hasEmission === 'yes') {
    return {
      ...withNullNumbers(values, EMISSION_NUMBER_KEYS),
      pollutants: values.pollutants.map((pollutant) => ({
        ...pollutant,
        concentration: toNullableNumber(pollutant.concentration),
      })),
    };
  }

  return {
    hasEmission: 'no',
    emissionSources: [],
    otherSource: '',
    totalFlow: null,
    pollutants: [],
    treatmentTechnology: '',
    ghgTotal: null,
    solutions: [],
    otherSolution: '',
  };
}

/** Restores the form; `null` answers keep the defaults. */
export function fromEmissionsSection(
  defaults: FormDefaults<EmissionsReportValues>,
  section: Record<string, unknown> | null,
): FormDefaults<EmissionsReportValues> {
  const values = hydrateSection(defaults, section);
  return {
    ...values,
    pollutants: values.pollutants.map((pollutant) => ({
      ...pollutant,
      concentration: sectionNumber(pollutant.concentration),
    })),
  };
}
