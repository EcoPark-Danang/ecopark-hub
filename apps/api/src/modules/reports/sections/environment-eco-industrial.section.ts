import {
  type EnvironmentEcoIndustrialSection,
  LEADERSHIP_INTEREST_CODES,
  MONITORING_FREQUENCY_MONTHS,
} from '@ecopark-hub/api-contract';

import type { ReportDetailRecord } from '../reports.repository.js';

export type EnvironmentEcoIndustrialRecord = Pick<
  ReportDetailRecord,
  'environmentalCompliance' | 'ecoReadiness'
>;

type LeadershipInterest = EnvironmentEcoIndustrialSection['leadershipInterest'];

// Labels that may be stored by older data instead of the codes.
const LEADERSHIP_INTEREST_BY_LABEL: Record<
  string,
  NonNullable<LeadershipInterest>
> = { Cao: 'high', 'Trung bình': 'medium', Thấp: 'low' };

/** The first value of each two-value radio means `true` (contract 6.2). */
function toRadio<Yes extends string, No extends string>(
  value: boolean | null | undefined,
  yes: Yes,
  no: No,
): Yes | No | null {
  if (value === null || value === undefined) return null;
  return value ? yes : no;
}

// 3, 4, 6, or 12 months read back as the preset; other values as `other`.
function toMonitoring(months: number | null | undefined) {
  if (months === null || months === undefined) {
    return { monitoringFrequency: null, monitoringCustomMonths: null };
  }
  const preset = Object.entries(MONITORING_FREQUENCY_MONTHS).find(
    ([, presetMonths]) => presetMonths === months,
  );
  return preset
    ? {
        monitoringFrequency:
          preset[0] as keyof typeof MONITORING_FREQUENCY_MONTHS,
        monitoringCustomMonths: null,
      }
    : { monitoringFrequency: 'other' as const, monitoringCustomMonths: months };
}

function toLeadershipInterest(
  value: string | null | undefined,
): LeadershipInterest {
  if (!value) return null;
  const code = LEADERSHIP_INTEREST_CODES.find((item) => item === value);
  return code ?? LEADERSHIP_INTEREST_BY_LABEL[value] ?? null;
}

/** Builds the completed step 2 section from the normalized tables (6.2). */
export function toEnvironmentEcoIndustrialSection(
  report: EnvironmentEcoIndustrialRecord,
): EnvironmentEcoIndustrialSection {
  const compliance = report.environmentalCompliance;
  const readiness = report.ecoReadiness;
  const supportNeeds: EnvironmentEcoIndustrialSection['supportNeeds'] = [];
  if (readiness?.needsFinancialSupport) supportNeeds.push('finance');
  if (readiness?.needsTechSupport) supportNeeds.push('technology');
  if (readiness?.needsPolicySupport) supportNeeds.push('policy');

  return {
    environmentalDocument: toRadio(compliance?.hasEia, 'da_co', 'chua_co'),
    environmentalPermit: toRadio(compliance?.hasEnvPermit, 'da_cap', 'chua_co'),
    iso14001: toRadio(compliance?.hasIso14001, 'da_chung_nhan', 'chua_ap_dung'),
    cleanProduction: toRadio(
      compliance?.hasCpRecp,
      'da_trien_khai',
      'chua_tham_gia',
    ),
    regularMonitoring: toRadio(compliance?.hasPeriodicMonitoring, 'co', 'chua'),
    ...toMonitoring(compliance?.monitoringIntervalMonths),
    monitoringParameters: compliance?.monitoringParameters ?? '',
    automaticConnection: toRadio(
      compliance?.monitoringConnectedToZone,
      'co',
      'chua',
    ),
    eipKnowledge: toRadio(
      readiness?.hasEcoZoneAwareness,
      'well_known',
      'unknown',
    ),
    leadershipInterest: toLeadershipInterest(readiness?.interestLevel),
    readinessJoin: toRadio(readiness?.willingToJoin, 'yes', 'no'),
    readinessReason: readiness?.reasonNotWilling ?? '',
    supportNeeds,
  };
}
