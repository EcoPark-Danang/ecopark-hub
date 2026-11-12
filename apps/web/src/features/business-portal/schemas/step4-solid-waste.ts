import { z } from 'zod';

import { solidWasteReportSchema } from '@/features/business-portal/schemas/report-step-solid-waste';

export const ORDINARY_WASTE_GROUPS = [
  { key: 'organic', label: 'Nhóm Hữu cơ' },
  { key: 'recyclable', label: 'Nhóm tái chế' },
  { key: 'productionScrap', label: 'Nhóm phế phẩm sản xuất' },
  { key: 'other', label: 'Nhóm khác' },
] as const;

export type OrdinaryWasteGroupKey =
  (typeof ORDINARY_WASTE_GROUPS)[number]['key'];

const ordinaryGroup = z.object({
  rows: z.array(
    z.object({
      category: z.string().min(1),
      amount: z.number().nonnegative(),
      handling: z.string(),
    }),
  ),
});

export const step4SolidWasteSchema = solidWasteReportSchema
  .omit({ ordinaryRows: true, ordinaryArea: true, hazardousArea: true })
  .extend({
    storageArea: z.number().nonnegative(),
    ordinaryGroups: z.object({
      organic: ordinaryGroup,
      recyclable: ordinaryGroup,
      productionScrap: ordinaryGroup,
      other: ordinaryGroup,
    }),
  });

export type Step4SolidWasteValues = z.infer<typeof step4SolidWasteSchema>;
