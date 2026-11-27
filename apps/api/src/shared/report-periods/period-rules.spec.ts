import { describe, expect, it } from 'vitest';

import {
  endOfVnDay,
  formatIsoDate,
  getPeriodStatus,
  parseIsoDate,
  reportCalendarDate,
  toDbCycleCode,
  toPublicCycleCode,
  vnYear,
} from './period-rules.js';

describe('period rules', () => {
  it('stores a deadline date as the end of the Vietnam day', () => {
    expect(endOfVnDay('2026-03-31').toISOString()).toBe(
      '2026-03-31T16:59:59.999Z',
    );
  });

  it('parses and formats ISO dates as UTC midnight', () => {
    expect(parseIsoDate('2026-07-01').toISOString()).toBe(
      '2026-07-01T00:00:00.000Z',
    );
    expect(formatIsoDate(parseIsoDate('2028-02-29'))).toBe('2028-02-29');
  });

  it('derives the Vietnam calendar date and year', () => {
    expect(
      reportCalendarDate(new Date('2026-06-30T17:00:00Z')).toISOString(),
    ).toBe('2026-07-01T00:00:00.000Z');
    expect(vnYear(new Date('2026-12-31T17:30:00Z'))).toBe(2027);
  });

  describe('getPeriodStatus', () => {
    const deadline = endOfVnDay('2026-12-31');
    const period = {
      archivedAt: null,
      submissionDeadline: deadline,
      startDate: parseIsoDate('2026-07-01'),
    };

    it('is upcoming until the Vietnam start day begins', () => {
      expect(
        getPeriodStatus(period, new Date('2026-06-30T16:59:59.999Z')),
      ).toBe('upcoming');
      expect(
        getPeriodStatus(period, new Date('2026-06-30T17:00:00.000Z')),
      ).toBe('open');
    });

    it('stays open through the deadline and closes after it', () => {
      expect(getPeriodStatus(period, deadline)).toBe('open');
      expect(getPeriodStatus(period, new Date(deadline.getTime() + 1))).toBe(
        'closed',
      );
    });

    it('prefers archived, then configuration_required', () => {
      expect(
        getPeriodStatus({ ...period, archivedAt: new Date() }, deadline),
      ).toBe('archived');
      expect(
        getPeriodStatus({ ...period, submissionDeadline: null }, deadline),
      ).toBe('configuration_required');
    });
  });

  it('maps cycle codes between DB and public vocabularies', () => {
    expect(toPublicCycleCode('semi_annual')).toBe('biannual');
    expect(toDbCycleCode('biannual')).toBe('semi_annual');
    for (const code of [
      'monthly',
      'bimonthly',
      'quarterly',
      'every_4_months',
      'semi_annual',
      'annual',
      'supplementary',
    ] as const) {
      expect(toDbCycleCode(toPublicCycleCode(code))).toBe(code);
    }
  });
});
