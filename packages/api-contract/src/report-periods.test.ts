import {
  archiveReportPeriodRequestSchema,
  buildAnnualReportPeriods,
  createReportPeriodRequestSchema,
  generateReportPeriodsRequestSchema,
  reportCycleTypeOptionSchema,
  reportPeriodListQuerySchema,
  updateReportPeriodRequestSchema,
} from './report-periods.js';
import { describe, expect, it } from 'vitest';

describe('buildAnnualReportPeriods', () => {
  it('splits a leap year into six bimonthly periods', () => {
    const periods = buildAnnualReportPeriods(2028, ['bimonthly']);

    expect(periods).toHaveLength(6);
    expect(periods[0]).toEqual({
      name: 'Năm 2028 - Đợt 1 (2 tháng)',
      cycleType: 'bimonthly',
      startDate: '2028-01-01',
      endDate: '2028-02-29',
    });
  });

  it('names periods for every recurring cycle', () => {
    const periods = buildAnnualReportPeriods(2026, [
      'monthly',
      'bimonthly',
      'quarterly',
      'every_4_months',
      'biannual',
      'annual',
    ]);

    expect(periods).toHaveLength(28);
    const names = periods.map((period) => period.name);
    expect(names).toContain('Năm 2026 - Tháng 01');
    expect(names).toContain('Năm 2026 - Tháng 12');
    expect(names).toContain('Năm 2026 - Đợt 6 (2 tháng)');
    expect(names).toContain('Năm 2026 - Quý 4');
    expect(names).toContain('Năm 2026 - Đợt 3 (4 tháng)');
    expect(names).toContain('Năm 2026 - Bán niên 2');
    expect(names).toContain('Năm 2026 - Cả năm');
    expect(
      periods.find((period) => period.name === 'Năm 2026 - Bán niên 2'),
    ).toMatchObject({ startDate: '2026-07-01', endDate: '2026-12-31' });
  });
});

describe('generateReportPeriodsRequestSchema', () => {
  it('rejects supplementary and empty cycle lists', () => {
    expect(
      generateReportPeriodsRequestSchema.safeParse({
        year: 2026,
        cycleTypes: ['supplementary'],
      }).success,
    ).toBe(false);
    expect(
      generateReportPeriodsRequestSchema.safeParse({
        year: 2026,
        cycleTypes: [],
      }).success,
    ).toBe(false);
  });

  it('defaults skipExisting and dryRun', () => {
    expect(
      generateReportPeriodsRequestSchema.parse({
        year: 2026,
        cycleTypes: ['quarterly'],
      }),
    ).toEqual({
      year: 2026,
      cycleTypes: ['quarterly'],
      skipExisting: true,
      dryRun: false,
    });
  });
});

describe('createReportPeriodRequestSchema', () => {
  const valid = {
    name: 'Năm 2026 - Quý 1',
    cycleType: 'quarterly',
    startDate: '2026-01-01',
    endDate: '2026-03-31',
  };

  it('accepts a valid request and a supplementary cycle', () => {
    expect(createReportPeriodRequestSchema.safeParse(valid).success).toBe(true);
    expect(
      createReportPeriodRequestSchema.safeParse({
        ...valid,
        cycleType: 'supplementary',
        submissionDeadlineDate: '2026-04-15',
      }).success,
    ).toBe(true);
  });

  it('rejects endDate before startDate on the endDate path', () => {
    const result = createReportPeriodRequestSchema.safeParse({
      ...valid,
      endDate: '2025-12-31',
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path)).toContainEqual([
      'endDate',
    ]);
  });

  it('rejects a deadline before endDate on the deadline path', () => {
    const result = createReportPeriodRequestSchema.safeParse({
      ...valid,
      submissionDeadlineDate: '2026-03-30',
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path)).toContainEqual([
      'submissionDeadlineDate',
    ]);
  });
});

describe('updateReportPeriodRequestSchema', () => {
  it('rejects an empty patch', () => {
    expect(updateReportPeriodRequestSchema.safeParse({}).success).toBe(false);
  });

  it('accepts a single field and rejects cycleType', () => {
    expect(
      updateReportPeriodRequestSchema.safeParse({ name: 'Kỳ mới' }).success,
    ).toBe(true);
    expect(
      updateReportPeriodRequestSchema.safeParse({ cycleType: 'monthly' })
        .success,
    ).toBe(false);
  });
});

describe('reportPeriodListQuerySchema', () => {
  it('applies pagination defaults and coerces numeric strings', () => {
    expect(reportPeriodListQuerySchema.parse({})).toMatchObject({
      page: 1,
      limit: 20,
    });
    expect(
      reportPeriodListQuerySchema.parse({ year: '2026', limit: '100' }),
    ).toMatchObject({ year: 2026, limit: 100 });
    expect(
      reportPeriodListQuerySchema.safeParse({ limit: '101' }).success,
    ).toBe(false);
  });
});

describe('archiveReportPeriodRequestSchema', () => {
  it('accepts an optional reason up to 500 characters', () => {
    expect(archiveReportPeriodRequestSchema.safeParse({}).success).toBe(true);
    expect(
      archiveReportPeriodRequestSchema.safeParse({ reason: 'x'.repeat(501) })
        .success,
    ).toBe(false);
  });
});

describe('reportCycleTypeOptionSchema', () => {
  it('accepts a public cycle option and rejects unknown codes or extra keys', () => {
    const option = {
      id: 4,
      code: 'biannual',
      name: '6 tháng/lần',
      monthCount: 6,
    };

    expect(reportCycleTypeOptionSchema.safeParse(option).success).toBe(true);
    expect(
      reportCycleTypeOptionSchema.safeParse({
        ...option,
        code: 'supplementary',
        monthCount: null,
      }).success,
    ).toBe(true);
    expect(
      reportCycleTypeOptionSchema.safeParse({ ...option, code: 'semi_annual' })
        .success,
    ).toBe(false);
    expect(
      reportCycleTypeOptionSchema.safeParse({ ...option, extra: 1 }).success,
    ).toBe(false);
  });
});
