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

export type ReviewMonitoringFrequency = '3m' | '6m' | '12m' | 'other';

export type ReviewLeadershipInterest = 'high' | 'medium' | 'low';

export type ReviewSupportNeed = 'finance' | 'technology' | 'policy';

export type ReviewAttachment = {
  name: string;
  url: string | null;
};

/**
 * Step 2 view model. Core fields follow
 * `docs/api/contracts/report-step-2-environment-eco-industrial.md`; the
 * reference/note fields are reviewer-only details shown when available.
 * `null` booleans mean the business has not answered the question.
 */
export type ReviewStep2EnvironmentEcoIndustrialData = {
  legal: {
    hasEia: boolean | null;
    /** e.g. `QĐ 2145 (2019)` */
    eiaReference: string | null;
    hasEnvPermit: boolean | null;
    /** e.g. `112/GPMT (2024)` */
    envPermitReference: string | null;
    envPermitFile: ReviewAttachment | null;
  };
  certifications: {
    hasIso14001: boolean | null;
    iso14001Year: number | null;
    iso14001ValidUntil: string | null;
    hasCleanProduction: boolean | null;
  };
  monitoring: {
    isPeriodic: boolean | null;
    frequency: ReviewMonitoringFrequency | null;
    /** Free text from the business, comma separated (e.g. `pH, TSS, COD`). */
    parameters: string | null;
    parametersNote: string | null;
    connectedToZone: boolean | null;
    connectionNote: string | null;
  };
  ecoAwareness: {
    knowsEcoIndustrialPark: boolean | null;
    leadershipInterest: ReviewLeadershipInterest | null;
  };
  readiness: {
    willingToJoin: boolean | null;
    reasonNotWilling: string | null;
    supportNeeds: ReviewSupportNeed[];
  };
};

export type ReviewExchangeFrequency =
  'weekly' | 'monthly' | 'per_batch' | 'irregular';

export type ReviewExchangeType =
  'commercial' | 'free' | 'freight_support' | 'offset';

export type ReviewExchangeBarrier =
  'legal' | 'quality' | 'logistics' | 'data' | 'other';

export type ReviewNetworkFeature =
  'matching' | 'pricing' | 'ghg' | 'manifest' | 'other';

export type ReviewExchangePartner = {
  businessName: string;
  productionType: string | null;
  /**
   * By-product / solid waste stream exchanged. Shown in the review design but
   * not yet part of the step 5 contract.
   */
  byproduct: string | null;
  /** Free text with unit, e.g. `14.5 tấn/tháng` (contract Q1). */
  volume: string | null;
  frequency: ReviewExchangeFrequency;
  exchangeType: ReviewExchangeType;
};

export type ReviewMaterialNeed = {
  materialType: string;
  purpose: string | null;
  requirement: string | null;
};

/**
 * Step 5 view model, following
 * `docs/api/contracts/report-step-5-byproduct-exchange.md`.
 */
export type ReviewStep5ByproductExchangeData = {
  exchange: {
    hasExchanged: boolean | null;
    partners: ReviewExchangePartner[];
  };
  materialNeeds: ReviewMaterialNeed[];
  barriers: {
    codes: ReviewExchangeBarrier[];
    other: string | null;
    proposal: string | null;
  };
  network: {
    sharePublicData: boolean | null;
    features: ReviewNetworkFeature[];
    featureOther: string | null;
  };
};

export type ReviewEmissionSource =
  'boiler' | 'fuel_combustion' | 'coating' | 'chemical' | 'other';

export type ReviewReductionMeasure =
  | 'energy_saving'
  | 'heat_reuse'
  | 'renewable_energy'
  | 'gas_recovery'
  | 'other'
  | 'none';

export type ReviewPollutant = {
  parameter: string;
  /** mg/Nm³ */
  concentration: number | null;
  /** QCVN 19 (Cột B) limit, mg/Nm³. */
  standard: number | null;
};

/**
 * Step 6 view model, following
 * `docs/api/contracts/report-step-6-emissions.md`.
 */
export type ReviewStep6EmissionsData = {
  emission: {
    hasEmission: boolean | null;
    sources: ReviewEmissionSource[];
    sourceOther: string | null;
    flowRateNm3PerHour: number | null;
  };
  pollutants: ReviewPollutant[];
  treatment: {
    hasSystem: boolean | null;
    technology: string | null;
    efficiencyPercent: number | null;
    operatingCostMillionVndPerMonth: number | null;
  };
  ghg: {
    hasCalculation: boolean | null;
    totalTco2e: number | null;
  };
  reduction: {
    measures: ReviewReductionMeasure[];
    measureOther: string | null;
    potentialPercent: number | null;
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
    'environment-eco-industrial': ReviewStep2EnvironmentEcoIndustrialData;
    'byproduct-exchange': ReviewStep5ByproductExchangeData;
    emissions: ReviewStep6EmissionsData;
  };
};

export type ReviewConclusionResult = 'approved' | 'needs_revision' | 'rejected';

export type ReviewConclusionDraft = {
  result: ReviewConclusionResult;
  comment: string;
};
