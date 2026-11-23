import { describe, expect, it } from 'vitest';

import {
  type EnvironmentEcoIndustrialRecord,
  toEnvironmentEcoIndustrialSection,
} from './environment-eco-industrial.section.js';

type Compliance = NonNullable<
  EnvironmentEcoIndustrialRecord['environmentalCompliance']
>;
type Readiness = NonNullable<EnvironmentEcoIndustrialRecord['ecoReadiness']>;

const compliance: Compliance = {
  hasEia: true,
  hasEnvPermit: true,
  hasIso14001: true,
  hasCpRecp: true,
  hasPeriodicMonitoring: true,
  monitoringIntervalMonths: 6,
  monitoringParameters: 'pH, COD, BOD5',
  monitoringConnectedToZone: true,
};
const readiness: Readiness = {
  hasEcoZoneAwareness: true,
  interestLevel: 'high',
  willingToJoin: true,
  reasonNotWilling: null,
  needsFinancialSupport: true,
  needsTechSupport: false,
  needsPolicySupport: true,
};

const read = (
  complianceOverrides: Partial<Compliance> = {},
  readinessOverrides: Partial<Readiness> = {},
) =>
  toEnvironmentEcoIndustrialSection({
    environmentalCompliance: { ...compliance, ...complianceOverrides },
    ecoReadiness: { ...readiness, ...readinessOverrides },
  });

describe('toEnvironmentEcoIndustrialSection', () => {
  it('maps true booleans to the first radio value of each pair', () => {
    expect(read()).toEqual({
      environmentalDocument: 'da_co',
      environmentalPermit: 'da_cap',
      iso14001: 'da_chung_nhan',
      cleanProduction: 'da_trien_khai',
      regularMonitoring: 'co',
      monitoringFrequency: '6m',
      monitoringCustomMonths: null,
      monitoringParameters: 'pH, COD, BOD5',
      automaticConnection: 'co',
      eipKnowledge: 'well_known',
      leadershipInterest: 'high',
      readinessJoin: 'yes',
      readinessReason: '',
      supportNeeds: ['finance', 'policy'],
    });
  });

  it('maps false booleans to the second radio value of each pair', () => {
    expect(
      read(
        {
          hasEia: false,
          hasEnvPermit: false,
          hasIso14001: false,
          hasCpRecp: false,
          hasPeriodicMonitoring: false,
          monitoringIntervalMonths: null,
          monitoringParameters: null,
          monitoringConnectedToZone: false,
        },
        {
          hasEcoZoneAwareness: false,
          interestLevel: 'low',
          willingToJoin: false,
          reasonNotWilling: 'Chưa có kinh phí',
          needsFinancialSupport: false,
          needsPolicySupport: false,
        },
      ),
    ).toEqual({
      environmentalDocument: 'chua_co',
      environmentalPermit: 'chua_co',
      iso14001: 'chua_ap_dung',
      cleanProduction: 'chua_tham_gia',
      regularMonitoring: 'chua',
      monitoringFrequency: null,
      monitoringCustomMonths: null,
      monitoringParameters: '',
      automaticConnection: 'chua',
      eipKnowledge: 'unknown',
      leadershipInterest: 'low',
      readinessJoin: 'no',
      readinessReason: 'Chưa có kinh phí',
      supportNeeds: [],
    });
  });

  it.each([
    [3, '3m', null],
    [4, '4m', null],
    [12, '12m', null],
    [2, 'other', 2],
    [18, 'other', 18],
  ] as const)(
    'reads an interval of %i months as %s',
    (months, frequency, customMonths) => {
      expect(read({ monitoringIntervalMonths: months })).toMatchObject({
        monitoringFrequency: frequency,
        monitoringCustomMonths: customMonths,
      });
    },
  );

  it.each([
    ['Cao', 'high'],
    ['Trung bình', 'medium'],
    ['Thấp', 'low'],
    ['medium', 'medium'],
    ['Rất cao', null],
  ] as const)('reads the interest level %s as %s', (stored, expected) => {
    expect(read({}, { interestLevel: stored })).toMatchObject({
      leadershipInterest: expected,
    });
  });

  it('returns null radios and empty values when nothing is stored', () => {
    expect(
      toEnvironmentEcoIndustrialSection({
        environmentalCompliance: null,
        ecoReadiness: null,
      }),
    ).toEqual({
      environmentalDocument: null,
      environmentalPermit: null,
      iso14001: null,
      cleanProduction: null,
      regularMonitoring: null,
      monitoringFrequency: null,
      monitoringCustomMonths: null,
      monitoringParameters: '',
      automaticConnection: null,
      eipKnowledge: null,
      leadershipInterest: null,
      readinessJoin: null,
      readinessReason: '',
      supportNeeds: [],
    });
  });
});
