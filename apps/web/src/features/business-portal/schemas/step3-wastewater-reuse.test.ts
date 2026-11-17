import { describe, expect, it } from 'vitest';

import { step3WastewaterReuseSchema } from './step3-wastewater-reuse';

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
      influent: '285',
      effluent: '32.5',
      standard: 'Cột B',
    },
  ],
  operatingCost: '12,800',
  dischargeMode: 'direct_treatment_plant',
  reuseVolume: 150,
  reusePurposes: ['floor_cleaning', 'landscaping'],
  reusePurposeOther: '',
  qualityStandards: ['pollutant_parameters'],
  pollutantQuality: 'TSS ≤ 10 mg/L',
  industryQuality: '',
  specialQuality: '',
  maxReuseCost: 7500,
  pilotReadiness: 'support_needed',
  obstacles: [],
  obstaclesOther: '',
};

describe('step3WastewaterReuseSchema', () => {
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
        qualityStandards: [],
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
});
