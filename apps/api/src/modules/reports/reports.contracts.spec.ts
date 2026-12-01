import { describe, expect, expectTypeOf, it } from 'vitest';

import type { ReportStepKey } from '@ecopark-hub/api-contract';

import { createReportDraftSchema } from './dto/create-report-draft.dto.js';
import { parseReportReopenBody } from './dto/report-reopen.dto.js';
import { parseReportReviewBody } from './dto/report-review.dto.js';
import { parseReportStepBody } from './dto/report-step-command.dto.js';
import {
  parseReportStepIfMatch,
  reportStepRouteSchema,
} from './dto/report-step-route.dto.js';
import { parseReportSubmitBody } from './dto/report-submit.dto.js';
import { reportsSetupQuerySchema } from './dto/reports-setup-query.dto.js';
import {
  REPORT_STEP_REGISTRY,
  validateCompletePayload,
  validateDraftPayload,
} from './steps/report-step-registry.js';

describe('reports setup query contract', () => {
  it('accepts an omitted business ID and parses a decimal query parameter', () => {
    expect(reportsSetupQuerySchema.parse({})).toEqual({});
    expect(reportsSetupQuerySchema.parse({ businessId: '101' })).toEqual({
      businessId: 101,
    });
  });

  it.each([
    [''],
    ['0'],
    ['-1'],
    ['1.5'],
    ['1e2'],
    ['0x10'],
    [['101']],
    [true],
    [null],
    ['2147483648'],
  ])('rejects malformed or out-of-range business ID %j', (businessId) => {
    expect(reportsSetupQuerySchema.safeParse({ businessId }).success).toBe(
      false,
    );
  });

  it('rejects unknown query fields', () => {
    expect(reportsSetupQuerySchema.safeParse({ periodId: '202' }).success).toBe(
      false,
    );
  });
});

describe('create report draft body contract', () => {
  it('accepts only a period ID for business-owned draft creation', () => {
    expect(createReportDraftSchema.parse({ periodId: 202 })).toEqual({
      periodId: 202,
    });
  });

  it('accepts two positive integer IDs', () => {
    const body = { businessId: 101, periodId: 202 };
    expect(createReportDraftSchema.parse(body)).toEqual(body);
  });

  it.each([
    { businessId: 101 },
    { businessId: '101', periodId: 202 },
    { businessId: 101, periodId: '202' },
    { businessId: 0, periodId: 202 },
    { businessId: 101, periodId: 1.5 },
    { businessId: 101, periodId: 2_147_483_648 },
    { businessId: 101, periodId: 202, status: 'completed' },
    { periodId: 202, status: 'completed' },
  ])('rejects an invalid body %j', (body) => {
    expect(createReportDraftSchema.safeParse(body).success).toBe(false);
  });
});

describe('report step mutation transport contract', () => {
  const stepKey = 'general-production';

  it('parses a positive decimal route ID and strong version tag', () => {
    expect(reportStepRouteSchema.parse({ reportId: '42', stepKey })).toEqual({
      reportId: 42,
      stepKey,
    });
    expect(parseReportStepIfMatch('"5"')).toBe(5);
  });

  it.each(
    ['0', '-1', '1.5', '1e2', '0x10', '2147483648', '', ['1']].map(
      (reportId) => ({ reportId }),
    ),
  )('rejects invalid route ID $reportId', ({ reportId }) => {
    expect(reportStepRouteSchema.safeParse({ reportId, stepKey }).success).toBe(
      false,
    );
  });

  it('distinguishes an absent version header', () => {
    expect(() => parseReportStepIfMatch(undefined)).toThrow(
      expect.objectContaining({
        code: 'PRECONDITION_REQUIRED',
        status: 428,
        details: { requiredHeader: 'If-Match' },
      }),
    );
  });

  it.each(
    [
      '5',
      '"0"',
      '"-1"',
      '"1.5"',
      '"1e2"',
      '"05"',
      '""',
      '"2147483648"',
      'W/"5"',
      '*',
      '"5", "6"',
      '',
      ['"5"'],
    ].map((value) => ({ value })),
  )('rejects the malformed If-Match header $value', ({ value }) => {
    expect(() => parseReportStepIfMatch(value)).toThrow(
      expect.objectContaining({ name: 'ZodError' }),
    );
  });

  it.each(['general_production', 'wastewater_reuse', 'unknown'])(
    'rejects non-public step key %s',
    (invalidKey) => {
      expect(
        reportStepRouteSchema.safeParse({ reportId: '1', stepKey: invalidKey })
          .success,
      ).toBe(false);
    },
  );

  it('accepts exactly one data property', () => {
    const body = { data: { phone: '0900000000' } };
    const rawByteLength = Buffer.byteLength(JSON.stringify(body));
    expect(parseReportStepBody(body, rawByteLength)).toEqual(body);
    for (const invalid of [
      {},
      { data: undefined },
      { ...body, expectedVersion: 5 },
      [body],
      null,
    ]) {
      expect(() => parseReportStepBody(invalid, rawByteLength)).toThrow(
        expect.objectContaining({ name: 'ZodError' }),
      );
    }
  });

  it('counts legal JSON whitespace and multibyte text at the raw 256 KiB boundary', () => {
    const body = { data: { environmentalDamageCost: 'ế' } };
    const json = JSON.stringify(body);
    const boundary = json + ' '.repeat(262_144 - Buffer.byteLength(json));
    const oversized = boundary + '\n';
    expect(Buffer.byteLength(boundary)).toBe(262_144);
    expect(Buffer.byteLength(oversized)).toBe(262_145);
    expect(JSON.parse(oversized)).toEqual(body);
    expect(
      parseReportStepBody(JSON.parse(boundary), Buffer.byteLength(boundary)),
    ).toEqual(body);
    expect(() =>
      parseReportStepBody(JSON.parse(oversized), Buffer.byteLength(oversized)),
    ).toThrow(
      expect.objectContaining({
        name: 'ZodError',
        issues: expect.arrayContaining([
          expect.objectContaining({ maximum: 262_144 }),
        ]),
      }),
    );
  });
});

describe('report submit transport contract', () => {
  it('accepts only explicit confirmation', () => {
    expect(parseReportSubmitBody({ confirmation: true })).toEqual({
      confirmation: true,
    });
  });

  it.each([
    false,
    undefined,
    null,
    {},
    { confirmation: false },
    { confirmation: true, reportId: 42 },
    [{ confirmation: true }],
  ])('rejects an invalid submit body %j', (body) => {
    expect(() => parseReportSubmitBody(body)).toThrow(
      expect.objectContaining({ name: 'ZodError' }),
    );
  });
});

describe('report reopen transport contract', () => {
  it('accepts and trims a non-empty reason', () => {
    expect(parseReportReopenBody({ reason: '  Corrected figures.  ' })).toEqual(
      { reason: 'Corrected figures.' },
    );
  });

  it.each([
    undefined,
    null,
    {},
    { reason: '' },
    { reason: '   ' },
    { reason: 42 },
    { reason: 'x'.repeat(1001) },
    { reason: 'Valid reason', extra: true },
    ['Valid reason'],
  ])('rejects an invalid reopen body %j', (body) => {
    expect(() => parseReportReopenBody(body)).toThrow(
      expect.objectContaining({ name: 'ZodError' }),
    );
  });
});

describe('report review transport contract', () => {
  it('accepts approval without a comment and trims a conclusion comment', () => {
    expect(parseReportReviewBody({ decision: 'approved' })).toEqual({
      decision: 'approved',
    });
    expect(
      parseReportReviewBody({
        decision: 'rejected',
        comment: '  Missing data  ',
      }),
    ).toEqual({ decision: 'rejected', comment: 'Missing data' });
  });

  it.each([
    { decision: 'pending' },
    { decision: 'rejected' },
    { decision: 'approved', extra: true },
    { decision: 'rejected', comment: '   ' },
  ])('rejects invalid review payload %#', (body) => {
    expect(() => parseReportReviewBody(body)).toThrow(
      expect.objectContaining({ name: 'ZodError' }),
    );
  });
});

describe('report step payload contract', () => {
  const generalProduction = {
    contactName: 'Nguyen Van A',
    phone: '0900000000',
    productionField: 'Metal production',
    totalEmployees: 100,
    officialEmployees: 75,
    materials: '  Thép cán nóng (350 tấn/tháng)\n  + phụ gia  ',
    capacityQuantity: 350,
    capacityUnit: 'tấn/tháng',
    cleanWaterSource: 'Utility',
    cleanWaterMonthly: 500,
    gridElectricityMonthly: 1000,
    electricityCostMonthly: 0,
  };
  const environment = {
    environmentalDocument: 'da_co',
    environmentalPermit: 'da_cap',
    iso14001: 'da_chung_nhan',
    cleanProduction: 'da_trien_khai',
    regularMonitoring: 'chua',
    automaticConnection: 'co',
    eipKnowledge: 'well_known',
    leadershipInterest: 'medium',
    readinessJoin: 'no',
    supportNeeds: [],
  };
  const wastewater = {
    wastewaterFlow: 10,
    processRows: [{ stage: 'Production', percentage: 99.99 }],
    treatmentCapacity: 0,
    treatmentSystems: [{ name: 'Tank', capacity: null }],
    pollutants: [
      {
        parameter: 'TSS',
        unit: 'mg/L',
        influent: 0,
        effluent: null,
        standard: '',
      },
    ],
    dischargeMode: 'no_connection',
    reuseDemand: 'no',
  };
  const solidWaste = {
    ordinaryWaste: 0,
    hazardousWaste: 0,
    byproductWaste: 0,
    ordinaryGroups: {
      organic: { rows: [] },
      recyclable: { rows: [] },
      productionScrap: { rows: [] },
      other: { rows: [] },
    },
    hazardousRows: [{ category: 'Oil', amount: 0, handling: '' }],
    storageArea: 0,
    equipment: [{ name: 'Bin', ordinaryCount: 1, hazardousCount: 0, note: '' }],
    ordinaryContract: 'not_signed',
    hazardousContract: 'not_signed',
  };
  const byproduct = {
    hasExchanged: 'no',
    demandRows: [{ material: 'Steel', purpose: '' }],
    sharePublic: false,
    barriers: [],
    platformFeatures: [],
  };
  const emissions = { hasEmission: 'no' };

  const steps = [
    ['general-production', 'general_production', generalProduction],
    ['environment-eco-industrial', 'environment_eco_industrial', environment],
    ['wastewater-reuse', 'wastewater_reuse', wastewater],
    ['solid-waste', 'solid_waste', solidWaste],
    ['byproduct-exchange', 'byproduct_exchange', byproduct],
    ['emissions', 'emissions', emissions],
  ] as const satisfies readonly (readonly [ReportStepKey, string, object])[];

  it('keeps the six public keys, Prisma keys and normalizers in order', () => {
    expect(
      REPORT_STEP_REGISTRY.map(({ publicKey, internalKey, normalizer }) => [
        publicKey,
        internalKey,
        normalizer,
      ]),
    ).toEqual(
      steps.map(([publicKey, internalKey]) => [
        publicKey,
        internalKey,
        publicKey,
      ]),
    );
  });

  it.each(steps)(
    'accepts %s and its complete payload',
    (stepKey, _, payload) => {
      expect(
        reportStepRouteSchema.parse({ reportId: '1', stepKey }).stepKey,
      ).toBe(stepKey);
      expect(validateCompletePayload(stepKey, payload)).toEqual(payload);
      expect(validateDraftPayload(stepKey, {})).toEqual({});
      expect(() => validateCompletePayload(stepKey, {})).toThrow();
    },
  );

  it('returns the complete payload type for each literal public key', () => {
    const production = validateCompletePayload(
      'general-production',
      generalProduction,
    );
    expectTypeOf(production)
      .toHaveProperty('capacityQuantity')
      .toEqualTypeOf<number>();
    expectTypeOf(production)
      .toHaveProperty('capacityUnit')
      .toEqualTypeOf<string>();
    const air = validateCompletePayload('emissions', emissions);
    expectTypeOf(air)
      .toHaveProperty('hasEmission')
      .toEqualTypeOf<'yes' | 'no'>();
  });

  it('checks the same custom interval only when monitoring is on and uses a custom frequency', () => {
    const customInterval = {
      ...environment,
      monitoringFrequency: 'other',
      monitoringCustomMonths: 121,
    };
    expect(
      validateCompletePayload('environment-eco-industrial', customInterval),
    ).toEqual(customInterval);
    const presetInterval = {
      ...customInterval,
      regularMonitoring: 'co',
      monitoringFrequency: '3m',
    };
    expect(
      validateCompletePayload('environment-eco-industrial', presetInterval),
    ).toEqual(presetInterval);
    const activeInterval = { ...customInterval, regularMonitoring: 'co' };
    expect(
      validateDraftPayload('environment-eco-industrial', activeInterval),
    ).toEqual(activeInterval);
    expect(() =>
      validateCompletePayload('environment-eco-industrial', activeInterval),
    ).toThrow(
      expect.objectContaining({
        issues: expect.arrayContaining([
          expect.objectContaining({ path: ['monitoringCustomMonths'] }),
        ]),
      }),
    );
  });

  it('rejects a positive wastewater flow smaller than the stored decimal scale', () => {
    expect(() =>
      validateCompletePayload('wastewater-reuse', {
        ...wastewater,
        wastewaterFlow: 1e-20,
      }),
    ).toThrow(
      expect.objectContaining({
        issues: expect.arrayContaining([
          expect.objectContaining({ path: ['wastewaterFlow'] }),
        ]),
      }),
    );
    expect(
      validateCompletePayload('wastewater-reuse', {
        ...wastewater,
        wastewaterFlow: 0.0001,
      }),
    ).toMatchObject({ wastewaterFlow: 0.0001 });
  });

  it('rejects an over-precision capacity even at large magnitudes', () => {
    expect(() =>
      validateDraftPayload('general-production', {
        capacityQuantity: 100000000000.00002,
      }),
    ).toThrow(
      expect.objectContaining({
        issues: expect.arrayContaining([
          expect.objectContaining({ path: ['capacityQuantity'] }),
        ]),
      }),
    );
    expect(
      validateDraftPayload('general-production', {
        capacityQuantity: 100000000000.0001,
      }),
    ).toEqual({ capacityQuantity: 100000000000.0001 });
  });

  it.each([
    [
      'environment-eco-industrial',
      {
        ...environment,
        regularMonitoring: 'co',
        monitoringFrequency: 'other',
        monitoringCustomMonths: 120,
      },
    ],
    [
      'wastewater-reuse',
      {
        ...wastewater,
        reuseDemand: 'yes',
        reuseVolume: 0.0001,
        reusePurposes: ['other'],
        reusePurposeOther: 'Boiler feed',
        qualityStandard: 'special',
        maxReuseCost: 0,
        pilotReadiness: 'not_ready',
      },
    ],
    [
      'emissions',
      {
        hasEmission: 'yes',
        pollutants: [{ parameter: 'NOx', concentration: null }],
        treatmentStatus: 'has_system',
        treatmentEfficiency: 95.01,
        treatmentCost: 0,
        ghgStatus: 'no',
        solutions: ['none'],
      },
    ],
  ] as const)(
    'accepts populated conditional fields for %s',
    (stepKey, payload) => {
      expect(validateCompletePayload(stepKey, payload)).toEqual(payload);
    },
  );

  it('preserves partial nested objects, rows and empty typed draft fields', () => {
    const productionDraft = { capacityUnit: '', contactName: '  A  ' };
    expect(validateDraftPayload('general-production', productionDraft)).toEqual(
      productionDraft,
    );
    const wasteDraft = {
      ordinaryGroups: { recyclable: { rows: [{ amount: 0 }] } },
    };
    expect(validateDraftPayload('solid-waste', wasteDraft)).toEqual(wasteDraft);
    const waterDraft = {
      processRows: [{ stage: '' }, { percentage: 20 }],
      pollutants: [],
    };
    expect(validateDraftPayload('wastewater-reuse', waterDraft)).toEqual(
      waterDraft,
    );
    expect(validateDraftPayload('emissions', { hasEmission: 'yes' })).toEqual({
      hasEmission: 'yes',
    });
  });

  it.each([
    ['general-production', { capacityQuantity: '12' }],
    ['general-production', { capacityUnit: 'a'.repeat(101) }],
    ['general-production', { materials: { value: 350, unit: 'tấn/tháng' } }],
    ['general-production', { electricityCostMonthly: 0.001 }],
    ['general-production', { totalEmployees: 1.5 }],
    ['environment-eco-industrial', { supportNeeds: ['unknown'] }],
    ['wastewater-reuse', { processRows: [{ percentage: 101 }] }],
    [
      'solid-waste',
      { ordinaryGroups: { recyclable: { rows: [{ amount: '5' }] } } },
    ],
    ['byproduct-exchange', { exchangePartners: [{ frequency: 'yearly' }] }],
    ['emissions', { treatmentStatus: 'unknown' }],
  ] as const)('rejects invalid draft fields for %s', (stepKey, payload) => {
    expect(() => validateDraftPayload(stepKey, payload)).toThrow(
      expect.objectContaining({ name: 'ZodError' }),
    );
  });

  it.each([
    [
      'general-production',
      { ...generalProduction, capacityUnit: '' },
      'capacityUnit',
    ],
    [
      'general-production',
      { ...generalProduction, materials: '  ' },
      'materials',
    ],
    [
      'general-production',
      { ...generalProduction, otherFuelMonthly: 0 },
      'otherFuelUnit',
    ],
    [
      'environment-eco-industrial',
      { ...environment, regularMonitoring: 'co' },
      'monitoringFrequency',
    ],
    [
      'environment-eco-industrial',
      { ...environment, regularMonitoring: 'co', monitoringFrequency: 'other' },
      'monitoringCustomMonths',
    ],
    [
      'wastewater-reuse',
      {
        ...wastewater,
        processRows: [{ stage: 'Production', percentage: 99.98 }],
      },
      'processRows',
    ],
    ['wastewater-reuse', { ...wastewater, reuseDemand: 'yes' }, 'reuseVolume'],
    [
      'byproduct-exchange',
      { ...byproduct, barriers: ['other'] },
      'barrierOther',
    ],
    ['emissions', { hasEmission: 'yes' }, 'pollutants'],
    [
      'emissions',
      { hasEmission: 'yes', solutions: ['none', 'energy_saving'] },
      'solutions',
    ],
  ] as const)(
    'reports an invalid complete field for %s: %o (%s)',
    (stepKey, payload, path) => {
      expect(() => validateCompletePayload(stepKey, payload)).toThrow(
        expect.objectContaining({
          issues: expect.arrayContaining([
            expect.objectContaining({ path: path.split('.') }),
          ]),
        }),
      );
    },
  );
});
