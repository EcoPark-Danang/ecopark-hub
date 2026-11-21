import { describe, expect, it } from 'vitest';

import { createReportDraftSchema } from './dto/create-report-draft.dto.js';
import { reportsSetupQuerySchema } from './dto/reports-setup-query.dto.js';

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
  it('accepts two positive integer IDs', () => {
    const body = { businessId: 101, periodId: 202 };
    expect(createReportDraftSchema.parse(body)).toEqual(body);
  });

  it.each([
    { businessId: 101 },
    { periodId: 202 },
    { businessId: '101', periodId: 202 },
    { businessId: 101, periodId: '202' },
    { businessId: 0, periodId: 202 },
    { businessId: 101, periodId: 1.5 },
    { businessId: 101, periodId: 2_147_483_648 },
    { businessId: 101, periodId: 202, status: 'completed' },
  ])('rejects an invalid body %j', (body) => {
    expect(createReportDraftSchema.safeParse(body).success).toBe(false);
  });
});
