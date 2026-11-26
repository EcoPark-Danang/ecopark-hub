import { RECURRING_REPORT_CYCLE_TYPES } from '@ecopark-hub/api-contract';

import type {
  RecurringReportCycleType,
  ReportCycleType,
  ReportPeriodStatus,
  ReportingPeriodStatusFilter,
} from './types';

export const REPORTING_CYCLE_CONFIG: Record<
  ReportCycleType,
  { label: string; className: string }
> = {
  quarterly: {
    label: '4 lần / năm (Quý)',
    className:
      'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300',
  },
  monthly: {
    label: '12 lần / năm (Tháng)',
    className:
      'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300',
  },
  supplementary: {
    label: 'Bổ sung',
    className:
      'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-900 dark:bg-purple-950/40 dark:text-purple-300',
  },
  biannual: {
    label: '2 lần / năm (Bán niên)',
    className:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300',
  },
  every_4_months: {
    label: '3 lần / năm (4 tháng)',
    className:
      'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300',
  },
  bimonthly: {
    label: '6 lần / năm (2 tháng)',
    className:
      'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-300',
  },
  annual: {
    label: '1 lần / năm (Niên độ)',
    className:
      'border-gray-200 bg-gray-100 text-gray-700 dark:border-gray-800 dark:bg-gray-900/60 dark:text-gray-300',
  },
};

/** Options for a single period, in the order shown in the cycle select. */
export const REPORTING_CYCLE_OPTIONS: readonly ReportCycleType[] = [
  'annual',
  'biannual',
  'every_4_months',
  'quarterly',
  'bimonthly',
  'monthly',
  'supplementary',
];

/** Recurring cycles offered by the annual generator. */
export const RECURRING_CYCLE_TYPES: readonly RecurringReportCycleType[] =
  RECURRING_REPORT_CYCLE_TYPES;

export const REPORTING_PERIOD_STATUS_CONFIG: Record<
  ReportPeriodStatus,
  { label: string; className: string }
> = {
  open: {
    label: 'Đang mở',
    className:
      'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300',
  },
  upcoming: {
    label: 'Sắp diễn ra',
    className:
      'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300',
  },
  closed: {
    label: 'Đã kết thúc',
    className:
      'border-gray-200 bg-gray-100 text-gray-700 dark:border-gray-800 dark:bg-gray-900/60 dark:text-gray-300',
  },
  archived: {
    label: 'Đã lưu trữ',
    className:
      'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300',
  },
  configuration_required: {
    label: 'Chưa cấu hình hạn nộp',
    className:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300',
  },
};

export const REPORTING_PERIOD_STATUS_FILTERS: readonly {
  value: ReportingPeriodStatusFilter;
  label: string;
}[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'open', label: 'Đang mở' },
  { value: 'upcoming', label: 'Sắp diễn ra' },
  { value: 'closed', label: 'Đã kết thúc' },
  { value: 'archived', label: 'Đã lưu trữ' },
];
