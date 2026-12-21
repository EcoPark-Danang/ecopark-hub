import {
  BUSINESS_KIND_OPTIONS,
  PERIOD_TYPE_LABELS,
  SEARCH_STATUS_OPTIONS,
  THRESHOLD_UNIT_LABELS,
  WASTE_SOURCE_OPTIONS,
} from './constants';
import type {
  BusinessSearchFilters,
  BusinessSearchResult,
  QuarterKey,
  SearchReportStatus,
} from './types';

const QUARTER_BY_KEY: Record<QuarterKey, number> = {
  q1: 1,
  q2: 2,
  q3: 3,
  q4: 4,
};

/** Lower-cases and strips Vietnamese diacritics so "hoa chat" finds "Hóa chất". */
export function normalizeSearchText(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function parseThresholdTonnes(
  threshold: BusinessSearchFilters['threshold'],
): number | null {
  const trimmed = threshold.value.trim();
  if (trimmed === '') return null;

  const parsed = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(parsed) || parsed < 0) return null;

  return threshold.unit === 'kilograms' ? parsed / 1000 : parsed;
}

function matchesTime(
  business: BusinessSearchResult,
  time: BusinessSearchFilters['time'],
) {
  if (time.mode === 'range') {
    if (time.from && business.reportedOn < time.from) return false;
    if (time.to && business.reportedOn > time.to) return false;
    return true;
  }

  const [yearText = '', monthText = ''] = business.reportedOn.split('-');
  if (Number(yearText) !== time.year) return false;
  if (time.periodType === 'year') return true;

  const quarter = Math.ceil(Number(monthText) / 3);
  return quarter === QUARTER_BY_KEY[time.periodType];
}

function matchesQuery(business: BusinessSearchResult, query: string) {
  const needle = normalizeSearchText(query);
  if (!needle) return true;

  return [business.name, business.taxCode, business.reportCode].some((value) =>
    normalizeSearchText(value).includes(needle),
  );
}

/** Every filter except report status and the unread-comment flag. */
function matchesFacets(
  business: BusinessSearchResult,
  filters: BusinessSearchFilters,
  query: string,
) {
  if (filters.zones.length > 0 && !filters.zones.includes(business.zone)) {
    return false;
  }
  if (
    filters.industries.length > 0 &&
    !filters.industries.includes(business.industry)
  ) {
    return false;
  }
  if (filters.kind !== 'all' && business.kind !== filters.kind) return false;
  if (
    filters.wasteSources.length > 0 &&
    !filters.wasteSources.some((source) =>
      business.wasteSources.includes(source),
    )
  ) {
    return false;
  }

  const thresholdTonnes = parseThresholdTonnes(filters.threshold);
  if (thresholdTonnes !== null) {
    const isAbove = business.totalWasteTonnes > thresholdTonnes;
    if (filters.threshold.direction === 'above' ? !isAbove : isAbove) {
      return false;
    }
  }

  return matchesTime(business, filters.time) && matchesQuery(business, query);
}

export function filterBusinesses(
  businesses: readonly BusinessSearchResult[],
  filters: BusinessSearchFilters,
  query: string,
) {
  return businesses.filter((business) => {
    if (!matchesFacets(business, filters, query)) return false;
    if (
      filters.statuses.length > 0 &&
      !filters.statuses.includes(business.reportStatus)
    ) {
      return false;
    }
    return !filters.unreadCommentsOnly || business.unreadCommentCount > 0;
  });
}

/** Status counts for the sidebar, ignoring the status selection itself. */
export function countByStatus(
  businesses: readonly BusinessSearchResult[],
  filters: BusinessSearchFilters,
  query: string,
): Record<SearchReportStatus, number> {
  const counts: Record<SearchReportStatus, number> = {
    under_review: 0,
    approved: 0,
    rejected: 0,
    overdue: 0,
    draft: 0,
  };

  for (const business of businesses) {
    if (matchesFacets(business, filters, query)) {
      counts[business.reportStatus] += 1;
    }
  }

  return counts;
}

function formatDate(isoDate: string) {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

/** Human-readable summary chips for the filters currently applied. */
export function describeActiveFilters(filters: BusinessSearchFilters) {
  const pills: string[] = [];
  const kindLabel =
    BUSINESS_KIND_OPTIONS.find((option) => option.value === filters.kind)
      ?.label ?? 'Tất cả';

  if (filters.zones.length > 0) {
    pills.push(`KCN / phân khu: ${filters.zones.join(', ')}`);
  }
  if (filters.industries.length > 0) {
    pills.push(`Ngành nghề: ${filters.industries.join(', ')}`);
  }
  pills.push(`Trong nước / FDI: ${kindLabel}`);
  if (filters.wasteSources.length > 0) {
    const labels = WASTE_SOURCE_OPTIONS.filter((option) =>
      filters.wasteSources.includes(option.value),
    ).map((option) => option.shortLabel);
    pills.push(`Nguồn thải: ${labels.join(', ')}`);
  }
  if (parseThresholdTonnes(filters.threshold) !== null) {
    const direction = filters.threshold.direction === 'above' ? 'trên' : 'dưới';
    pills.push(
      `Tổng thải ${direction} ${filters.threshold.value.trim()} ${THRESHOLD_UNIT_LABELS[filters.threshold.unit]}`,
    );
  }
  if (filters.time.mode === 'period') {
    pills.push(
      `Theo kỳ: ${PERIOD_TYPE_LABELS[filters.time.periodType]} ${filters.time.year}`,
    );
  } else if (filters.time.from || filters.time.to) {
    const from = filters.time.from ? formatDate(filters.time.from) : '…';
    const to = filters.time.to ? formatDate(filters.time.to) : '…';
    pills.push(`Khoảng thời gian: ${from} – ${to}`);
  }
  if (filters.statuses.length > 0) {
    const labels = SEARCH_STATUS_OPTIONS.filter((option) =>
      filters.statuses.includes(option.value),
    ).map((option) => option.label);
    pills.push(`Trạng thái: ${labels.join(', ')}`);
  }
  if (filters.unreadCommentsOnly) pills.push('Có góp ý mới chưa đọc');

  return pills;
}

export function formatTonnes(value: number) {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(
    value,
  );
}
