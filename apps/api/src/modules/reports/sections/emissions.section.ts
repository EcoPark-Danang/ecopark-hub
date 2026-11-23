import {
  AIR_EMISSION_SOURCE_CODES,
  EMISSION_REDUCTION_MEASURE_CODES,
  type EmissionsSection,
} from '@ecopark-hub/api-contract';

import type { ReportDetailRecord } from '../reports.repository.js';
import { readStoredOptions, toNumber, toRadio } from './values.js';

export type EmissionsRecord = Pick<
  ReportDetailRecord,
  'airEmissions' | 'airEmissionParameters'
>;

/** Builds the completed step 6 section from the normalized tables (6.6). */
export function toEmissionsSection(report: EmissionsRecord): EmissionsSection {
  const emissions = report.airEmissions;
  const sources = readStoredOptions(
    emissions?.sourceCodes,
    AIR_EMISSION_SOURCE_CODES,
  );
  const solutions = readStoredOptions(
    emissions?.measureCodes,
    EMISSION_REDUCTION_MEASURE_CODES,
  );

  return {
    hasEmission: toRadio(emissions?.hasEmission, 'yes', 'no'),
    emissionSources: sources.codes,
    otherSource: sources.other,
    totalFlow: toNumber(emissions?.flowRate),
    pollutants: report.airEmissionParameters.map((row) => ({
      parameter: row.parameterName,
      concentration: toNumber(row.value),
    })),
    treatmentStatus: toRadio(
      emissions?.hasTreatmentSystem,
      'has_system',
      'direct',
    ),
    treatmentTechnology: emissions?.treatmentTechnology ?? '',
    treatmentEfficiency: toNumber(emissions?.treatmentEfficiencyPercent),
    treatmentCost: toNumber(emissions?.operatingCostMillionVndPerMonth),
    ghgStatus: toRadio(emissions?.hasGhgCalculation, 'done', 'no'),
    ghgTotal: toNumber(emissions?.co2Emission),
    solutions: solutions.codes,
    otherSolution: solutions.other,
    reductionPotential: toNumber(emissions?.reductionPotentialPercent),
  };
}
