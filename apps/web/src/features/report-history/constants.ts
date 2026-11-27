import type { ReportStatus } from '@ecopark-hub/api-contract';

export const REPORT_HISTORY_STATUS_TABS = [
  { value: undefined, label: 'Tất cả', countKey: 'all' },
  { value: 'draft', label: 'Nháp', countKey: 'draft' },
  { value: 'under_review', label: 'Đang thẩm định', countKey: 'under_review' },
  { value: 'approved', label: 'Đạt', countKey: 'approved' },
  { value: 'rejected', label: 'Không đạt', countKey: 'rejected' },
  { value: 'overdue', label: 'Quá hạn', countKey: 'overdue' },
] as const satisfies readonly {
  value: ReportStatus | undefined;
  label: string;
  countKey: 'all' | ReportStatus;
}[];

export const REPORT_HISTORY_STATUS_LABELS: Record<ReportStatus, string> = {
  draft: 'Nháp',
  under_review: 'Đang thẩm định',
  approved: 'Đạt',
  rejected: 'Không đạt',
  overdue: 'Quá hạn',
};

export const REPORT_HISTORY_STATUS_CLASSES: Record<ReportStatus, string> = {
  draft: 'border-slate-200 bg-slate-100 text-slate-700',
  under_review: 'border-blue-200 bg-blue-50 text-blue-700',
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  rejected: 'border-red-200 bg-red-50 text-red-700',
  overdue: 'border-amber-200 bg-amber-50 text-amber-700',
};
