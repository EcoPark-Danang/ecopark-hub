import { RECURRING_CYCLE_CONFIG } from './constants';
import type {
  NewReportingPeriod,
  RecurringCycleType,
  ReportingPeriodStatus,
} from './types';

function toIsoDate(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function lastDayOfMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Formats an ISO date (YYYY-MM-DD) as DD/MM/YYYY. */
export function formatDate(isoDate: string) {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

/** Today's date in local time as ISO (YYYY-MM-DD). */
export function todayIsoDate(now: Date = new Date()) {
  return toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function getReportingPeriodStatus(
  startDate: string,
  endDate: string,
  today: string = todayIsoDate(),
): ReportingPeriodStatus {
  if (today < startDate) return 'upcoming';
  if (today > endDate) return 'closed';
  return 'open';
}

/** Splits a year into equal month ranges for each requested cycle type. */
export function buildAnnualReportingPeriods(
  year: number,
  cycleTypes: readonly RecurringCycleType[],
): NewReportingPeriod[] {
  return cycleTypes.flatMap((cycleType) => {
    const config = RECURRING_CYCLE_CONFIG[cycleType];
    const monthsPerPeriod = 12 / config.periodsPerYear;

    return Array.from({ length: config.periodsPerYear }, (_, offset) => {
      const index = offset + 1;
      const startMonth = offset * monthsPerPeriod + 1;
      const endMonth = startMonth + monthsPerPeriod - 1;

      return {
        name: `Năm ${year} - ${config.periodName(index)}`,
        cycleType,
        startDate: toIsoDate(year, startMonth, 1),
        endDate: toIsoDate(year, endMonth, lastDayOfMonth(year, endMonth)),
      };
    });
  });
}
