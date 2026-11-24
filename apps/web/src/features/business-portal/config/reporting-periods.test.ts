import { describe, expect, it } from 'vitest';

import type { ReportSetupPeriod, ReportSummary } from '../schemas/report-setup';
import {
  describeExistingReport,
  formatReportingPeriodDeadline,
  formatReportingPeriodOption,
  isReportingPeriodSelectable,
} from './reporting-periods';

const period: ReportSetupPeriod = {
  id: 1,
  name: 'Kỳ 1',
  cycleType: 'biannual',
  startDate: '2026-01-01',
  endDate: '2026-06-30',
  // 23:59:59 on 30/06 in Vietnam time.
  submissionDeadline: '2026-06-30T16:59:59.000Z',
  status: 'open',
  archivedAt: null,
  report: null,
};

const draftReport: ReportSummary = {
  id: 9,
  status: 'draft',
  version: 3,
  currentStep: 'wastewater-reuse',
  completedSteps: ['general-production', 'environment-eco-industrial'],
};

describe('formatReportingPeriodDeadline', () => {
  it('shows the remaining days before the deadline in Vietnam time', () => {
    expect(
      formatReportingPeriodDeadline(
        period,
        new Date('2026-05-19T03:00:00.000Z'),
      ),
    ).toBe('Hạn nộp: 30/06/2026 (Còn 42 ngày)');
  });

  it('flags deadlines that are today or already past', () => {
    expect(
      formatReportingPeriodDeadline(
        period,
        new Date('2026-06-30T03:00:00.000Z'),
      ),
    ).toBe('Hạn nộp: 30/06/2026 (Hết hạn hôm nay)');
    expect(
      formatReportingPeriodDeadline(
        period,
        new Date('2026-06-30T18:00:00.000Z'),
      ),
    ).toBe('Hạn nộp: 30/06/2026 (Đã quá hạn)');
  });

  it('explains a period without a deadline', () => {
    expect(
      formatReportingPeriodDeadline(
        { submissionDeadline: null },
        new Date('2026-05-19T03:00:00.000Z'),
      ),
    ).toBe('Kỳ báo cáo chưa cấu hình hạn nộp');
  });
});

describe('isReportingPeriodSelectable', () => {
  it('lets only staff pick a closed period', () => {
    const closed = { ...period, status: 'closed' } as const;

    expect(isReportingPeriodSelectable(closed, { allowClosed: false })).toBe(
      false,
    );
    expect(isReportingPeriodSelectable(closed, { allowClosed: true })).toBe(
      true,
    );
  });

  it('never allows upcoming or archived periods', () => {
    for (const status of ['upcoming', 'archived'] as const) {
      expect(
        isReportingPeriodSelectable(
          { ...period, status },
          { allowClosed: true },
        ),
      ).toBe(false);
    }
  });

  it('blocks a period whose report is already submitted', () => {
    const submitted = {
      ...period,
      report: { ...draftReport, status: 'under_review' as const },
    };

    expect(isReportingPeriodSelectable(submitted, { allowClosed: true })).toBe(
      false,
    );
    expect(formatReportingPeriodOption(submitted)).toBe(
      'Kỳ 1 (Đã nộp, đang chờ duyệt)',
    );
  });
});

describe('describeExistingReport', () => {
  it('invites the user to resume an editable report', () => {
    expect(describeExistingReport(draftReport)).toBe(
      'Đã có báo cáo nháp cho kỳ này (đã hoàn thành 2/6 bước). Bấm để tiếp tục.',
    );
    expect(
      describeExistingReport({ ...draftReport, status: 'approved' }),
    ).toBeNull();
  });
});
