import { describe, expect, it } from 'vitest';

import { Prisma } from '@generated/prisma/client.js';

import {
  type EmissionsRecord,
  toEmissionsSection,
} from './emissions.section.js';

const decimal = (value: string) => new Prisma.Decimal(value);

type Emissions = NonNullable<EmissionsRecord['airEmissions']>;

const emissions: Emissions = {
  hasEmission: true,
  sourceCodes: ['boiler', 'other:Lò sấy, lò nung'],
  flowRate: decimal('12500.5'),
  hasTreatmentSystem: true,
  treatmentTechnology: 'Tháp hấp thụ',
  treatmentEfficiencyPercent: decimal('92.5'),
  operatingCostMillionVndPerMonth: decimal('38.5'),
  hasGhgCalculation: true,
  co2Emission: decimal('1520.75'),
  measureCodes: ['energy_saving', 'other:Thu hồi nhiệt khói thải'],
  reductionPotentialPercent: decimal('15'),
};

const record: EmissionsRecord = {
  airEmissions: emissions,
  airEmissionParameters: [
    { parameterName: 'Bụi tổng', value: decimal('85.2') },
    { parameterName: 'SO2', value: null },
  ],
};

describe('toEmissionsSection', () => {
  it('reads every field of a completed step 6', () => {
    expect(toEmissionsSection(record)).toEqual({
      hasEmission: 'yes',
      emissionSources: ['boiler', 'other'],
      otherSource: 'Lò sấy, lò nung',
      totalFlow: 12500.5,
      pollutants: [
        { parameter: 'Bụi tổng', concentration: 85.2 },
        { parameter: 'SO2', concentration: null },
      ],
      treatmentStatus: 'has_system',
      treatmentTechnology: 'Tháp hấp thụ',
      treatmentEfficiency: 92.5,
      treatmentCost: 38.5,
      ghgStatus: 'done',
      ghgTotal: 1520.75,
      solutions: ['energy_saving', 'other'],
      otherSolution: 'Thu hồi nhiệt khói thải',
      reductionPotential: 15,
    });
  });

  it('reads direct discharge without GHG calculation or solutions', () => {
    expect(
      toEmissionsSection({
        ...record,
        airEmissions: {
          ...emissions,
          hasTreatmentSystem: false,
          treatmentTechnology: null,
          treatmentEfficiencyPercent: null,
          operatingCostMillionVndPerMonth: null,
          hasGhgCalculation: false,
          co2Emission: null,
          measureCodes: ['none'],
          reductionPotentialPercent: null,
        },
      }),
    ).toMatchObject({
      treatmentStatus: 'direct',
      treatmentTechnology: '',
      treatmentEfficiency: null,
      treatmentCost: null,
      ghgStatus: 'no',
      ghgTotal: null,
      solutions: ['none'],
      otherSolution: '',
      reductionPotential: null,
    });
  });

  it('reads a business without emissions as empty details', () => {
    expect(
      toEmissionsSection({
        airEmissions: {
          hasEmission: false,
          sourceCodes: [],
          flowRate: null,
          hasTreatmentSystem: null,
          treatmentTechnology: null,
          treatmentEfficiencyPercent: null,
          operatingCostMillionVndPerMonth: null,
          hasGhgCalculation: null,
          co2Emission: null,
          measureCodes: [],
          reductionPotentialPercent: null,
        },
        airEmissionParameters: [],
      }),
    ).toEqual({
      hasEmission: 'no',
      emissionSources: [],
      otherSource: '',
      totalFlow: null,
      pollutants: [],
      treatmentStatus: null,
      treatmentTechnology: '',
      treatmentEfficiency: null,
      treatmentCost: null,
      ghgStatus: null,
      ghgTotal: null,
      solutions: [],
      otherSolution: '',
      reductionPotential: null,
    });
  });

  it('returns null for every radio when nothing is stored', () => {
    expect(
      toEmissionsSection({ airEmissions: null, airEmissionParameters: [] }),
    ).toMatchObject({
      hasEmission: null,
      treatmentStatus: null,
      ghgStatus: null,
      emissionSources: [],
      pollutants: [],
    });
  });
});
