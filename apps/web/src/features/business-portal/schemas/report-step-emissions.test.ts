import { describe, expect, it } from 'vitest';

import {
  emissionsReportSchema,
  toEmissionsPayload,
} from './report-step-emissions';

const validValues = {
  hasEmission: 'yes',
  emissionSources: ['boiler'],
  otherSource: '',
  totalFlow: 1,
  pollutants: [{ parameter: 'TSP', concentration: 1 }],
  treatmentStatus: 'has_system',
  treatmentTechnology: '',
  treatmentEfficiency: 80,
  treatmentCost: 1,
  ghgStatus: 'done',
  ghgTotal: 1,
  solutions: [],
  otherSolution: '',
  reductionPotential: 10,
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
    expect(
      emissionsReportSchema.safeParse({
        ...validValues,
        treatmentEfficiency: 120,
      }).success,
    ).toBe(false);
  });

  it('rejects legacy option codes from the removed 9-step form', () => {
    expect(
      emissionsReportSchema.safeParse({
        ...validValues,
        emissionSources: ['generator'],
      }).success,
    ).toBe(false);
    expect(
      emissionsReportSchema.safeParse({
        ...validValues,
        solutions: ['biomass'],
      }).success,
    ).toBe(false);
    expect(
      emissionsReportSchema.safeParse({
        ...validValues,
        ghgStatus: 'in_progress',
      }).success,
    ).toBe(false);
  });

  it('skips emission details when there is no emission', () => {
    expect(
      emissionsReportSchema.safeParse({
        ...validValues,
        hasEmission: 'no',
        pollutants: [],
        treatmentEfficiency: undefined,
        treatmentCost: undefined,
        reductionPotential: undefined,
      }).success,
    ).toBe(true);
  });

  it('requires at least one named pollutant when there is emission', () => {
    const result = emissionsReportSchema.safeParse({
      ...validValues,
      pollutants: [{ parameter: ' ', concentration: 1 }],
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual([
      'pollutants',
      0,
      'parameter',
    ]);
    expect(
      emissionsReportSchema.safeParse({ ...validValues, pollutants: [] })
        .success,
    ).toBe(false);
  });
});

describe('toEmissionsPayload', () => {
  it('keeps emission details when there is emission', () => {
    const values = emissionsReportSchema.parse(validValues);
    expect(toEmissionsPayload(values)).toEqual(values);
  });

  it('sends empty numbers as null', () => {
    const values = emissionsReportSchema.parse({
      ...validValues,
      totalFlow: undefined,
      ghgTotal: undefined,
      pollutants: [{ parameter: 'TSP' }],
    });

    expect(toEmissionsPayload(values)).toMatchObject({
      totalFlow: null,
      ghgTotal: null,
      pollutants: [{ parameter: 'TSP', concentration: null }],
    });
  });

  it('empties emission details when there is no emission', () => {
    const values = emissionsReportSchema.parse({
      ...validValues,
      hasEmission: 'no',
    });
    const payload = toEmissionsPayload(values);

    expect(payload).toEqual({
      hasEmission: 'no',
      emissionSources: [],
      otherSource: '',
      totalFlow: null,
      pollutants: [],
      treatmentTechnology: '',
      ghgTotal: null,
      solutions: [],
      otherSolution: '',
    });
  });
});
