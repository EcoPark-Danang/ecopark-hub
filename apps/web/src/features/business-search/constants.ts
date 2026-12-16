import type {
  BusinessKind,
  BusinessKindFilter,
  BusinessSearchFilters,
  PeriodType,
  SearchReportStatus,
  ThresholdUnit,
  WasteSource,
} from './types';

export const BUSINESS_KIND_LABELS: Record<BusinessKind, string> = {
  domestic: 'Trong nước',
  fdi: 'FDI',
};

export const BUSINESS_KIND_OPTIONS: readonly {
  value: BusinessKindFilter;
  label: string;
}[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'fdi', label: 'FDI' },
  { value: 'domestic', label: 'Trong nước' },
];

export const WASTE_SOURCE_OPTIONS: readonly {
  value: WasteSource;
  label: string;
  shortLabel: string;
}[] = [
  { value: 'water', label: 'Nước thải', shortLabel: 'Nước' },
  { value: 'solid', label: 'Chất thải rắn', shortLabel: 'Rắn' },
  { value: 'air', label: 'Khí thải', shortLabel: 'Khí' },
];

export const THRESHOLD_UNIT_LABELS: Record<ThresholdUnit, string> = {
  tonnes: 'tấn/năm',
  kilograms: 'kg/năm',
};

export const PERIOD_TYPE_LABELS: Record<PeriodType, string> = {
  year: 'Năm',
  q1: 'Quý I',
  q2: 'Quý II',
  q3: 'Quý III',
  q4: 'Quý IV',
};

export const REPORT_YEAR_OPTIONS = [2026, 2025, 2024] as const;

export const SEARCH_STATUS_OPTIONS: readonly {
  value: SearchReportStatus;
  label: string;
}[] = [
  { value: 'under_review', label: 'Đang thẩm định' },
  { value: 'approved', label: 'Đạt' },
  { value: 'rejected', label: 'Không đạt' },
  { value: 'overdue', label: 'Quá hạn' },
  { value: 'draft', label: 'Nháp' },
];

export const SEARCH_STATUS_LABELS = Object.fromEntries(
  SEARCH_STATUS_OPTIONS.map((option) => [option.value, option.label]),
) as Record<SearchReportStatus, string>;

export const SEARCH_STATUS_CLASSES: Record<SearchReportStatus, string> = {
  under_review:
    'border-teal-700/25 bg-teal-700/10 text-teal-800 dark:text-teal-300',
  approved:
    'border-emerald-600/25 bg-emerald-600/10 text-[#006948] dark:text-emerald-300',
  rejected: 'border-red-500/35 bg-red-500/10 text-foreground',
  overdue: 'border-border bg-muted text-foreground',
  draft: 'border-border bg-muted text-muted-foreground',
};

export const DEFAULT_BUSINESS_SEARCH_FILTERS: BusinessSearchFilters = {
  zones: [],
  industries: [],
  kind: 'all',
  wasteSources: [],
  threshold: { direction: 'above', value: '', unit: 'tonnes' },
  time: { mode: 'period', periodType: 'year', year: 2026, from: '', to: '' },
  statuses: [],
  unreadCommentsOnly: false,
};
