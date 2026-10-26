import type { PaginationMeta } from '../pagination/pagination-meta.js';

export type ApiResponseMeta = {
  pagination?: PaginationMeta;
  [key: string]: unknown;
};

export type ApiResponse<T> = {
  data: T;
  meta?: ApiResponseMeta;
};

const ENVELOPE = Symbol('api-response-envelope');

export type EnvelopedResponse<T> = ApiResponse<T> & {
  [ENVELOPE]: true;
};

export function envelope<T>(
  data: T,
  meta?: ApiResponseMeta,
): EnvelopedResponse<T> {
  return {
    [ENVELOPE]: true,
    data,
    ...(meta ? { meta } : {}),
  };
}

export function isEnveloped(
  value: unknown,
): value is EnvelopedResponse<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { [ENVELOPE]?: unknown })[ENVELOPE] === true
  );
}
