import type { ApiErrorCode, ApiErrorEnvelope } from '@/types/api';

export type ApiErrorOptions = {
  status: number;
  code: ApiErrorCode;
  message: string;
  details?: Record<string, unknown>;
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details?: Record<string, unknown>;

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
  details?: Record<string, unknown>;
} | null {
  if (!isRecord(payload) || !isRecord(payload.error)) {
    return null;
  }

  const { code, message, details } = payload.error;

  if (
    typeof code !== 'string' ||
    typeof message !== 'string' ||
    message.length === 0
  ) {
    return null;
  }

  return {
    code: code as ApiErrorCode,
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
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Đã xảy ra lỗi từ hệ thống. Vui lòng thử lại.',
  });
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
