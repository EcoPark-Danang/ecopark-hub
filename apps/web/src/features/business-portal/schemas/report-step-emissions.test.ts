import { describe, expect, it } from 'vitest';

import { emissionsReportSchema } from './report-step-emissions';

describe('emissionsReportSchema', () => {
  it('rejects an efficiency outside the percentage range', () => {
    expect(() =>
      emissionsReportSchema.parse({
        hasEmission: 'yes',
        emissionSources: ['boiler'],
        otherSource: '',
        totalFlow: '1',
        stackCount: 1,
        pollutants: [{ parameter: 'TSP', concentration: '1', standard: '200' }],
        treatmentStatus: 'has_system',
        treatmentTechnology: '',
        treatmentEfficiency: 120,
        treatmentCost: 1,
        ghgStatus: 'done',
        ghgTotal: '1',
        scope1: '1',
        scope2: '1',
        solutions: [],
        otherSolution: '',
        reductionPotential: 10,
        expectedReduction: '1',
      }),
    ).toThrow();
  });
});
