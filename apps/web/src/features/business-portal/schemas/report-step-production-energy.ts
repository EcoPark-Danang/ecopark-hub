import { z } from 'zod';

const nonNegativeNumber = z
  .number()
  .finite()
  .nonnegative('Không được nhỏ hơn 0');

export const productionEnergyReportSchema = z.object({
  productionField: z.string().trim().min(1, 'Vui lòng nhập lĩnh vực sản xuất'),
  totalEmployees: nonNegativeNumber,
  officialEmployees: nonNegativeNumber,
  seasonalEmployees: nonNegativeNumber.optional(),
  otherEmployees: nonNegativeNumber.optional(),
  materials: z.string().trim().min(1, 'Vui lòng nhập vật liệu chính'),
  capacity: z.string().trim().min(1, 'Vui lòng nhập công suất nhà máy'),
  cleanWaterSource: z.string().trim().min(1, 'Vui lòng nhập nguồn nước'),
  cleanWaterMonthly: nonNegativeNumber,
  gridElectricityMonthly: nonNegativeNumber,
  renewableElectricityMonthly: nonNegativeNumber.optional(),
  boilerCapacity: nonNegativeNumber.optional(),
  coalMonthly: nonNegativeNumber.optional(),
  biomassMonthly: nonNegativeNumber.optional(),
  lpgMonthly: nonNegativeNumber.optional(),
  dieselMonthly: nonNegativeNumber.optional(),
  otherFuelName: z.string().trim().optional(),
  otherFuelMonthly: nonNegativeNumber.optional(),
  electricityCostMonthly: nonNegativeNumber,
  fuelCostMonthly: nonNegativeNumber.optional(),
  recycledRevenueMonthly: nonNegativeNumber.optional(),
});

export type ProductionEnergyReportValues = z.infer<
  typeof productionEnergyReportSchema
>;
