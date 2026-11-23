import type {
  DISCHARGE_MODE_CODES,
  LEADERSHIP_INTEREST_CODES,
  MONITORING_FREQUENCY_CODES,
  PILOT_READINESS_CODES,
  REUSE_PURPOSE_CODES,
  REUSE_QUALITY_STANDARD_CODES,
  SUPPORT_NEED_CODES,
  WASTEWATER_REUSE_BARRIER_CODES,
} from './report-options.js';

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
  materials: string;
  capacityQuantity: number | null;
  capacityUnit: string;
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

/**
 * Step 2: `environment-eco-industrial` (contract 6.2). A radio answer that was
 * not stored is `null`.
 */
export type EnvironmentEcoIndustrialSection = {
  environmentalDocument: 'da_co' | 'chua_co' | null;
  environmentalPermit: 'da_cap' | 'chua_co' | null;
  iso14001: 'da_chung_nhan' | 'chua_ap_dung' | null;
  cleanProduction: 'da_trien_khai' | 'chua_tham_gia' | null;
  regularMonitoring: 'co' | 'chua' | null;
  monitoringFrequency: (typeof MONITORING_FREQUENCY_CODES)[number] | null;
  monitoringCustomMonths: number | null;
  monitoringParameters: string;
  automaticConnection: 'co' | 'chua' | null;
  eipKnowledge: 'well_known' | 'unknown' | null;
  leadershipInterest: (typeof LEADERSHIP_INTEREST_CODES)[number] | null;
  readinessJoin: 'yes' | 'no' | null;
  readinessReason: string;
  supportNeeds: (typeof SUPPORT_NEED_CODES)[number][];
};

/**
 * Step 3: `wastewater-reuse` (contract 6.3). Without reuse demand every reuse
 * field is empty. A stored code outside the shared codes reads as `null`.
 */
export type WastewaterReuseSection = {
  wastewaterFlow: number | null;
  processRows: { stage: string; percentage: number }[];
  treatmentCapacity: number | null;
  treatmentSystems: { name: string; capacity: number | null }[];
  pollutants: {
    parameter: string;
    unit: string;
    influent: number | null;
    effluent: number | null;
    standard: string;
  }[];
  /** Free text with its units, for example "2.000.000 VND/tháng". */
  operatingCost: string;
  dischargeMode: (typeof DISCHARGE_MODE_CODES)[number] | null;
  reuseDemand: 'yes' | 'no' | null;
  reuseVolume: number | null;
  reusePurposes: (typeof REUSE_PURPOSE_CODES)[number][];
  reusePurposeOther: string;
  qualityStandard: (typeof REUSE_QUALITY_STANDARD_CODES)[number] | null;
  pollutantQuality: string;
  industryQuality: string;
  specialQuality: string;
  maxReuseCost: number | null;
  pilotReadiness: (typeof PILOT_READINESS_CODES)[number] | null;
  obstacles: (typeof WASTEWATER_REUSE_BARRIER_CODES)[number][];
  obstaclesOther: string;
};
