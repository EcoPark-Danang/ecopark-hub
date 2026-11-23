import { z } from 'zod';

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
