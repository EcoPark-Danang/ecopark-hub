import 'server-only';
import type { ZodType } from 'zod';

import { getServerEnv } from '@/lib/config/env';
import type { ApiResponseMeta } from '@/types/api';
import type { OffsetPaginationMeta } from '@/types/pagination';

import { ApiError, toApiError } from './errors';
import { offsetPaginationMetaSchema } from './pagination';

type ServerFetchOptions<T> = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string;
  schema: ZodType<T>;
};

export type PaginatedServerResponse<T> = {
  data: T;
  pagination: OffsetPaginationMeta;
  meta?: ApiResponseMeta | undefined;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function executeServerFetch(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    token?: string;
  },
): Promise<Response> {
  const { method = 'GET', body, token } = options;
  const env = getServerEnv();
  const url = `${env.API_INTERNAL_URL.replace(/\/$/, '')}${path}`;

  try {
    return await fetch(url, {
      method,
      cache: 'no-store',
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError({
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Không thể kết nối tới máy chủ. Vui lòng thử lại.',
    });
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

export async function serverFetch<T>(
  path: string,
  options: ServerFetchOptions<T>,
): Promise<T> {
  const response = await executeServerFetch(path, options);
  const payload = await parseServerPayload(response);

  if (payload === undefined) {
    return undefined as T;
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

  return parsed.data;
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
