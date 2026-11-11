import { z } from 'zod';

const processRowSchema = z.object({
  stage: z.string().min(1),
  percentage: z.number().min(0).max(100),
  characteristic: z.string(),
});

const treatmentSystemSchema = z.object({
  name: z.string().min(1),
  capacity: z.number().min(0),
  technology: z.string(),
});

const pollutantSchema = z.object({
  parameter: z.string().min(1),
  unit: z.string(),
  influent: z.string(),
  effluent: z.string(),
  standard: z.string(),
});

export const wastewaterReportSchema = z.object({
  wastewaterFlow: z.number().positive(),
  dischargePermit: z.string().min(1),
  processRows: z.array(processRowSchema).min(1),
  treatmentCapacity: z.number().nonnegative(),
  treatmentSystems: z.array(treatmentSystemSchema).min(1),
  pollutants: z.array(pollutantSchema).min(1),
  operatingCost: z.number().nonnegative().optional(),
  dischargeMode: z.enum([
    'direct_treatment_plant',
    'no_connection',
    'receiving_water',
  ]),
});

export type WastewaterReportValues = z.infer<typeof wastewaterReportSchema>;
