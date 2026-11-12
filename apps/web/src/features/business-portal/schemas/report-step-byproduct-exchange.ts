import { z } from 'zod';

export const EXCHANGE_FREQUENCY_OPTIONS = [
  { label: 'Định kỳ hàng tuần', value: 'weekly' },
  { label: 'Định kỳ hàng tháng', value: 'monthly' },
  { label: 'Theo đợt sản xuất', value: 'per_batch' },
  { label: 'Không cố định', value: 'irregular' },
] as const;

export const EXCHANGE_TYPE_OPTIONS = [
  { label: 'Mua bán thương mại', value: 'commercial' },
  { label: 'Miễn phí (cho tặng)', value: 'free' },
  { label: 'Hỗ trợ cước', value: 'freight_support' },
  { label: 'Trao đổi bù trừ', value: 'offset' },
] as const;

const partner = z.object({
  name: z.string().min(1),
  industry: z.string(),
  volume: z.string(),
  frequency: z.enum(['weekly', 'monthly', 'per_batch', 'irregular']),
  exchangeType: z.enum(['commercial', 'free', 'freight_support', 'offset']),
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
