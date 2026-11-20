const REVIEW_TIME_ZONE = 'Asia/Ho_Chi_Minh';

const numberFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
});

export const EMPTY_VALUE = '—';

export function formatReviewNumber(value: number | null | undefined): string {
  return value === null || value === undefined
    ? EMPTY_VALUE
    : numberFormatter.format(value);
}

function getDateParts(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: REVIEW_TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';

  return {
    day: pick('day'),
    month: pick('month'),
    year: pick('year'),
    hour: pick('hour'),
    minute: pick('minute'),
  };
}

/** `08/11/2026` */
export function formatReviewDate(value: string | null | undefined): string {
  const parts = value ? getDateParts(value) : null;

  return parts ? `${parts.day}/${parts.month}/${parts.year}` : EMPTY_VALUE;
}

/** `08/11/2026 16:40` */
export function formatReviewDateTime(value: string | null | undefined): string {
  const parts = value ? getDateParts(value) : null;

  return parts
    ? `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`
    : EMPTY_VALUE;
}

/** `14/11 09:12` */
export function formatReviewShortDateTime(
  value: string | null | undefined,
): string {
  const parts = value ? getDateParts(value) : null;

  return parts
    ? `${parts.day}/${parts.month} ${parts.hour}:${parts.minute}`
    : EMPTY_VALUE;
}
