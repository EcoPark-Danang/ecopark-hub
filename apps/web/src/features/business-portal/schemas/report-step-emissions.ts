import { z } from 'zod';

export const emissionsReportSchema = z
  .object({
    hasEmission: z.enum(['yes', 'no']),
    emissionSources: z.array(
      z.enum(['boiler', 'fuel_combustion', 'coating', 'chemical', 'other']),
    ),
    otherSource: z.string(),
    totalFlow: z.string(),
    pollutants: z
      .array(
        z.object({
          parameter: z.string().min(1),
          concentration: z.string(),
          standard: z.string(),
        }),
      )
      .min(1),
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
