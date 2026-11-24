import { describe, expect, it } from 'vitest';

import {
  type Step2EnvEcoIndustrialValues,
  fromStep2Section,
  step2EnvEcoIndustrialSchema,
  toStep2Payload,
} from './step2-env-eco-industrial';

const BASE: Step2EnvEcoIndustrialValues = {
  environmentalDocument: 'da_co',
  environmentalPermit: 'da_cap',
  iso14001: 'da_chung_nhan',
  cleanProduction: 'da_trien_khai',
  regularMonitoring: 'co',
  monitoringFrequency: '3m',
  monitoringCustomMonths: undefined,
  monitoringParameters: '',
  automaticConnection: 'co',
  eipKnowledge: 'well_known',
  leadershipInterest: 'high',
  readinessJoin: 'yes',
  readinessReason: '',
  supportNeeds: [],
};

function customMonthsIssue(values: Partial<Step2EnvEcoIndustrialValues>) {
  const result = step2EnvEcoIndustrialSchema.safeParse({ ...BASE, ...values });
  return result.success
    ? undefined
    : result.error.issues.find(
        (issue) => issue.path[0] === 'monitoringCustomMonths',
      );
}

describe('step2EnvEcoIndustrialSchema monitoring frequency', () => {
  it.each(['3m', '4m', '6m', '12m'] as const)(
    'accepts preset frequency %s without custom months',
    (monitoringFrequency) => {
      expect(customMonthsIssue({ monitoringFrequency })).toBeUndefined();
    },
  );

  it('requires custom months when frequency is other', () => {
    expect(customMonthsIssue({ monitoringFrequency: 'other' })?.message).toBe(
      'Vui lòng nhập số tháng',
    );
  });

  it.each([0, 2.5, 121])('rejects invalid custom months %s', (months) => {
    expect(
      customMonthsIssue({
        monitoringFrequency: 'other',
        monitoringCustomMonths: months,
      }),
    ).toBeDefined();
  });

  it('accepts a whole number of months when frequency is other', () => {
    expect(
      customMonthsIssue({
        monitoringFrequency: 'other',
        monitoringCustomMonths: 6,
      }),
    ).toBeUndefined();
  });

  it('ignores custom months when periodic monitoring is not done', () => {
    expect(
      customMonthsIssue({
        regularMonitoring: 'chua',
        monitoringFrequency: 'other',
      }),
    ).toBeUndefined();
  });
});

describe('step 2 section mapping', () => {
  it('restores a completed section and keeps defaults for null presets', () => {
    const values = fromStep2Section(BASE, {
      regularMonitoring: 'chua',
      monitoringFrequency: null,
      monitoringCustomMonths: null,
      leadershipInterest: null,
      supportNeeds: ['policy'],
    });

    expect(values).toMatchObject({
      regularMonitoring: 'chua',
      monitoringFrequency: '3m',
      monitoringCustomMonths: undefined,
      leadershipInterest: 'high',
      supportNeeds: ['policy'],
    });
  });

  it('sends empty custom months as null', () => {
    expect(toStep2Payload(BASE)).toMatchObject({
      monitoringFrequency: '3m',
      monitoringCustomMonths: null,
    });
    expect(
      toStep2Payload({
        ...BASE,
        monitoringFrequency: 'other',
        monitoringCustomMonths: 18,
      }),
    ).toMatchObject({ monitoringCustomMonths: 18 });
  });
});
