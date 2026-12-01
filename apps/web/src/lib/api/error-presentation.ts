import { ERROR_CATALOG, type ErrorCode } from '@ecopark-hub/api-contract';

import { ApiError } from './errors';

export type ErrorPresentationContext = 'login' | 'session' | 'form' | 'query';

export type UserError = {
  message: string;
  fieldIssues: Array<{ path: string; message: string }>;
  retryAfterSeconds?: number;
  retryable: boolean;
};

const GENERIC_ERROR: UserError = {
  message: ERROR_CATALOG.INTERNAL_SERVER_ERROR.message,
  fieldIssues: [],
  retryable: false,
};

export function cycleLockedMessage(year: number): string {
  return `Chu kỳ báo cáo năm ${year} đã cố định, có thể đổi từ 01/01/${year + 1}`;
}

export function cycleLockedYearFromError(
  error: unknown,
  fallbackYear?: number | null,
): number | null {
  if (!(error instanceof ApiError) || error.code !== 'CYCLE_LOCKED_FOR_YEAR') {
    return null;
  }

  const year = error.details?.year;
  if (typeof year === 'number' && Number.isInteger(year)) return year;

  return fallbackYear ?? null;
}

export function toUserError(
  error: unknown,
  context: ErrorPresentationContext,
): UserError {
  if (!(error instanceof ApiError)) {
    return GENERIC_ERROR;
  }

  const code = error.code;
  const lockedYear = cycleLockedYearFromError(error);
  if (lockedYear !== null) {
    return {
      message: cycleLockedMessage(lockedYear),
      fieldIssues: [],
      retryable: false,
    };
  }
  const retryAfterSeconds = error.details?.retryAfterSeconds;
  const fieldIssues = error.details?.issues ?? [];

  return {
    message: messageFor(code, context, retryAfterSeconds, error.message),
    fieldIssues,
    ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
    retryable: ERROR_CATALOG[code]?.retryable ?? error.status >= 500,
  };
}

function messageFor(
  code: ErrorCode,
  context: ErrorPresentationContext,
  retryAfterSeconds: number | undefined,
  errorMessage: string,
): string {
  if (code === 'INVALID_CREDENTIALS' && context === 'login') {
    return 'Email hoặc mật khẩu không đúng.';
  }

  if (code === 'UNAUTHORIZED') {
    return context === 'session'
      ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
      : 'Phiên đăng nhập đã hết hạn.';
  }

  if (code === 'VALIDATION_ERROR') {
    return ERROR_CATALOG.VALIDATION_ERROR.message;
  }

  if (code === 'ACCOUNT_LOCKED' || code === 'RATE_LIMITED') {
    return retryMessage(retryAfterSeconds);
  }

  if (code === 'NETWORK_ERROR') {
    return 'Không thể kết nối tới máy chủ. Kiểm tra mạng và thử lại.';
  }

  if (code === 'FORBIDDEN') {
    return 'Bạn không có quyền thực hiện thao tác này.';
  }

  if (code === 'CONFLICT') {
    return errorMessage || ERROR_CATALOG[code].message;
  }

  return ERROR_CATALOG[code]?.message ?? GENERIC_ERROR.message;
}

function retryMessage(retryAfterSeconds: number | undefined): string {
  if (retryAfterSeconds === undefined) {
    return 'Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.';
  }

  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return `Bạn đã thử quá nhiều lần. Vui lòng thử lại sau ${minutes} phút.`;
}
