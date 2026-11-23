import { REPORT_OTHER_OPTION } from '@ecopark-hub/api-contract';

import type { Prisma } from '@generated/prisma/client.js';

// Values are DECIMAL(18, 4) at most, which a JS number holds exactly enough.
export function toNumber(
  value: Prisma.Decimal | null | undefined,
): number | null {
  return value ? value.toNumber() : null;
}

/** The first value of a two-value radio means `true` (contract 6.0). */
export function toRadio<Yes extends string, No extends string>(
  value: boolean | null | undefined,
  yes: Yes,
  no: No,
): Yes | No | null {
  if (value === null || value === undefined) return null;
  return value ? yes : no;
}

/** Returns the stored value when it is one of the codes, otherwise `null`. */
export function findCode<Code extends string>(
  value: string | null | undefined,
  codes: readonly Code[],
): Code | null {
  return codes.find((code) => code === value) ?? null;
}

const OTHER_PREFIX = `${REPORT_OTHER_OPTION}:`;

/**
 * Reads a multi-select `TEXT[]` column back into its API pair (contract 6.0):
 * codes in stored order, and the text stored as `other:<text>`. Unknown and
 * repeated codes are dropped.
 */
export function readStoredOptions<Code extends string>(
  stored: readonly string[] | null | undefined,
  codes: readonly Code[],
): { codes: Code[]; other: string } {
  const result: Code[] = [];
  let other = '';
  for (const value of stored ?? []) {
    const isOtherText = value.startsWith(OTHER_PREFIX);
    const code = findCode(isOtherText ? REPORT_OTHER_OPTION : value, codes);
    if (code === null || result.includes(code)) continue;
    result.push(code);
    if (isOtherText) other = value.slice(OTHER_PREFIX.length);
  }
  return { codes: result, other };
}
