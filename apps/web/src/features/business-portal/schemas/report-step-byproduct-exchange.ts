import { z } from 'zod';

import {
  type FormDefaults,
  hydrateSection,
  sectionNumber,
  toNullableNumber,
} from '../report-section-values';

export const EXCHANGE_FREQUENCY_OPTIONS = [
  { label: 'Định kỳ hàng tuần', value: 'weekly' },
  { label: 'Định kỳ hàng tháng', value: 'monthly' },
  { label: 'Theo đợt sản xuất', value: 'per_batch' },
  { label: 'Không cố định', value: 'irregular' },
] as const;

export const EXCHANGE_TYPE_OPTIONS = [
  { label: 'Mua bán', value: 'commercial' },
  { label: 'Miễn phí', value: 'free' },
  { label: 'Khác', value: 'other' },
] as const;

const partner = z.object({
  name: z.string().min(1),
  industry: z.string(),
  /** Tấn; optional per contract 6.5. */
  volume: z.number().nonnegative().optional(),
  frequency: z.enum(['weekly', 'monthly', 'per_batch', 'irregular']),
  exchangeType: z.enum(['commercial', 'free', 'other']),
});

const demand = z.object({
  material: z.string().min(1),
  purpose: z.string(),
});

export const byproductExchangeReportSchema = z.object({
  hasExchanged: z.enum(['yes', 'no']),
  exchangePartners: z.array(partner),
  demandRows: z.array(demand),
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

/** Restores the form; an unknown partner volume comes back as `null`. */
export function fromStep5Section(
  defaults: FormDefaults<ByproductExchangeReportValues>,
  section: Record<string, unknown> | null,
): FormDefaults<ByproductExchangeReportValues> {
  const values = hydrateSection(defaults, section);
  return {
    ...values,
    exchangePartners: values.exchangePartners.map((partner) => ({
      ...partner,
      volume: sectionNumber(partner.volume),
    })),
  };
}

/** Step 5 payload (contract 6.5) with an empty partner volume as `null`. */
export function toStep5Payload(
  values: ByproductExchangeReportValues,
): Record<string, unknown> {
  return {
    ...values,
    exchangePartners: values.exchangePartners.map((partner) => ({
      ...partner,
      volume: toNullableNumber(partner.volume),
    })),
  };
}
