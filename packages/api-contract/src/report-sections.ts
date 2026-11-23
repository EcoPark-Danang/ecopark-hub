/**
 * Read shapes of `ReportDetail.sections[stepKey]` for completed steps
 * (contract section 6). Field names are the FE form field names. Missing text
 * is `""` and a missing number is `null`, so FE can bind the values directly.
 */

/** Step 1: `general-production` (contract 6.1). */
export type GeneralProductionSection = {
  businessName: string;
  taxCode: string;
  industrialPark: string;
  address: string;
  contactName: string;
  titleDepartment: string;
  phone: string;
  productionField: string;
  totalEmployees: number | null;
  officialEmployees: number | null;
  seasonalEmployees: number | null;
  otherEmployees: number | null;
  /** Free text, for example "Thép cán nóng (350 tấn/tháng)". */
  materials: string;
  /** Always `""` until the value/unit split of open decision 11.1 lands. */
  capacity: string;
  cleanWaterSource: string;
  cleanWaterMonthly: number | null;
  gridElectricityMonthly: number | null;
  renewableElectricityMonthly: number | null;
  boilerCapacity: number | null;
  coalType: string;
  coalMonthly: number | null;
  biomassMonthly: number | null;
  lpgMonthly: number | null;
  dieselMonthly: number | null;
  otherFuelName: string;
  otherFuelMonthly: number | null;
  otherFuelUnit: string;
  electricityCostMonthly: number | null;
  fuelCostMonthly: number | null;
  recycledRevenueMonthly: number | null;
  environmentalDamageCost: string;
};
