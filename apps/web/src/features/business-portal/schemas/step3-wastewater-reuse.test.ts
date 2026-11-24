import { describe, expect, it } from 'vitest';

import {
  type Step3WastewaterReuseValues,
  fromStep3Section,
  step3WastewaterReuseSchema,
  toStep3Payload,
  toStep3RequestData,
} from './step3-wastewater-reuse';

const validValues = {
  wastewaterFlow: 280,
  processRows: [
    { stage: 'Làm mát', percentage: 45 },
    { stage: 'Tẩy rửa', percentage: 55 },
  ],
  treatmentCapacity: 400,
  treatmentSystems: [{ name: 'Hệ 1', capacity: 150 }],
  pollutants: [
    {
      parameter: 'TSS',
      unit: 'mg/L',
      influent: 285,
      effluent: 32.5,
      standard: 'Cột B',
    },
  ],
  operatingCost: '12.800 VND/m³',
  dischargeMode: 'direct_treatment_plant',
  reuseDemand: 'yes',
  reuseVolume: 150,
  reusePurposes: ['floor_cleaning', 'landscaping'],
  reusePurposeOther: '',
  qualityStandard: 'pollutant_parameters',
  pollutantQuality: 'TSS ≤ 10 mg/L',
  industryQuality: '',
  specialQuality: '',
  maxReuseCost: 7500,
  pilotReadiness: 'support_needed',
  obstacles: [],
  obstaclesOther: '',
};

describe('step3WastewaterReuseSchema', () => {
  it('accepts pollutant values as numbers or empty', () => {
    const pollutant = validValues.pollutants[0];
    expect(
      step3WastewaterReuseSchema.safeParse({
        ...validValues,
        pollutants: [{ ...pollutant, influent: 0, effluent: null }],
      }).success,
    ).toBe(true);
  });

  it.each([
    ['a text value', '285'],
    ['a negative value', -1],
  ])('rejects %s as a pollutant value', (_label, influent) => {
    const pollutant = validValues.pollutants[0];
    expect(
      step3WastewaterReuseSchema.safeParse({
        ...validValues,
        pollutants: [{ ...pollutant, influent }],
      }).success,
    ).toBe(false);
  });

  it('keeps the operating cost as text with its units', () => {
    const result = step3WastewaterReuseSchema.safeParse({
      ...validValues,
      operatingCost: '2.000.000 VND/tháng',
    });
    expect(result.success && result.data.operatingCost).toBe(
      '2.000.000 VND/tháng',
    );
  });

  it('accepts wastewater treatment and water reuse data', () => {
    expect(step3WastewaterReuseSchema.safeParse(validValues).success).toBe(
      true,
    );
  });

  it('requires at least one reuse purpose and quality standard', () => {
    expect(
      step3WastewaterReuseSchema.safeParse({
        ...validValues,
        reusePurposes: [],
        qualityStandard: undefined,
      }).success,
    ).toBe(false);
  });

  it('requires process shares to total exactly 100%', () => {
    const result = step3WastewaterReuseSchema.safeParse({
      ...validValues,
      processRows: [
        { stage: 'Làm mát', percentage: 45 },
        { stage: 'Tẩy rửa', percentage: 25 },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      path: ['processRows'],
      message: 'Tổng tỷ lệ phân bổ theo công đoạn phải bằng 100%',
    });
  });

  it('tolerates floating point rounding in process shares', () => {
    expect(
      step3WastewaterReuseSchema.safeParse({
        ...validValues,
        processRows: [
          { stage: 'A', percentage: 33.3 },
          { stage: 'B', percentage: 33.3 },
          { stage: 'C', percentage: 33.4 },
        ],
      }).success,
    ).toBe(true);
  });

  it('skips reuse details when there is no reuse demand', () => {
    expect(
      step3WastewaterReuseSchema.safeParse({
        ...validValues,
        reuseDemand: 'no',
        reuseVolume: undefined,
        reusePurposes: [],
        qualityStandard: undefined,
        maxReuseCost: undefined,
      }).success,
    ).toBe(true);
  });

  it('requires reuse volume and cost when there is reuse demand', () => {
    const result = step3WastewaterReuseSchema.safeParse({
      ...validValues,
      reuseVolume: undefined,
      maxReuseCost: undefined,
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path)).toEqual([
      ['reuseVolume'],
      ['maxReuseCost'],
    ]);
  });
});

describe('toStep3Payload', () => {
  it('keeps reuse details when there is reuse demand', () => {
    const values = step3WastewaterReuseSchema.parse(validValues);

    expect(toStep3Payload(values)).toEqual(values);
  });

  it('keeps only the text of the selected quality standard', () => {
    const values = step3WastewaterReuseSchema.parse({
      ...validValues,
      qualityStandard: 'industry_standard',
      pollutantQuality: 'TSS ≤ 10 mg/L',
      industryQuality: 'QCVN 40:2011/BTNMT',
      specialQuality: 'EC ≤ 500',
    });

    expect(toStep3Payload(values)).toMatchObject({
      qualityStandard: 'industry_standard',
      pollutantQuality: '',
      industryQuality: 'QCVN 40:2011/BTNMT',
      specialQuality: '',
    });
  });

  it('empties reuse details when there is no reuse demand', () => {
    const values = step3WastewaterReuseSchema.parse({
      ...validValues,
      reuseDemand: 'no',
    });
    const payload = toStep3Payload(values);

    expect(payload).toMatchObject({
      reuseDemand: 'no',
      wastewaterFlow: values.wastewaterFlow,
      reusePurposes: [],
      reusePurposeOther: '',
      pollutantQuality: '',
      industryQuality: '',
      specialQuality: '',
      obstacles: [],
      obstaclesOther: '',
    });
    expect(payload).not.toHaveProperty('reuseVolume');
    expect(payload).not.toHaveProperty('maxReuseCost');
    expect(payload).not.toHaveProperty('qualityStandard');
    expect(payload).not.toHaveProperty('pilotReadiness');
  });
});

describe('step 3 section mapping', () => {
  const values = validValues as Step3WastewaterReuseValues;

  it('sends unknown capacities and empty reuse numbers as null', () => {
    const data = toStep3RequestData({
      ...values,
      treatmentSystems: [{ name: 'Hệ 1' }],
      maxReuseCost: undefined,
    });

    expect(data.treatmentSystems).toEqual([{ name: 'Hệ 1', capacity: null }]);
    expect(data).toMatchObject({ reuseVolume: 150, maxReuseCost: null });
  });

  it('omits reuse numbers without reuse demand', () => {
    const data = toStep3RequestData({ ...values, reuseDemand: 'no' });

    expect(data).not.toHaveProperty('reuseVolume');
    expect(data).not.toHaveProperty('maxReuseCost');
    expect(data).toMatchObject({ reusePurposes: [], obstacles: [] });
  });

  it('keeps an unknown capacity empty when restoring the form', () => {
    const restored = fromStep3Section(
      { ...values, qualityStandard: undefined },
      {
        treatmentSystems: [{ name: 'Hệ 1', capacity: null }],
        qualityStandard: null,
        pilotReadiness: null,
      },
    );

    expect(restored.treatmentSystems).toEqual([
      { name: 'Hệ 1', capacity: undefined },
    ]);
    expect(restored.qualityStandard).toBeUndefined();
    expect(restored.pilotReadiness).toBe('support_needed');
  });
});
