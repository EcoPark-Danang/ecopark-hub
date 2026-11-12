import { z } from 'zod';

export const emissionsReportSchema = z
  .object({
    hasEmission: z.enum(['yes', 'no']),
    emissionSources: z.array(
      z.enum(['boiler', 'generator', 'coating', 'chemical', 'other']),
    ),
    otherSource: z.string(),
    totalFlow: z.string(),
    stackCount: z.number().nonnegative().optional(),
    pollutants: z
      .array(
        z.object({
          parameter: z.string().min(1),
          concentration: z.string(),
          standard: z.string(),
        }),
      )
      .min(1),
    treatmentStatus: z.enum(['has_system', 'direct', 'not_applicable']),
    treatmentTechnology: z.string(),
    treatmentEfficiency: z.number().min(0).max(100).optional(),
    treatmentCost: z.number().nonnegative().optional(),
    ghgStatus: z.enum(['done', 'in_progress', 'no']),
    ghgTotal: z.string(),
    scope1: z.string().optional(),
    scope2: z.string().optional(),
    solutions: z.array(
      z.enum([
        'energy',
        'heat',
        'solar',
        'biomass',
        'combustion',
        'gas_recovery',
        'other',
        'none',
      ]),
    ),
    otherSolution: z.string(),
    reductionPotential: z.number().min(0).max(100).optional(),
    expectedReduction: z.string().optional(),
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
