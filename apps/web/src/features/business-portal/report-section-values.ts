/**
 * Conversions between the API step sections (contract section 6) and the
 * react-hook-form state. The API uses `null` for an empty optional number;
 * the forms use `undefined` so number inputs render empty.
 */
import type { DefaultValues, FieldValues } from 'react-hook-form';

type SectionRecord = Record<string, unknown>;

/**
 * Form defaults where every number may start empty (`undefined`), including
 * required ones: a new report must not be prefilled with made-up figures.
 */
export type FormDefaults<T> = {
  [K in keyof T]: T[K] extends number
    ? T[K] | undefined
    : T[K] extends readonly (infer Item)[]
      ? FormDefaults<Item>[]
      : T[K] extends object
        ? FormDefaults<T[K]>
        : T[K];
};

/** react-hook-form accepts empty numbers in its defaults at runtime. */
export function asFormDefaults<T extends FieldValues>(
  defaults: FormDefaults<T>,
): DefaultValues<T> {
  return defaults as DefaultValues<T>;
}

function isRecord(value: unknown): value is SectionRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sameKind(fallback: unknown, value: unknown): boolean {
  if (fallback === undefined) return true;
  if (Array.isArray(fallback)) return Array.isArray(value);
  if (isRecord(fallback)) return isRecord(value);
  return typeof fallback === typeof value;
}

/**
 * Fills the form defaults with the saved section. Unknown keys are dropped,
 * `null` clears numbers and keeps the default of other fields, and a value of
 * the wrong kind keeps the default, so an old draft cannot break the form.
 */
export function hydrateSection<T extends object>(
  defaults: T,
  section: SectionRecord | null,
): T {
  if (!section) return defaults;

  const result: Record<string, unknown> = {
    ...(defaults as Record<string, unknown>),
  };
  for (const [key, fallback] of Object.entries(defaults)) {
    if (!(key in section)) continue;

    const value = section[key];
    if (value === null) {
      if (fallback === undefined || typeof fallback === 'number') {
        result[key] = undefined;
      }
      continue;
    }
    if (sameKind(fallback, value)) result[key] = value;
  }
  return result as T;
}

/** Number from a nested section row, or `undefined` when empty. */
export function sectionNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

/** Sends an empty optional number as `null`, never as a missing key. */
export function toNullableNumber(value: number | undefined): number | null {
  return value === undefined || Number.isNaN(value) ? null : value;
}

/** Replaces the empty optional numbers listed in `keys` with `null`. */
export function withNullNumbers<T extends object>(
  values: T,
  keys: readonly (keyof T)[],
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    ...(values as Record<string, unknown>),
  };
  for (const key of keys) {
    payload[key as string] = toNullableNumber(
      values[key] as number | undefined,
    );
  }
  return payload;
}
