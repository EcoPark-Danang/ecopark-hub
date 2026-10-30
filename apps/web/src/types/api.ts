import type { PaginationMeta } from './pagination';

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_SERVER_ERROR'
  | 'NETWORK_ERROR'
  | 'INVALID_RESPONSE';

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
