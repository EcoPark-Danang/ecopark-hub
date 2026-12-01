import { describe, expect, it } from 'vitest';

import { toReviewStep6 } from './emissions.mapper';

describe('toReviewStep6', () => {
  it('maps emission answers and pollutant concentrations', () => {
    expect(
      toReviewStep6({
        hasEmission: 'yes',
        emissionSources: ['boiler'],
        otherSource: '',
        pollutants: [{ parameter: 'SO₂', concentration: 120 }],
        treatmentStatus: 'direct',
        treatmentCost: 38.5,
        ghgStatus: 'done',
        ghgTotal: 4120.5,
        solutions: ['none'],
      }),
    ).toMatchObject({
      emission: { hasEmission: true, sources: ['boiler'], sourceOther: null },
      pollutants: [{ parameter: 'SO₂', concentration: 120 }],
      treatment: { hasSystem: false, operatingCostMillionVndPerMonth: 38.5 },
      ghg: { hasCalculation: true, totalTco2e: 4120.5 },
      reduction: { measures: ['none'] },
    });
  });
});
