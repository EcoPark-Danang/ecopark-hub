import { redirect } from 'next/navigation';

import 'server-only';
import type { ZodType } from 'zod';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import { getRequestPath } from '@/lib/auth/request-path';
import { safeNext } from '@/lib/auth/safe-next';
import { getServerEnv } from '@/lib/config/env';
import { getRequestId } from '@/lib/observability/request-id';
import type { ApiResponseMeta } from '@/types/api';
import type { OffsetPaginationMeta } from '@/types/pagination';

import { ApiError, toApiError } from './errors';
import { offsetPaginationMetaSchema } from './pagination';

type ServerFetchOptions<T> = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  token?: string;
  timeoutMs?: number;
  schema: ZodType<T>;
};

const DEFAULT_API_TIMEOUT_MS = 10_000;

export type PaginatedServerResponse<T> = {
  data: T;
  pagination: OffsetPaginationMeta;
  meta?: ApiResponseMeta | undefined;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAbortError(error: unknown): boolean {
  return isRecord(error) && error.name === 'AbortError';
}

async function executeServerFetch(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    headers?: Record<string, string>;
    token?: string;
    timeoutMs?: number;
  },
): Promise<Response> {
  const { method = 'GET', body, token } = options;
  const timeoutMs = options.timeoutMs ?? DEFAULT_API_TIMEOUT_MS;
  const env = getServerEnv();
  const url = `${env.API_INTERNAL_URL.replace(/\/$/, '')}${path}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const requestId = await getRequestId();

  try {
    return await fetch(url, {
      method,
      cache: 'no-store',
      headers: {
        ...options.headers,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'x-request-id': requestId,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: controller.signal,
    });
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

async function parseServerPayload(response: Response): Promise<unknown> {
  if (!response.ok) {
    throw await toApiError(response);
  }

  if (response.status === 204) {
    return undefined;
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

  return payload;
}

export type ServerFetchWithStatusResponse<T> = {
  data: T;
  status: number;
};

export async function serverFetchWithStatus<T>(
  path: string,
  options: ServerFetchOptions<T>,
): Promise<ServerFetchWithStatusResponse<T>> {
  const response = await executeServerFetch(path, options);
  const payload = await parseServerPayload(response);

  if (payload === undefined) {
    return { data: undefined as T, status: response.status };
  }

  const record = payload as Record<string, unknown>;
  const parsed = options.schema.safeParse(record.data);

  if (!parsed.success) {
    throw new ApiError({
      status: 502,
      code: 'INVALID_RESPONSE',
      message: 'Máy chủ trả về dữ liệu không hợp lệ.',
    });
  }

  return { data: parsed.data, status: response.status };
}

export async function serverFetch<T>(
  path: string,
  options: ServerFetchOptions<T>,
): Promise<T> {
  const { data } = await serverFetchWithStatus(path, options);
  return data;
}

async function handlePageFetchError(error: unknown): Promise<never> {
  if (error instanceof ApiError && error.status === 401) {
    const requestPath = safeNext(await getRequestPath()) ?? '/';
    redirect(`/api/auth/refresh?next=${encodeURIComponent(requestPath)}`);
  }

  throw error;
}

export async function serverFetchForPage<T>(
  path: string,
  options: ServerFetchOptions<T>,
): Promise<T> {
  try {
    return await serverFetch(path, options);
  } catch (error) {
    return handlePageFetchError(error);
  }
}

export async function serverFetchPaginated<T>(
  path: string,
  options: ServerFetchOptions<T>,
): Promise<PaginatedServerResponse<T>> {
  const response = await executeServerFetch(path, options);
  const payload = await parseServerPayload(response);

  if (!isRecord(payload)) {
    throw new ApiError({
      status: 502,
      code: 'INVALID_RESPONSE',
      message: 'Máy chủ trả về dữ liệu không hợp lệ.',
    });
  }

  const parsed = options.schema.safeParse(payload.data);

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

export async function serverFetchPaginatedForPage<T>(
  path: string,
  options: ServerFetchOptions<T>,
): Promise<PaginatedServerResponse<T>> {
  try {
    return await serverFetchPaginated(path, options);
  } catch (error) {
    return handlePageFetchError(error);
  }
}
