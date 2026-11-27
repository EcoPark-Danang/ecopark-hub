/** The API sends missing text as `""`; the review screen expects `null`. */
export function text(value: string | null | undefined): string | null {
  return value?.trim() ? value : null;
}

/** Maps a stored radio answer to a boolean, keeping "not answered" as null. */
export function answer<T extends string>(
  value: T | null | undefined,
  yes: T,
): boolean | null {
  return value === null || value === undefined ? null : value === yes;
}
