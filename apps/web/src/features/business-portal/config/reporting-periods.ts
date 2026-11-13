// TODO: replace with the reporting-period API once the backend exposes it.
export type ReportingPeriodStatus = 'open' | 'closed';

export type ReportingPeriodOption = {
  id: string;
  name: string;
  status: ReportingPeriodStatus;
  deadlineLabel: string;
  /** ISO date (YYYY-MM-DD) of the submission deadline. */
  submissionDeadline: string;
};

export const REPORTING_PERIODS: readonly ReportingPeriodOption[] = [
  {
    id: 'kcn-sinh-thai-2026-ky-2',
    name: 'Khảo sát KCN Sinh thái Kỳ 2 - Năm 2026',
    status: 'open',
    deadlineLabel: 'Hạn nộp đợt 2',
    submissionDeadline: '2026-12-31',
  },
  {
    id: 'kcn-sinh-thai-2026-ky-1',
    name: 'Khảo sát KCN Sinh thái Kỳ 1 - Năm 2026',
    status: 'closed',
    deadlineLabel: 'Hạn nộp đợt 1',
    submissionDeadline: '2026-06-30',
  },
];

export const REPORTING_PERIOD_STATUS_LABELS: Record<
  ReportingPeriodStatus,
  string
> = {
  open: 'Đang mở',
  closed: 'Đã đóng',
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function toUtcDay(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

export function formatReportingPeriodDeadline(
  period: ReportingPeriodOption,
  now: Date,
): string {
  const [year, month, day] = period.submissionDeadline.split('-');
  const deadline = new Date(Number(year), Number(month) - 1, Number(day));
  const daysRemaining = Math.round(
    (toUtcDay(deadline) - toUtcDay(now)) / DAY_IN_MS,
  );
  const remainingLabel =
    daysRemaining > 0
      ? `Còn ${daysRemaining} ngày`
      : daysRemaining === 0
        ? 'Hết hạn hôm nay'
        : 'Đã quá hạn';

  return `${period.deadlineLabel}: ${day}/${month}/${year} (${remainingLabel})`;
}
