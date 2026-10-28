import 'server-only';
import type { ZodType } from 'zod';

import { getServerEnv } from '@/lib/config/env';

import { ApiError, toApiError } from './errors';

type ServerFetchOptions<T> = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string;
  schema: ZodType<T>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function serverFetch<T>(
  path: string,
  options: ServerFetchOptions<T>,
): Promise<T> {
  const { method = 'GET', body, token, schema } = options;
  const env = getServerEnv();
  const url = `${env.API_INTERNAL_URL.replace(/\/$/, '')}${path}`;

  let response: Response;

  try {
    response = await fetch(url, {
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
