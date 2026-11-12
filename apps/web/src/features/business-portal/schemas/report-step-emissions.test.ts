import { describe, expect, it } from 'vitest';

import { emissionsReportSchema } from './report-step-emissions';

const validValues = {
  hasEmission: 'yes',
  emissionSources: ['boiler'],
  otherSource: '',
  totalFlow: '1',
  pollutants: [{ parameter: 'TSP', concentration: '1', standard: '200' }],
  treatmentStatus: 'has_system',
  treatmentTechnology: '',
  treatmentEfficiency: 80,
  treatmentCost: 1,
  ghgStatus: 'done',
  ghgTotal: '1',
  scope1: '1',
  scope2: '1',
  solutions: [],
  otherSolution: '',
  reductionPotential: 10,
  expectedReduction: '1',
};

describe('emissionsReportSchema', () => {
  it('requires efficiency and cost when a treatment system exists', () => {
    const result = emissionsReportSchema.safeParse({
      ...validValues,
      treatmentEfficiency: undefined,
      treatmentCost: undefined,
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([
      'treatmentEfficiency',
      'treatmentCost',
    ]);
  });

  it('accepts missing treatment details when there is no treatment system', () => {
    expect(
      emissionsReportSchema.safeParse({
        ...validValues,
        treatmentStatus: 'direct',
        treatmentEfficiency: undefined,
        treatmentCost: undefined,
      }).success,
    ).toBe(true);
  });

  it('requires reduction potential unless no solution is applied', () => {
    expect(
      emissionsReportSchema.safeParse({
        ...validValues,
        reductionPotential: undefined,
      }).success,
    ).toBe(false);
    expect(
      emissionsReportSchema.safeParse({
        ...validValues,
        solutions: ['none'],
        reductionPotential: undefined,
      }).success,
    ).toBe(true);
  });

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
