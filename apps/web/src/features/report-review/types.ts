import type { ReportStepKey } from '@ecopark-hub/api-contract';

export type ReviewExceedanceSeverity = 'critical' | 'warning';

export type ReviewExceedance = {
  id: string;
  label: string;
  stepKey: ReportStepKey;
  severity: ReviewExceedanceSeverity;
};

export type ReviewStepNote = {
  id: string;
  content: string;
  createdAt: string;
};

export type ReviewMaterial = {
  name: string;
  quantity: number | null;
  unit: string;
};

export type ReviewStep1GeneralProductionData = {
  business: {
    name: string;
    taxCode: string;
    zoneName: string;
    address: string | null;
  };
  /** Person who prepared and submitted the report. */
  reporter: {
    name: string;
    title: string | null;
    phone: string | null;
  } | null;
  production: {
    sector: string | null;
    totalEmployees: number | null;
    fullTimeWorkers: number | null;
    seasonalWorkers: number | null;
    otherWorkers: number | null;
    materials: ReviewMaterial[];
    plantCapacity: { quantity: number | null; unit: string };
    operatingRatePercent: number | null;
  };
  resources: {
    gridElectricityKwhPerMonth: number | null;
    rooftopSolarKwp: number | null;
    cleanWaterM3PerMonth: number | null;
    boilerCapacityTonPerHour: number | null;
  };
  fuels: {
    coalTonPerMonth: number | null;
    biomassTonPerMonth: number | null;
    lpgKgPerMonth: number | null;
    oilLitrePerMonth: number | null;
  };
  costs: {
    electricityMillionVndPerMonth: number | null;
    fuelMillionVndPerMonth: number | null;
    byproductRevenueMillionVndPerYear: number | null;
  };
};

export type ReportReviewDetail = {
  id: number;
  code: string;
  statusLabel: string;
  periodLabel: string;
  businessName: string;
  zoneLabel: string;
  submitterLabel: string;
  submittedAt: string | null;
  stepUpdatedAt: Partial<Record<ReportStepKey, string>>;
  exceedances: ReviewExceedance[];
  stepNotes: Partial<Record<ReportStepKey, ReviewStepNote[]>>;
  steps: {
    'general-production': ReviewStep1GeneralProductionData;
  };
};

export type ReviewConclusionResult = 'approved' | 'needs_revision' | 'rejected';

export type ReviewConclusionDraft = {
  result: ReviewConclusionResult;
  comment: string;
};
