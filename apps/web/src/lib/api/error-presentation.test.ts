import { describe, expect, it } from 'vitest';

import { toUserError } from './error-presentation';
import { ApiError } from './errors';

describe('toUserError', () => {
  it('uses the login credential message only for INVALID_CREDENTIALS', () => {
    expect(
      toUserError(
        new ApiError({
          status: 401,
          code: 'INVALID_CREDENTIALS',
          message: 'upstream text',
        }),
        'login',
      ).message,
    ).toBe('Email hoặc mật khẩu không đúng.');
  });

  it('does not turn a session 401 into a credential error', () => {
    expect(
      toUserError(
        new ApiError({
          status: 401,
          code: 'UNAUTHORIZED',
          message: 'upstream text',
        }),
        'session',
      ).message,
    ).toBe('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  });

  it('maps structured validation issues and retry duration', () => {
    expect(
      toUserError(
        new ApiError({
          status: 429,
          code: 'RATE_LIMITED',
          message: 'framework text',
          details: {
            issues: [{ path: 'email', message: 'Email không hợp lệ.' }],
            retryAfterSeconds: 61,
          },
        }),
        'form',
      ),
    ).toEqual({
      message: 'Bạn đã thử quá nhiều lần. Vui lòng thử lại sau 2 phút.',
      fieldIssues: [{ path: 'email', message: 'Email không hợp lệ.' }],
      retryAfterSeconds: 61,
      retryable: true,
    });
  });

  it('distinguishes network, timeout and server errors', () => {
    expect(
      toUserError(
        new ApiError({
          status: 503,
          code: 'NETWORK_ERROR',
          message: 'raw',
        }),
        'query',
      ).message,
    ).toBe('Không thể kết nối tới máy chủ. Kiểm tra mạng và thử lại.');
    expect(
      toUserError(
        new ApiError({ status: 504, code: 'TIMEOUT', message: 'raw' }),
        'query',
      ).message,
    ).toBe('Máy chủ phản hồi quá lâu. Vui lòng thử lại.');
    expect(
      toUserError(
        new ApiError({
          status: 500,
          code: 'INTERNAL_SERVER_ERROR',
          message: 'raw',
        }),
        'query',
      ).message,
    ).toBe('Hệ thống đang gặp sự cố. Vui lòng thử lại sau.');
  });

  it('preserves domain-specific conflict messages', () => {
    expect(
      toUserError(
        new ApiError({
          status: 409,
          code: 'CONFLICT',
          message:
            'Không thể xóa doanh nghiệp đã liên kết tài khoản hoặc có báo cáo.',
        }),
        'form',
      ).message,
    ).toBe('Không thể xóa doanh nghiệp đã liên kết tài khoản hoặc có báo cáo.');
  });
});
