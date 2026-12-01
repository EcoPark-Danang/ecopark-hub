import { describe, expect, it } from 'vitest';

import { buildStep0ReportSetupKey } from './report-form-helpers';
import type {
  ReportSetupBusiness,
  ReportSetupPeriod,
} from './schemas/report-setup';

const business: ReportSetupBusiness = {
  id: 7,
  name: 'Business A',
  taxCode: '0400000007',
};

const period: ReportSetupPeriod = {
  id: 202,
  name: 'Period 2026',
  cycleType: 'annual',
  startDate: '2026-01-01',
  endDate: '2026-12-31',
  submissionDeadline: '2026-12-31T16:59:59.000Z',
  status: 'open',
  archivedAt: null,
  report: null,
};

describe('buildStep0ReportSetupKey', () => {
  it('changes when the business context changes', () => {
    const first = buildStep0ReportSetupKey({
      businessLocked: true,
      businesses: [business],
      periods: [period],
    });
    const second = buildStep0ReportSetupKey({
      businessLocked: true,
      businesses: [{ ...business, id: 8, name: 'Business B' }],
      periods: [period],
    });

    expect(second).not.toBe(first);
  });

  it('changes when any period context changes, including its deadline', () => {
    const first = buildStep0ReportSetupKey({
      businessLocked: true,
      businesses: [business],
      periods: [period],
    });
    const second = buildStep0ReportSetupKey({
      businessLocked: true,
      businesses: [business],
      periods: [
        {
          ...period,
          name: 'Period 2026 updated',
          submissionDeadline: '2026-11-30T16:59:59.000Z',
          status: 'closed',
        },
      ],
    });

    expect(second).not.toBe(first);
  });
});
