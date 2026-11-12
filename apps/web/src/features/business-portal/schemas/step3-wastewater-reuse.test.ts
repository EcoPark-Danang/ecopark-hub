import { describe, expect, it } from 'vitest';

import { step3WastewaterReuseSchema } from './step3-wastewater-reuse';

const validValues = {
  wastewaterFlow: 280,
  processRows: [{ stage: 'Làm mát', percentage: 45 }],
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
});
