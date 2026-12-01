import { describe, expect, it } from 'vitest';

import { reportSetupPeriodSchema } from './report-setup';

const period = {
  id: 1,
  name: 'Năm 2026 - 6 tháng đầu năm',
  cycleType: 'biannual',
  startDate: '2026-01-01',
  endDate: '2026-06-30',
  submissionDeadline: '2026-06-30T16:59:59.999Z',
  status: 'open',
  archivedAt: null,
  report: null,
};

describe('reportSetupPeriodSchema', () => {
  it.each(['biannual', 'bimonthly', 'supplementary'])(
    'accepts the public cycle code %s',
    (cycleType) => {
      expect(
        reportSetupPeriodSchema.safeParse({ ...period, cycleType }).success,
      ).toBe(true);
    },
  );

  it.each(['semi_annual', 'weekly', ''])(
    'rejects the non-public cycle code "%s"',
    (cycleType) => {
      expect(
        reportSetupPeriodSchema.safeParse({ ...period, cycleType }).success,
      ).toBe(false);
    },
  );
});
