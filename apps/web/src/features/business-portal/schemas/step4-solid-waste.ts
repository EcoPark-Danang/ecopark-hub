import { z } from 'zod';

import { type FormDefaults, hydrateSection } from '../report-section-values';

export const ORDINARY_WASTE_GROUPS = [
  { key: 'organic', label: 'Nhóm Hữu cơ' },
  { key: 'recyclable', label: 'Nhóm tái chế' },
  { key: 'productionScrap', label: 'Nhóm phế phẩm sản xuất' },
  { key: 'other', label: 'Nhóm khác' },
] as const;

export type OrdinaryWasteGroupKey =
  (typeof ORDINARY_WASTE_GROUPS)[number]['key'];

const wasteRow = z.object({
  category: z.string().min(1),
  amount: z.number().nonnegative(),
  handling: z.string(),
});

const ordinaryGroup = z.object({
  rows: z.array(wasteRow),
});

export const step4SolidWasteSchema = z.object({
  ordinaryWaste: z.number().nonnegative(),
  hazardousWaste: z.number().nonnegative(),
  byproductWaste: z.number().nonnegative(),
  ordinaryGroups: z.object({
    organic: ordinaryGroup,
    recyclable: ordinaryGroup,
    productionScrap: ordinaryGroup,
    other: ordinaryGroup,
  }),
  hazardousRows: z.array(wasteRow),
  storageArea: z.number().nonnegative(),
  equipment: z.array(
    z.object({
      name: z.string().min(1),
      ordinaryCount: z.number().nonnegative(),
      hazardousCount: z.number().nonnegative(),
      note: z.string(),
    }),
  ),
  ordinaryContract: z.enum(['signed', 'not_signed']),
  ordinaryCollector: z.string(),
  ordinaryFrequency: z.string(),
  hazardousContract: z.enum(['signed', 'not_signed']),
  hazardousCollector: z.string(),
  hazardousFrequency: z.string(),
});

export type Step4SolidWasteValues = z.infer<typeof step4SolidWasteSchema>;

/** Restores the form; empty collector texts come back as `""` or `null`. */
export function fromStep4Section(
  defaults: FormDefaults<Step4SolidWasteValues>,
  section: Record<string, unknown> | null,
): FormDefaults<Step4SolidWasteValues> {
  return hydrateSection(defaults, section);
}

/**
 * Step 4 payload (contract 6.4). It has no optional numbers; the server
 * clears the collector of a category without a contract.
 */
export function toStep4Payload(
  values: Step4SolidWasteValues,
): Record<string, unknown> {
  return { ...values };
}
