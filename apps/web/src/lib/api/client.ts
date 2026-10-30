import type { ZodType } from 'zod';

import type { ApiResponseMeta } from '@/types/api';
import type { OffsetPaginationMeta } from '@/types/pagination';

import { ApiError, toApiError } from './errors';
import { offsetPaginationMetaSchema } from './pagination';

type ApiFetchOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
};

export type PaginatedClientResponse<T> = {
  data: T;
  pagination: OffsetPaginationMeta;
  meta?: ApiResponseMeta | undefined;
};

const NO_REFRESH_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/refresh',
  '/api/auth/register',
]);

let refreshRequest: Promise<Response> | null = null;

function refreshSession(): Promise<Response> {
  refreshRequest ??= fetch(
    '/api/auth/refresh',
    requestInit({ method: 'POST' }),
  ).finally(() => {
    refreshRequest = null;
  });

  return refreshRequest;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function requestInit(options: ApiFetchOptions): RequestInit {
  const { method = 'GET', body } = options;

  return {
    method,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };
}

async function fetchWithRefresh(
  path: string,
  options: ApiFetchOptions,
): Promise<Response> {
  let response: Response;

  try {
    response = await fetch(path, requestInit(options));
  } catch {
    throw new ApiError({
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Không thể kết nối tới máy chủ. Vui lòng thử lại.',
    });
  }

  if (response.status !== 401 || NO_REFRESH_PATHS.has(path)) {
    return response;
  }

  let refreshResponse: Response;

  try {
    refreshResponse = await refreshSession();
  } catch {
    throw new ApiError({
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Không thể kết nối tới máy chủ. Vui lòng thử lại.',
    });
  }

  if (!refreshResponse.ok) {
    const refreshError = await toApiError(refreshResponse);

    if (
      (refreshError.status === 400 || refreshError.status === 401) &&
      typeof window !== 'undefined'
    ) {
      window.location.replace('/dang-nhap');
    }

    throw refreshError;
  }

  try {
    return await fetch(path, requestInit(options));
  } catch {
    throw new ApiError({
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Không thể kết nối tới máy chủ. Vui lòng thử lại.',
    });
  }
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions,
  schema: ZodType<T>,
): Promise<T> {
  const response = await fetchWithRefresh(path, options);

  if (!response.ok) {
    throw await toApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw new ApiError({
      status: 502,
      code: 'INVALID_RESPONSE',
      message: 'Máy chủ trả về dữ liệu không hợp lệ.',
    });
  }

  if (!isRecord(payload) || !('data' in payload)) {
    throw new ApiError({
      status: 502,
      code: 'INVALID_RESPONSE',
      message: 'Máy chủ trả về dữ liệu không hợp lệ.',
    });
  }

  const parsed = schema.safeParse(payload.data);

  if (!parsed.success) {
    throw new ApiError({
      status: 502,
      code: 'INVALID_RESPONSE',
      message: 'Máy chủ trả về dữ liệu không hợp lệ.',
    });
  }

  return parsed.data;
}

export async function apiFetchPaginated<T>(
  path: string,
  options: ApiFetchOptions,
  schema: ZodType<T>,
): Promise<PaginatedClientResponse<T>> {
  const response = await fetchWithRefresh(path, options);

  if (!response.ok) {
    throw await toApiError(response);
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw new ApiError({
      status: 502,
      code: 'INVALID_RESPONSE',
      message: 'Máy chủ trả về dữ liệu không hợp lệ.',
    });
  }

  if (!isRecord(payload) || !('data' in payload)) {
    throw new ApiError({
      status: 502,
      code: 'INVALID_RESPONSE',
      message: 'Máy chủ trả về dữ liệu không hợp lệ.',
    });
  }

  const parsed = schema.safeParse(payload.data);

  if (!parsed.success) {
    throw new ApiError({
      status: 502,
      code: 'INVALID_RESPONSE',
      message: 'Máy chủ trả về dữ liệu không hợp lệ.',
    });
  }

  const meta = isRecord(payload.meta)
    ? (payload.meta as ApiResponseMeta)
    : undefined;
  const paginationResult = offsetPaginationMetaSchema.safeParse(
    meta?.pagination,
  );

  if (!paginationResult.success) {
    throw new ApiError({
      status: 502,
      code: 'INVALID_RESPONSE',
      message: 'Máy chủ trả về thông tin phân trang không hợp lệ.',
    });
  }

  return {
    data: parsed.data,
    pagination: paginationResult.data,
    meta,
  };
}
