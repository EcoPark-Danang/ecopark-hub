import type {
  ReportCycleType,
  ReportPeriodStatus,
} from '@ecopark-hub/api-contract';

import type { ReportCycleCode } from '@generated/prisma/client.js';

const PUBLIC_CODE_BY_DB_CODE: Record<ReportCycleCode, ReportCycleType> = {
  monthly: 'monthly',
  bimonthly: 'bimonthly',
  quarterly: 'quarterly',
  every_4_months: 'every_4_months',
  semi_annual: 'biannual',
  annual: 'annual',
  supplementary: 'supplementary',
};

const DB_CODE_BY_PUBLIC_CODE: Record<ReportCycleType, ReportCycleCode> = {
  monthly: 'monthly',
  bimonthly: 'bimonthly',
  quarterly: 'quarterly',
  every_4_months: 'every_4_months',
  biannual: 'semi_annual',
  annual: 'annual',
  supplementary: 'supplementary',
};

/** The only place the DB `semi_annual` code becomes the public `biannual`. */
export function toPublicCycleCode(code: ReportCycleCode): ReportCycleType {
  return PUBLIC_CODE_BY_DB_CODE[code];
}

export function toDbCycleCode(code: ReportCycleType): ReportCycleCode {
  return DB_CODE_BY_PUBLIC_CODE[code];
}

const vnDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function vnDateParts(now: Date): { year: number; month: number; day: number } {
  const parts = vnDateFormatter.formatToParts(now);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  return { year: read('year'), month: read('month'), day: read('day') };
}

// Prisma represents PostgreSQL DATE values as UTC midnight. Encode the local
// reporting date the same way before filtering startDate.
export function reportCalendarDate(now: Date): Date {
  const { year, month, day } = vnDateParts(now);
  return new Date(Date.UTC(year, month - 1, day));
}

/** Calendar year in Asia/Ho_Chi_Minh. */
export function vnYear(date: Date): number {
  return vnDateParts(date).year;
}

/** Parses `YYYY-MM-DD` as UTC midnight, the Prisma `@db.Date` convention. */
export function parseIsoDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Last instant of a Vietnam calendar day, e.g. `D T23:59:59.999+07:00`. */
export function endOfVnDay(isoDate: string): Date {
  return new Date(`${isoDate}T23:59:59.999+07:00`);
}

export function getPeriodStatus(
  period: {
    archivedAt: Date | null;
    submissionDeadline: Date | null;
    startDate: Date;
  },
  now: Date,
): ReportPeriodStatus {
  if (period.archivedAt) return 'archived';
  if (!period.submissionDeadline) return 'configuration_required';
  if (period.startDate > reportCalendarDate(now)) return 'upcoming';
  return now > period.submissionDeadline ? 'closed' : 'open';
}
