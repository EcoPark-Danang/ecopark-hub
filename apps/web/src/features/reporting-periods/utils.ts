import { z } from 'zod';

import { toUserError } from '@/lib/api/error-presentation';
import { ApiError } from '@/lib/api/errors';

const VIETNAM_UTC_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Formats an ISO date (YYYY-MM-DD) as DD/MM/YYYY. */
export function formatDate(isoDate: string) {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

/** Asia/Ho_Chi_Minh calendar date (YYYY-MM-DD) of an ISO date-time. */
export function toVietnamDate(isoDateTime: string | null): string {
  if (!isoDateTime) return '';
  const shifted = new Date(
    new Date(isoDateTime).getTime() + VIETNAM_UTC_OFFSET_MS,
  );
  return shifted.toISOString().slice(0, 10);
}

const VIETNAM_YEAR_FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
});

/** Asia/Ho_Chi_Minh calendar year of an instant (default: now). */
export function vietnamYear(instant: Date = new Date()): number {
  return Number(VIETNAM_YEAR_FORMAT.format(instant));
}

const conflictsSchema = z.array(
  z.object({
    id: z.number(),
    name: z.string(),
    reason: z.enum(['date_range', 'start_date', 'name']),
  }),
);

const CONFLICT_REASON_TEXT = {
  name: 'trùng tên',
  date_range: 'trùng khoảng thời gian',
  start_date: 'trùng ngày bắt đầu',
} as const;

export type PeriodErrorDescription = {
  message: string;
  /** Messages keyed by request field name (`name`, `startDate`, ...). */
  fieldErrors: Record<string, string>;
};

/** Translates an API failure into a message and per-field form errors. */
export function describePeriodError(error: unknown): PeriodErrorDescription {
  const { message, fieldIssues } = toUserError(error, 'form');
  const fieldErrors: Record<string, string> = {};

  for (const issue of fieldIssues) {
    if (!fieldErrors[issue.path]) fieldErrors[issue.path] = issue.message;
  }

  if (error instanceof ApiError && error.code === 'PERIOD_OVERLAP') {
    const parsed = conflictsSchema.safeParse(error.details?.conflicts);
    const conflicts = parsed.success ? parsed.data : [];
    for (const conflict of conflicts) {
      const field = conflict.reason === 'name' ? 'name' : 'startDate';
      fieldErrors[field] ??=
        `Kỳ "${conflict.name}" ${CONFLICT_REASON_TEXT[conflict.reason]}.`;
    }
    const [first] = conflicts;
    if (first) {
      const extra = conflicts.length - 1;
      return {
        message: `Kỳ "${first.name}" ${CONFLICT_REASON_TEXT[first.reason]}${
          extra > 0 ? ` (và ${extra} kỳ khác)` : ''
        }.`,
        fieldErrors,
      };
    }
  }

  return { message, fieldErrors };
}

/**
 * The form-level message to show for a described failure: hidden when one of
 * the returned field errors appears next to a rendered field, so an issue on a
 * field the form does not display (e.g. `cycleType`) is never swallowed.
 */
export function formErrorMessage(
  { message, fieldErrors }: PeriodErrorDescription,
  renderedFields: readonly string[],
): string | undefined {
  const shownOnField = Object.keys(fieldErrors).some((field) =>
    renderedFields.includes(field),
  );
  return shownOnField ? undefined : message;
}
