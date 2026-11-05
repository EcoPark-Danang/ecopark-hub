import type { ErrorCode } from '@ecopark-hub/api-contract';

import type { PaginationMeta } from './pagination';

export type ApiErrorCode = ErrorCode;

export type ApiResponseMeta = {
  pagination?: PaginationMeta;
  [key: string]: unknown;
};

export type ApiEnvelope<T, M extends ApiResponseMeta = ApiResponseMeta> = {
  data: T;
  meta?: M;
};

export type ApiErrorEnvelope = {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
};

export type {
  CursorPaginationMeta,
  OffsetPaginationMeta,
  PaginatedResult,
  PaginationMeta,
  PaginationParams,
  PaginationState,
} from './pagination';
