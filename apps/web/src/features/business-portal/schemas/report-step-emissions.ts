import { z } from 'zod';

export const emissionsReportSchema = z.object({
  hasEmission: z.enum(['yes', 'no']),
  emissionSources: z.array(
    z.enum(['boiler', 'generator', 'coating', 'chemical', 'other']),
  ),
  otherSource: z.string(),
  totalFlow: z.string(),
  stackCount: z.number().nonnegative(),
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
  treatmentEfficiency: z.number().min(0).max(100),
  treatmentCost: z.number().nonnegative(),
  ghgStatus: z.enum(['done', 'in_progress', 'no']),
  ghgTotal: z.string(),
  scope1: z.string(),
  scope2: z.string(),
  solutions: z.array(
    z.enum(['energy', 'heat', 'solar', 'biomass', 'combustion', 'other']),
  ),
  otherSolution: z.string(),
  reductionPotential: z.number().min(0).max(100),
  expectedReduction: z.string(),
});

export type EmissionsReportValues = z.infer<typeof emissionsReportSchema>;
