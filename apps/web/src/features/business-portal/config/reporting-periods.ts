import type { ReportStatus } from '@ecopark-hub/api-contract';

import type {
  ReportPeriodStatus,
  ReportSetupPeriod,
  ReportSummary,
} from '../schemas/report-setup';
import { REPORTING_STEPS } from './reporting-steps';

export const REPORTING_PERIOD_STATUS_LABELS: Record<
  ReportPeriodStatus,
  string
> = {
  upcoming: 'Sắp mở',
  open: 'Đang mở',
  closed: 'Đã đóng',
  archived: 'Đã lưu trữ',
  configuration_required: 'Chưa cấu hình hạn nộp',
};

/** Statuses that block resuming: the server answers `REPORT_IMMUTABLE`. */
const READ_ONLY_REPORT_STATUSES: ReadonlySet<ReportStatus> = new Set([
  'under_review',
  'approved',
  'overdue',
]);

const READ_ONLY_REPORT_LABELS: Partial<Record<ReportStatus, string>> = {
  under_review: 'Đã nộp, đang chờ duyệt',
  approved: 'Đã được duyệt',
  overdue: 'Đã quá hạn',
};

/**
 * Business accounts may only report on the open period; staff may also pick
 * an earlier closed period (contract section 1).
 */
export function isReportingPeriodSelectable(
  period: ReportSetupPeriod,
  { allowClosed }: { allowClosed: boolean },
): boolean {
  const statusAllowed =
    period.status === 'open' || (allowClosed && period.status === 'closed');
  return (
    statusAllowed &&
    !(period.report && READ_ONLY_REPORT_STATUSES.has(period.report.status))
  );
}

export function formatReportingPeriodOption(period: ReportSetupPeriod): string {
  const reportLabel = period.report
    ? READ_ONLY_REPORT_LABELS[period.report.status]
    : undefined;
  return `${period.name} (${reportLabel ?? REPORTING_PERIOD_STATUS_LABELS[period.status]})`;
}

export function describeExistingReport(report: ReportSummary): string | null {
  if (READ_ONLY_REPORT_STATUSES.has(report.status)) return null;

  const completed = `${report.completedSteps.length}/${REPORTING_STEPS.length}`;
  return report.status === 'rejected'
    ? `Báo cáo kỳ này đã bị trả lại (đã hoàn thành ${completed} bước). Bấm để tiếp tục chỉnh sửa.`
    : `Đã có báo cáo nháp cho kỳ này (đã hoàn thành ${completed} bước). Bấm để tiếp tục.`;
}

// Report calendar days follow Vietnam time, like the API's deadline checks.
const reportDayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function toReportDay(date: Date): { year: string; month: string; day: string } {
  const parts = reportDayFormatter.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value ?? '';
  return { year: part('year'), month: part('month'), day: part('day') };
}

function toUtcDay({ year, month, day }: ReturnType<typeof toReportDay>) {
  return Date.UTC(Number(year), Number(month) - 1, Number(day));
}

export function formatReportingPeriodDeadline(
  period: Pick<ReportSetupPeriod, 'submissionDeadline'>,
  now: Date,
): string {
  if (!period.submissionDeadline) return 'Kỳ báo cáo chưa cấu hình hạn nộp';

  const deadline = toReportDay(new Date(period.submissionDeadline));
  const daysRemaining = Math.round(
    (toUtcDay(deadline) - toUtcDay(toReportDay(now))) / DAY_IN_MS,
  );
  const remainingLabel =
    daysRemaining > 0
      ? `Còn ${daysRemaining} ngày`
      : daysRemaining === 0
        ? 'Hết hạn hôm nay'
        : 'Đã quá hạn';

  return `Hạn nộp: ${deadline.day}/${deadline.month}/${deadline.year} (${remainingLabel})`;
}
