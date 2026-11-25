import type { ZodType } from 'zod';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import type { ApiResponseMeta } from '@/types/api';
import type { OffsetPaginationMeta } from '@/types/pagination';

import { ApiError, toApiError } from './errors';
import { offsetPaginationMetaSchema } from './pagination';

type ApiFetchOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
};

const DEFAULT_API_TIMEOUT_MS = 10_000;

export type PaginatedClientResponse<T> = {
  data: T;
  pagination: OffsetPaginationMeta;
  meta?: ApiResponseMeta | undefined;
};

const NO_REFRESH_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/refresh',
  '/api/auth/logout',
  '/api/auth/activation',
  '/api/auth/password-reset/request',
  '/api/auth/password-reset',
]);

let refreshRequest: Promise<Response> | null = null;

function refreshSession(): Promise<Response> {
  refreshRequest ??= fetchRequest('/api/auth/refresh', {
    method: 'POST',
  }).finally(() => {
    refreshRequest = null;
  });

  return refreshRequest;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function requestInit(
  options: ApiFetchOptions,
  signal?: AbortSignal,
): RequestInit {
  const { method = 'GET', body } = options;

  return {
    method,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      ...options.headers,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    ...(signal ? { signal } : {}),
  };
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

async function fetchRequest(
  path: string,
  options: ApiFetchOptions,
): Promise<Response> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_API_TIMEOUT_MS;
  const controller = new AbortController();
  const timeout = controller
    ? setTimeout(() => controller.abort(), timeoutMs)
    : undefined;

  try {
    return await fetch(path, requestInit(options, controller?.signal));
  } catch (error) {
    if (isAbortError(error)) {
      throw new ApiError({
        status: 504,
        code: 'TIMEOUT',
        message: ERROR_CATALOG.TIMEOUT.message,
        details: { timeoutMs },
      });
    }

    throw new ApiError({
      status: 503,
      code: 'NETWORK_ERROR',
      message: ERROR_CATALOG.NETWORK_ERROR.message,
    });
  } finally {
    if (timeout !== undefined) clearTimeout(timeout);
  }
}

async function fetchWithRefresh(
  path: string,
  options: ApiFetchOptions,
): Promise<Response> {
  const response = await fetchRequest(path, options);

  if (response.status !== 401 || NO_REFRESH_PATHS.has(path)) {
    return response;
  }

  const refreshResponse = await refreshSession();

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

  return fetchRequest(path, options);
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
