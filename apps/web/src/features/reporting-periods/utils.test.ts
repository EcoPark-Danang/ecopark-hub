import { describe, expect, it } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import { describePeriodError, formatDate, toVietnamDate } from './utils';

describe('formatDate', () => {
  it('formats ISO dates as DD/MM/YYYY', () => {
    expect(formatDate('2026-05-01')).toBe('01/05/2026');
  });
});

describe('toVietnamDate', () => {
  it('converts a UTC deadline to the Asia/Ho_Chi_Minh calendar date', () => {
    expect(toVietnamDate('2026-03-31T16:59:59.999Z')).toBe('2026-03-31');
    expect(toVietnamDate('2026-03-31T17:00:00.000Z')).toBe('2026-04-01');
  });

  it('returns an empty string for a missing deadline', () => {
    expect(toVietnamDate(null)).toBe('');
  });
});

describe('describePeriodError', () => {
  it('maps overlap reasons to form fields', () => {
    const error = new ApiError({
      status: 409,
      code: 'PERIOD_OVERLAP',
      message: 'overlap',
      details: { conflicts: [{ id: 1, name: 'Kỳ A', reason: 'start_date' }] },
    });

    expect(describePeriodError(error).fieldErrors.startDate).toContain('Kỳ A');
  });

  it('maps validation issues by request field name', () => {
    const error = new ApiError({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'bad',
      details: { issues: [{ path: 'submissionDeadlineDate', message: 'x' }] },
    });

    expect(
      describePeriodError(error).fieldErrors.submissionDeadlineDate,
    ).toBeDefined();
  });

  it('falls back to the catalog message', () => {
    const error = new ApiError({
      status: 409,
      code: 'PERIOD_ARCHIVED',
      message: 'archived',
    });

    expect(describePeriodError(error)).toEqual({
      message: 'Kỳ báo cáo đã được lưu trữ.',
      fieldErrors: {},
    });
  });
});
