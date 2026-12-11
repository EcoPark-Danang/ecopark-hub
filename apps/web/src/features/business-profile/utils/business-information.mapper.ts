import type {
  AIR_EMISSION_SOURCE_CODES,
  DISCHARGE_MODE_CODES,
  EMISSION_REDUCTION_MEASURE_CODES,
  EmissionsSection,
  EnvironmentEcoIndustrialSection,
  GeneralProductionSection,
  MONITORING_FREQUENCY_CODES,
  ORDINARY_WASTE_GROUP_KEYS,
  REUSE_PURPOSE_CODES,
  ReportHistoryCounts,
  ReportHistoryListItem,
  ReportStatus,
  ReportStepKey,
  SolidWasteSection,
  WastewaterReuseSection,
} from '@ecopark-hub/api-contract';

import type { ReportDetail } from '@/features/business-portal/schemas/report-detail';

import type { BusinessPortal } from '../schemas';
import type {
  BusinessInformationAccount,
  BusinessInformationData,
  BusinessInformationReporter,
} from '../types';

export const EMPTY_INFO_VALUE = '—';

const REPORT_TIME_ZONE = 'Asia/Ho_Chi_Minh';

const numberFormatter = new Intl.NumberFormat('vi-VN', {
  maximumFractionDigits: 2,
});

const REPORT_PRIORITY: Record<ReportStatus, number> = {
  approved: 0,
  under_review: 1,
  rejected: 2,
  draft: 3,
  overdue: 4,
};

export const OPERATING_STATUS_LABELS: Record<
  BusinessPortal['operatingStatus'],
  string
> = {
  active: 'Đang hoạt động',
  temporarily_closed: 'Tạm ngừng',
  closed: 'Đã đóng cửa',
};

export const OPERATING_STATUS_CLASSES: Record<
  BusinessPortal['operatingStatus'],
  string
> = {
  active:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
  temporarily_closed:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
  closed:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300',
};

export const MONITORING_FREQUENCY_LABELS: Record<
  (typeof MONITORING_FREQUENCY_CODES)[number],
  string
> = {
  '3m': '1 lần / 3 tháng',
  '4m': '1 lần / 4 tháng',
  '6m': '1 lần / 6 tháng',
  '12m': '1 lần / năm',
  other: 'Tần suất khác',
};

export const DISCHARGE_MODE_LABELS: Record<
  (typeof DISCHARGE_MODE_CODES)[number],
  string
> = {
  direct_treatment_plant: 'Trực tiếp về trạm XLNT tập trung KCN',
  no_connection: 'Không đấu nối',
  receiving_water: 'Xả thải sau xử lý ra nguồn tiếp nhận',
};

export const REUSE_PURPOSE_LABELS: Record<
  Exclude<(typeof REUSE_PURPOSE_CODES)[number], 'other'>,
  string
> = {
  floor_cleaning: 'Vệ sinh sàn xưởng & rửa bãi',
  landscaping: 'Tưới cây xanh',
  cooling_tower: 'Tháp giải nhiệt tuần hoàn',
  main_production: 'Cấp lại dây chuyền sản xuất chính',
  fire_water: 'Hồ điều hòa & nước cứu hỏa',
};

export const ORDINARY_WASTE_GROUP_LABELS: Record<
  (typeof ORDINARY_WASTE_GROUP_KEYS)[number],
  string
> = {
  organic: 'Nhóm Hữu cơ',
  recyclable: 'Nhóm Tái chế',
  productionScrap: 'Phế phẩm sản xuất',
  other: 'Nhóm Khác',
};

export const AIR_EMISSION_SOURCE_LABELS: Record<
  Exclude<(typeof AIR_EMISSION_SOURCE_CODES)[number], 'other'>,
  string
> = {
  boiler: 'Lò hơi',
  fuel_combustion: 'Đốt nhiên liệu',
  coating: 'Sơn / phun phủ',
  chemical: 'Sản xuất hóa chất',
};

export const EMISSION_REDUCTION_MEASURE_LABELS: Record<
  Exclude<(typeof EMISSION_REDUCTION_MEASURE_CODES)[number], 'other' | 'none'>,
  string
> = {
  energy_saving: 'Tiết kiệm năng lượng',
  heat_reuse: 'Tái sử dụng nhiệt',
  renewable_energy: 'Năng lượng tái tạo',
  gas_recovery: 'Thu hồi khí',
};

export function formatInfoNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return EMPTY_INFO_VALUE;
  }

  return numberFormatter.format(value);
}

export function formatInfoWithUnit(
  value: number | null | undefined,
  unit: string,
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return EMPTY_INFO_VALUE;
  }

  const trimmedUnit = unit.trim();
  const formatted = numberFormatter.format(value);

  return trimmedUnit ? `${formatted} ${trimmedUnit}` : formatted;
}

export function formatInfoDate(
  value: Date | string | null | undefined,
): string {
  if (!value) return EMPTY_INFO_VALUE;

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return EMPTY_INFO_VALUE;

  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: REPORT_TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatInfoDateTime(
  value: Date | string | null | undefined,
): string {
  if (!value) return EMPTY_INFO_VALUE;

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return EMPTY_INFO_VALUE;

  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: REPORT_TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

export function nonEmptyText(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Picks the most authoritative report from the history list (already sorted by
 * `updatedAt desc, id desc` from the API): approved > under_review > rejected
 * > draft > overdue.
 */
export function selectReferenceReport(
  items: readonly ReportHistoryListItem[],
): ReportHistoryListItem | null {
  if (items.length === 0) return null;

  let best: ReportHistoryListItem | null = null;

  for (const item of items) {
    if (!best || REPORT_PRIORITY[item.status] < REPORT_PRIORITY[best.status]) {
      best = item;
    }
  }

  return best;
}

type SectionMap = {
  'general-production': GeneralProductionSection;
  'environment-eco-industrial': EnvironmentEcoIndustrialSection;
  'wastewater-reuse': WastewaterReuseSection;
  'solid-waste': SolidWasteSection;
  emissions: EmissionsSection;
};

/**
 * Only completed steps guarantee the canonical section contract shape; a draft
 * step holds partial raw form data and is omitted from the read-only summary.
 */
export function readCompletedSection<K extends keyof SectionMap>(
  detail: ReportDetail | null,
  stepKey: K,
): SectionMap[K] | null {
  if (!detail) return null;
  const progress = detail.progress[stepKey as ReportStepKey];
  const section = detail.sections[stepKey as ReportStepKey];

  if (progress.status !== 'completed' || !section) {
    return null;
  }

  return section as unknown as SectionMap[K];
}

function buildReporter(
  generalProduction: GeneralProductionSection | null,
): BusinessInformationReporter | null {
  if (!generalProduction) return null;
  const contactName = nonEmptyText(generalProduction.contactName);
  if (!contactName) return null;

  return {
    contactName,
    titleDepartment: nonEmptyText(generalProduction.titleDepartment),
    phone: nonEmptyText(generalProduction.phone),
  };
}

export function buildBusinessInformationData(params: {
  business: BusinessPortal;
  account: BusinessInformationAccount;
  reportCounts: ReportHistoryCounts;
  recentReports: ReportHistoryListItem[];
  referenceReport: ReportHistoryListItem | null;
  reportDetail: ReportDetail | null;
}): BusinessInformationData {
  const {
    business,
    account,
    reportCounts,
    recentReports,
    referenceReport,
    reportDetail,
  } = params;

  const generalProduction = readCompletedSection(
    reportDetail,
    'general-production',
  );
  const environmentCompliance = readCompletedSection(
    reportDetail,
    'environment-eco-industrial',
  );
  const wastewater = readCompletedSection(reportDetail, 'wastewater-reuse');
  const solidWaste = readCompletedSection(reportDetail, 'solid-waste');
  const emissions = readCompletedSection(reportDetail, 'emissions');

  return {
    business,
    account,
    reportCounts,
    recentReports: recentReports.slice(0, 5),
    sourceReport: referenceReport
      ? {
          id: referenceReport.id,
          periodName: referenceReport.period.name,
          status: referenceReport.status,
          submittedAt: referenceReport.submittedAt,
          submissionNumber: referenceReport.submissionNumber,
        }
      : null,
    generalProduction,
    environmentCompliance,
    reporter: buildReporter(generalProduction),
    wastewater,
    solidWaste,
    emissions,
  };
}
