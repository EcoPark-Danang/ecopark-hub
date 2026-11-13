import { describe, expect, it } from 'vitest';

import {
  type ReportingPeriodOption,
  formatReportingPeriodDeadline,
} from './reporting-periods';

const period: ReportingPeriodOption = {
  id: 'ky-1',
  name: 'Kỳ 1',
  status: 'open',
  deadlineLabel: 'Hạn nộp đợt 1',
  submissionDeadline: '2026-06-30',
};

describe('formatReportingPeriodDeadline', () => {
  it('shows the remaining days before the deadline', () => {
    expect(formatReportingPeriodDeadline(period, new Date(2026, 4, 19))).toBe(
      'Hạn nộp đợt 1: 30/06/2026 (Còn 42 ngày)',
    );
  });

  it('flags deadlines that are today or already past', () => {
    expect(formatReportingPeriodDeadline(period, new Date(2026, 5, 30))).toBe(
      'Hạn nộp đợt 1: 30/06/2026 (Hết hạn hôm nay)',
    );
    expect(formatReportingPeriodDeadline(period, new Date(2026, 6, 1))).toBe(
      'Hạn nộp đợt 1: 30/06/2026 (Đã quá hạn)',
    );
  });
});
