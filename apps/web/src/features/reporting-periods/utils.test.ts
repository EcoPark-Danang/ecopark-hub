import { describe, expect, it } from 'vitest';

import { RECURRING_CYCLE_TYPES } from './constants';
import {
  buildAnnualReportingPeriods,
  formatDate,
  getReportingPeriodStatus,
} from './utils';

describe('buildAnnualReportingPeriods', () => {
  it('creates 28 periods for all recurring cycles', () => {
    expect(
      buildAnnualReportingPeriods(2027, RECURRING_CYCLE_TYPES),
    ).toHaveLength(28);
  });

  it('splits quarters into contiguous month ranges', () => {
    expect(buildAnnualReportingPeriods(2027, ['quarterly'])).toEqual([
      expect.objectContaining({
        name: 'Năm 2027 - Quý 1',
        startDate: '2027-01-01',
        endDate: '2027-03-31',
      }),
      expect.objectContaining({
        startDate: '2027-04-01',
        endDate: '2027-06-30',
      }),
      expect.objectContaining({
        startDate: '2027-07-01',
        endDate: '2027-09-30',
      }),
      expect.objectContaining({
        name: 'Năm 2027 - Quý 4',
        startDate: '2027-10-01',
        endDate: '2027-12-31',
      }),
    ]);
  });

  it('handles leap-year February for monthly cycles', () => {
    const [, february] = buildAnnualReportingPeriods(2028, ['monthly']);
    expect(february).toMatchObject({
      name: 'Năm 2028 - Tháng 02',
      endDate: '2028-02-29',
    });
  });
});

describe('getReportingPeriodStatus', () => {
  it('derives status from today', () => {
    expect(
      getReportingPeriodStatus('2026-01-01', '2026-12-31', '2026-06-01'),
    ).toBe('open');
    expect(
      getReportingPeriodStatus('2027-01-01', '2027-12-31', '2026-06-01'),
    ).toBe('upcoming');
    expect(
      getReportingPeriodStatus('2025-01-01', '2025-12-31', '2026-06-01'),
    ).toBe('closed');
  });
});

describe('formatDate', () => {
  it('formats ISO dates as DD/MM/YYYY', () => {
    expect(formatDate('2026-05-01')).toBe('01/05/2026');
  });
});
