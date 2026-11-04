import {
  ERROR_CATALOG,
  type ErrorDetails,
  errorEnvelopeSchema,
} from '@ecopark-hub/api-contract';

import type { ApiErrorCode, ApiErrorEnvelope } from '@/types/api';

export type ApiErrorOptions = {
  status: number;
  code: ApiErrorCode;
  message: string;
  details?: ErrorDetails;
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details?: ErrorDetails;

  constructor({ status, code, message, details }: ApiErrorOptions) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;

    if (details) {
      this.details = details;
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function parseApiErrorPayload(payload: unknown): {
  code: ApiErrorCode;
  message: string;
  details?: ErrorDetails;
} | null {
  if (!isRecord(payload) || !isRecord(payload.error)) {
    return null;
  }

  const parsedEnvelope = errorEnvelopeSchema.safeParse(payload);
  if (!parsedEnvelope.success) {
    return null;
  }

  const { code, message, details } = parsedEnvelope.data.error;

  return {
    code,
    message,
    ...(isRecord(details) ? { details } : {}),
  };
}

export async function toApiError(response: Response): Promise<ApiError> {
  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  const parsed = parseApiErrorPayload(payload);

  if (parsed) {
    return new ApiError({
      status: response.status,
      code: parsed.code,
      message: parsed.message,
      ...(parsed.details ? { details: parsed.details } : {}),
    });
  }

  return new ApiError({
    status: response.status,
    code: fallbackCodeForStatus(response.status),
    message: ERROR_CATALOG[fallbackCodeForStatus(response.status)].message,
  });
}

function fallbackCodeForStatus(status: number): ApiErrorCode {
  if (status === 400) return 'VALIDATION_ERROR';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 423) return 'ACCOUNT_LOCKED';
  if (status === 429) return 'RATE_LIMITED';
  if (status === 502) return 'INVALID_RESPONSE';
  if (status === 503) return 'SERVICE_UNAVAILABLE';
  if (status === 504) return 'TIMEOUT';
  return 'INTERNAL_SERVER_ERROR';
}

export function toErrorEnvelope(error: ApiError): ApiErrorEnvelope {
  return {
    error: {
      code: error.code,
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    },
  };
}
