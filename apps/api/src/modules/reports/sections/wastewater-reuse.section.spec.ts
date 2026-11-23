import { describe, expect, it } from 'vitest';

import { Prisma } from '@generated/prisma/client.js';

import {
  type WastewaterReuseRecord,
  toWastewaterReuseSection,
} from './wastewater-reuse.section.js';

const decimal = (value: string) => new Prisma.Decimal(value);

type Reuse = NonNullable<WastewaterReuseRecord['wastewaterReuse']>;

const reuse: Reuse = {
  desiredReuseVolumeM3PerDay: decimal('35.5'),
  reusePurpose: ['landscaping', 'other:Rửa xe'],
  reuseQualityType: 'industry_standard',
  reuseQualityOtherParams: 'QCVN 40:2025/BTNMT cột A',
  maxAcceptableCostVndPerM3: decimal('12000'),
  pilotReadinessLevel: 'not_ready',
  barrierCodes: ['investment_cost', 'other:Thiếu mặt bằng'],
};

const record: WastewaterReuseRecord = {
  wastewater: {
    flowRate: decimal('120.25'),
    wwtpCapacity: decimal('150'),
    operatingCost: '8.500.000 VND/tháng',
    connectionStatus: 'direct_treatment_plant',
    hasReuseDemand: true,
  },
  wastewaterStageAllocations: [
    { stageName: 'Rửa nguyên liệu', percentage: decimal('60') },
    { stageName: 'Làm mát', percentage: decimal('40') },
  ],
  wastewaterTreatmentSystems: [
    { systemName: 'Hệ 1', capacityM3PerDay: decimal('100') },
    { systemName: 'Hệ 2', capacityM3PerDay: null },
  ],
  wastewaterParameters: [
    {
      parameterName: 'COD',
      unit: 'mg/L',
      inputValue: decimal('450.5'),
      outputValue: decimal('0'),
      note: 'QCVN 40 cột B',
    },
    {
      parameterName: 'pH',
      unit: null,
      inputValue: null,
      outputValue: null,
      note: null,
    },
  ],
  wastewaterReuse: reuse,
};

describe('toWastewaterReuseSection', () => {
  it('reads every field of a completed step 3 with reuse demand', () => {
    expect(toWastewaterReuseSection(record)).toEqual({
      wastewaterFlow: 120.25,
      processRows: [
        { stage: 'Rửa nguyên liệu', percentage: 60 },
        { stage: 'Làm mát', percentage: 40 },
      ],
      treatmentCapacity: 150,
      treatmentSystems: [
        { name: 'Hệ 1', capacity: 100 },
        { name: 'Hệ 2', capacity: null },
      ],
      pollutants: [
        {
          parameter: 'COD',
          unit: 'mg/L',
          influent: 450.5,
          effluent: 0,
          standard: 'QCVN 40 cột B',
        },
        {
          parameter: 'pH',
          unit: '',
          influent: null,
          effluent: null,
          standard: '',
        },
      ],
      operatingCost: '8.500.000 VND/tháng',
      dischargeMode: 'direct_treatment_plant',
      reuseDemand: 'yes',
      reuseVolume: 35.5,
      reusePurposes: ['landscaping', 'other'],
      reusePurposeOther: 'Rửa xe',
      qualityStandard: 'industry_standard',
      pollutantQuality: '',
      industryQuality: 'QCVN 40:2025/BTNMT cột A',
      specialQuality: '',
      maxReuseCost: 12000,
      pilotReadiness: 'not_ready',
      obstacles: ['investment_cost', 'other'],
      obstaclesOther: 'Thiếu mặt bằng',
    });
  });

  it.each([
    ['pollutant_parameters', 'pollutantQuality'],
    ['special', 'specialQuality'],
  ] as const)(
    'returns the quality text in the field of the %s standard',
    (standard, field) => {
      const section = toWastewaterReuseSection({
        ...record,
        wastewaterReuse: { ...reuse, reuseQualityType: standard },
      });
      expect(section[field]).toBe('QCVN 40:2025/BTNMT cột A');
      expect(section.industryQuality).toBe('');
    },
  );

  it('reads every reuse field as empty without reuse demand', () => {
    const section = toWastewaterReuseSection({
      ...record,
      wastewater: { ...record.wastewater!, hasReuseDemand: false },
      wastewaterReuse: null,
    });
    expect(section).toMatchObject({
      reuseDemand: 'no',
      reuseVolume: null,
      reusePurposes: [],
      reusePurposeOther: '',
      qualityStandard: null,
      pollutantQuality: '',
      industryQuality: '',
      specialQuality: '',
      maxReuseCost: null,
      pilotReadiness: null,
      obstacles: [],
      obstaclesOther: '',
    });
  });

  it('returns null for codes stored with an unknown value', () => {
    const section = toWastewaterReuseSection({
      ...record,
      wastewater: { ...record.wastewater!, connectionStatus: 'Đã đấu nối' },
      wastewaterReuse: {
        ...reuse,
        reuseQualityType: 'Khác',
        pilotReadinessLevel: 'Sẵn sàng',
      },
    });
    expect(section).toMatchObject({
      dischargeMode: null,
      qualityStandard: null,
      pilotReadiness: null,
      pollutantQuality: '',
      industryQuality: '',
      specialQuality: '',
    });
  });

  it('returns empty values when nothing is stored', () => {
    expect(
      toWastewaterReuseSection({
        wastewater: null,
        wastewaterStageAllocations: [],
        wastewaterTreatmentSystems: [],
        wastewaterParameters: [],
        wastewaterReuse: null,
      }),
    ).toMatchObject({
      wastewaterFlow: null,
      processRows: [],
      treatmentCapacity: null,
      treatmentSystems: [],
      pollutants: [],
      operatingCost: '',
      dischargeMode: null,
      reuseDemand: null,
    });
  });
});
