import { z } from 'zod';

import { hydrateSection, withNullNumbers } from '../report-section-values';

const nonNegativeNumber = z
  .number()
  .finite()
  .nonnegative('Không được nhỏ hơn 0');

export const step1GeneralProductionSchema = z.object({
  // Thông tin chung doanh nghiệp (báo cáo cũ - bước 1)
  businessName: z.string().trim().min(1, 'Vui lòng nhập tên doanh nghiệp'),
  taxCode: z
    .string()
    .trim()
    .regex(/^\d{10}(\d{3})?$/, 'Mã số thuế gồm 10 hoặc 13 chữ số'),
  industrialPark: z.string().min(1, 'Vui lòng chọn khu công nghiệp'),
  address: z.string().trim().min(1, 'Vui lòng nhập địa chỉ'),
  contactName: z.string().trim().min(1, 'Vui lòng nhập họ và tên'),
  titleDepartment: z.string().trim().optional(),
  phone: z.string().trim().min(1, 'Vui lòng nhập số điện thoại'),

  // Thông tin sản xuất & năng lượng (báo cáo cũ - bước 2)
  productionField: z.string().trim().min(1, 'Vui lòng nhập lĩnh vực sản xuất'),
  totalEmployees: nonNegativeNumber,
  officialEmployees: nonNegativeNumber,
  seasonalEmployees: nonNegativeNumber.optional(),
  otherEmployees: nonNegativeNumber.optional(),
  materials: z.string().trim().min(1, 'Vui lòng nhập vật liệu chính'),
  capacityQuantity: nonNegativeNumber,
  capacityUnit: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập đơn vị công suất')
    .max(100, 'Đơn vị tối đa 100 ký tự'),
  cleanWaterSource: z.string().trim().min(1, 'Vui lòng nhập nguồn nước'),
  cleanWaterMonthly: nonNegativeNumber,
  gridElectricityMonthly: nonNegativeNumber,
  renewableElectricityMonthly: nonNegativeNumber.optional(),
  boilerCapacity: nonNegativeNumber.optional(),
  coalType: z.string().trim().optional(),
  coalMonthly: nonNegativeNumber.optional(),
  biomassMonthly: nonNegativeNumber.optional(),
  lpgMonthly: nonNegativeNumber.optional(),
  dieselMonthly: nonNegativeNumber.optional(),
  otherFuelName: z.string().trim().optional(),
  otherFuelMonthly: nonNegativeNumber.optional(),
  otherFuelUnit: z.string().trim().optional(),
  electricityCostMonthly: nonNegativeNumber,
  fuelCostMonthly: nonNegativeNumber.optional(),
  recycledRevenueMonthly: nonNegativeNumber.optional(),
  environmentalDamageCost: z.string().trim().optional(),
});

export type Step1GeneralProductionValues = z.infer<
  typeof step1GeneralProductionSchema
>;

export const INDUSTRIAL_PARK_OPTIONS = [
  { value: 'hoa-khanh', label: 'Khu Công nghiệp Hòa Khánh' },
  { value: 'hoa-khanh-mr', label: 'Khu Công nghiệp Hòa Khánh Mở rộng' },
  { value: 'lien-chieu', label: 'Khu Công nghiệp Liên Chiểu' },
  { value: 'hoa-cam', label: 'Khu Công nghiệp Hòa Cầm' },
  { value: 'da-nang', label: 'Khu Công nghiệp Đà Nẵng (An Đồn)' },
  { value: 'dich-vu-thuy-san', label: 'KCN Dịch vụ Thủy sản Đà Nẵng' },
] as const;

const STEP1_OPTIONAL_NUMBER_KEYS = [
  'seasonalEmployees',
  'otherEmployees',
  'renewableElectricityMonthly',
  'boilerCapacity',
  'coalMonthly',
  'biomassMonthly',
  'lpgMonthly',
  'dieselMonthly',
  'otherFuelMonthly',
  'fuelCostMonthly',
  'recycledRevenueMonthly',
] as const satisfies readonly (keyof Step1GeneralProductionValues)[];

/**
 * Restores the form from the saved section. A completed section returns the
 * zone name as `industrialPark`; map it back to the select option.
 */
export function fromStep1Section(
  defaults: Step1GeneralProductionValues,
  section: Record<string, unknown> | null,
): Step1GeneralProductionValues {
  const values = hydrateSection(defaults, section);
  const park = INDUSTRIAL_PARK_OPTIONS.find(
    ({ value, label }) =>
      value === values.industrialPark || label === values.industrialPark,
  );
  return { ...values, industrialPark: park?.value ?? '' };
}

/**
 * Step 1 payload (contract 6.1). The business block is sent as typed but the
 * server ignores it on write.
 */
export function toStep1Payload(
  values: Step1GeneralProductionValues,
): Record<string, unknown> {
  return withNullNumbers(values, STEP1_OPTIONAL_NUMBER_KEYS);
}
