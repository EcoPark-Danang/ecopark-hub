import { describe, expect, it } from 'vitest';

import {
  buildReportHistoryPath,
  parseReportHistoryQuery,
} from './report-history.server';

describe('buildReportHistoryPath', () => {
  it('serializes supported list filters without empty values', () => {
    expect(
      buildReportHistoryPath({
        page: 2,
        limit: 10,
        status: 'approved',
        search: 'Quý IV',
      }),
    ).toBe(
      '/reports/history?page=2&limit=10&status=approved&search=Qu%C3%BD+IV',
    );
  });

  it('does not expose comment or detail-only filters in the business list', () => {
    expect(buildReportHistoryPath({ page: 1, limit: 20 })).toBe(
      '/reports/history?page=1&limit=20',
    );
  });
});

describe('parseReportHistoryQuery', () => {
  it('returns normalized defaults for a valid business history URL', () => {
    expect(parseReportHistoryQuery({ status: 'approved', page: '2' })).toEqual({
      page: 2,
      limit: 20,
      status: 'approved',
    });
  });

  it('returns null for invalid or unexpected URL parameters', () => {
    expect(
      parseReportHistoryQuery({ status: 'not-a-status', unexpected: 'true' }),
    ).toBeNull();
  });
});
