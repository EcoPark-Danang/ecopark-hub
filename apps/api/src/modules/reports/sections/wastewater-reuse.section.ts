import {
  DISCHARGE_MODE_CODES,
  PILOT_READINESS_CODES,
  REUSE_PURPOSE_CODES,
  REUSE_QUALITY_STANDARD_CODES,
  WASTEWATER_REUSE_BARRIER_CODES,
  type WastewaterReuseSection,
} from '@ecopark-hub/api-contract';

import type { ReportDetailRecord } from '../reports.repository.js';
import { findCode, readStoredOptions, toNumber, toRadio } from './values.js';

export type WastewaterReuseRecord = Pick<
  ReportDetailRecord,
  | 'wastewater'
  | 'wastewaterStageAllocations'
  | 'wastewaterTreatmentSystems'
  | 'wastewaterParameters'
  | 'wastewaterReuse'
>;

type QualityStandard = (typeof REUSE_QUALITY_STANDARD_CODES)[number];
type QualityField = 'pollutantQuality' | 'industryQuality' | 'specialQuality';

// Only the text of the selected standard is stored (contract 6.3).
const QUALITY_FIELD_BY_STANDARD: Record<QualityStandard, QualityField> = {
  pollutant_parameters: 'pollutantQuality',
  industry_standard: 'industryQuality',
  special: 'specialQuality',
};

/** Builds the completed step 3 section from the normalized tables (6.3). */
export function toWastewaterReuseSection(
  report: WastewaterReuseRecord,
): WastewaterReuseSection {
  const { wastewater, wastewaterReuse: reuse } = report;
  const purposes = readStoredOptions(reuse?.reusePurpose, REUSE_PURPOSE_CODES);
  const obstacles = readStoredOptions(
    reuse?.barrierCodes,
    WASTEWATER_REUSE_BARRIER_CODES,
  );
  const qualityStandard = findCode(
    reuse?.reuseQualityType,
    REUSE_QUALITY_STANDARD_CODES,
  );
  const quality: Record<QualityField, string> = {
    pollutantQuality: '',
    industryQuality: '',
    specialQuality: '',
  };
  if (qualityStandard) {
    quality[QUALITY_FIELD_BY_STANDARD[qualityStandard]] =
      reuse?.reuseQualityOtherParams ?? '';
  }

  return {
    wastewaterFlow: toNumber(wastewater?.flowRate),
    processRows: report.wastewaterStageAllocations.map((row) => ({
      stage: row.stageName,
      percentage: row.percentage.toNumber(),
    })),
    treatmentCapacity: toNumber(wastewater?.wwtpCapacity),
    treatmentSystems: report.wastewaterTreatmentSystems.map((row) => ({
      name: row.systemName,
      capacity: toNumber(row.capacityM3PerDay),
    })),
    pollutants: report.wastewaterParameters.map((row) => ({
      parameter: row.parameterName,
      unit: row.unit ?? '',
      influent: toNumber(row.inputValue),
      effluent: toNumber(row.outputValue),
      standard: row.note ?? '',
    })),
    operatingCost: wastewater?.operatingCost ?? '',
    dischargeMode: findCode(wastewater?.connectionStatus, DISCHARGE_MODE_CODES),
    reuseDemand: toRadio(wastewater?.hasReuseDemand, 'yes', 'no'),
    // Without reuse demand the reuse row does not exist: fields read empty.
    reuseVolume: toNumber(reuse?.desiredReuseVolumeM3PerDay),
    reusePurposes: purposes.codes,
    reusePurposeOther: purposes.other,
    qualityStandard,
    ...quality,
    maxReuseCost: toNumber(reuse?.maxAcceptableCostVndPerM3),
    pilotReadiness: findCode(reuse?.pilotReadinessLevel, PILOT_READINESS_CODES),
    obstacles: obstacles.codes,
    obstaclesOther: obstacles.other,
  };
}
