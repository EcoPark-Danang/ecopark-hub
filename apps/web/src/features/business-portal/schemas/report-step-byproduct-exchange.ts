import { z } from 'zod';

const partner = z.object({
  name: z.string().min(1),
  industry: z.string(),
  volume: z.string(),
  frequency: z.string(),
  exchangeType: z.string(),
});

const demand = z.object({
  material: z.string().min(1),
  purpose: z.string(),
  requirement: z.string(),
});

export const byproductExchangeReportSchema = z.object({
  hasExchanged: z.enum(['yes', 'no']),
  exchangePartners: z.array(partner),
  demandRows: z.array(demand).min(1),
  barriers: z.array(z.enum(['legal', 'quality', 'logistics', 'data', 'other'])),
  barrierOther: z.string().trim().optional(),
  barrierNotes: z.string(),
  sharePublic: z.boolean(),
  platformFeatures: z.array(
    z.enum(['matching', 'pricing', 'ghg', 'manifest', 'other']),
  ),
  platformFeatureOther: z.string().trim().optional(),
});

export type ByproductExchangeReportValues = z.infer<
  typeof byproductExchangeReportSchema
>;
