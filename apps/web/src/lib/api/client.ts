import type { ZodType } from 'zod';

import { ApiError, toApiError } from './errors';

type ApiFetchOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
};

const NO_REFRESH_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/refresh',
  '/api/auth/register',
]);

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
    refreshResponse = await fetch(
      '/api/auth/refresh',
      requestInit({ method: 'POST' }),
    );
  } catch {
    if (typeof window !== 'undefined') {
      window.location.replace('/dang-nhap');
    }

    throw new ApiError({
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Không thể kết nối tới máy chủ. Vui lòng thử lại.',
    });
  }

  if (!refreshResponse.ok) {
    if (typeof window !== 'undefined') {
      window.location.replace('/dang-nhap');
    }

    throw new ApiError({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Phiên đăng nhập đã hết hạn.',
    });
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
