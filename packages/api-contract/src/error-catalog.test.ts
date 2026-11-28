import {
  ERROR_CATALOG,
  type ErrorCode,
  errorCodeSchema,
} from './error-catalog.js';
import { errorEnvelopeSchema } from './error-envelope.js';
import { describe, expect, it } from 'vitest';

describe('canonical error catalog', () => {
  it('defines the required status and safe message for every canonical case', () => {
    const expectations: Record<
      ErrorCode,
      { status: number; retryable: boolean; message: string }
    > = {
      VALIDATION_ERROR: {
        status: 400,
        retryable: false,
        message: 'Dữ liệu không hợp lệ.',
      },
      UNAUTHORIZED: {
        status: 401,
        retryable: false,
        message: 'Phiên đăng nhập đã hết hạn.',
      },
      FORBIDDEN: {
        status: 403,
        retryable: false,
        message: 'Bạn không có quyền thực hiện thao tác này.',
      },
      NOT_FOUND: {
        status: 404,
        retryable: false,
        message: 'Không tìm thấy dữ liệu yêu cầu.',
      },
      CONFLICT: {
        status: 409,
        retryable: false,
        message: 'Dữ liệu đang xung đột với trạng thái hiện tại.',
      },
      INVALID_CREDENTIALS: {
        status: 401,
        retryable: false,
        message: 'Email hoặc mật khẩu không đúng.',
      },
      ACCOUNT_LOCKED: {
        status: 423,
        retryable: true,
        message: 'Tài khoản đang bị khóa tạm thời.',
      },
      ACCOUNT_NOT_ACTIVE: {
        status: 403,
        retryable: false,
        message: 'Tài khoản chưa được kích hoạt.',
      },
      TOKEN_INVALID: {
        status: 400,
        retryable: false,
        message: 'Liên kết không hợp lệ hoặc đã hết hạn.',
      },
      BUSINESS_LOCKED: {
        status: 423,
        retryable: true,
        message: 'Doanh nghiệp đang bị khóa tạm thời.',
      },
      TAX_CODE_TAKEN: {
        status: 409,
        retryable: false,
        message: 'Mã số thuế này đã được sử dụng.',
      },
      EMAIL_TAKEN: {
        status: 409,
        retryable: false,
        message: 'Email này đã được sử dụng.',
      },
      ONBOARDING_REQUIRED: {
        status: 409,
        retryable: false,
        message: 'Tài khoản cần hoàn tất thông tin trước khi tiếp tục.',
      },
      RATE_LIMITED: {
        status: 429,
        retryable: true,
        message: 'Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.',
      },
      NETWORK_ERROR: {
        status: 503,
        retryable: true,
        message: 'Không thể kết nối tới máy chủ. Vui lòng thử lại.',
      },
      SERVICE_UNAVAILABLE: {
        status: 503,
        retryable: true,
        message: 'Hệ thống đang tạm thời không khả dụng.',
      },
      TIMEOUT: {
        status: 504,
        retryable: true,
        message: 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.',
      },
      INVALID_RESPONSE: {
        status: 502,
        retryable: true,
        message: 'Máy chủ trả về dữ liệu không hợp lệ.',
      },
      INTERNAL_SERVER_ERROR: {
        status: 500,
        retryable: false,
        message: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
      },
      PRECONDITION_REQUIRED: {
        status: 428,
        retryable: false,
        message: 'Thiếu phiên bản dữ liệu để cập nhật.',
      },
      REPORT_EDIT_CONFLICT: {
        status: 412,
        retryable: false,
        message: 'Báo cáo đã được thay đổi bởi người dùng khác.',
      },
      REPORT_IMMUTABLE: {
        status: 409,
        retryable: false,
        message: 'Báo cáo hiện không cho phép chỉnh sửa.',
      },
      STEP_ORDER_CONFLICT: {
        status: 409,
        retryable: false,
        message: 'Vui lòng hoàn thành các bước trước đó trước.',
      },
      STEP_ALREADY_COMPLETED: {
        status: 409,
        retryable: false,
        message: 'Bước này đã hoàn thành, không thể lưu nháp.',
      },
      REPORT_NOT_READY: {
        status: 409,
        retryable: false,
        message: 'Báo cáo chưa đủ điều kiện để gửi.',
      },
      REPORT_STATUS_INVALID: {
        status: 409,
        retryable: false,
        message: 'Trạng thái báo cáo không cho phép thao tác này.',
      },
      PERIOD_NOT_ELIGIBLE: {
        status: 409,
        retryable: false,
        message: 'Kỳ báo cáo không đủ điều kiện cho thao tác này.',
      },
      REPORT_BUSINESS_CONTEXT_MISMATCH: {
        status: 409,
        retryable: false,
        message: 'Ngữ cảnh doanh nghiệp của báo cáo đã thay đổi.',
      },
      PERIOD_OVERLAP: {
        status: 409,
        retryable: false,
        message: 'Kỳ báo cáo bị trùng với kỳ đã có.',
      },
      PERIOD_IN_USE: {
        status: 409,
        retryable: false,
        message: 'Kỳ báo cáo đã có báo cáo, không thể thay đổi.',
      },
      PERIOD_ARCHIVED: {
        status: 409,
        retryable: false,
        message: 'Kỳ báo cáo đã được lưu trữ.',
      },
      PERIOD_STATUS_INVALID: {
        status: 409,
        retryable: false,
        message: 'Trạng thái kỳ báo cáo không cho phép thao tác này.',
      },
      CYCLE_LOCKED_FOR_YEAR: {
        status: 409,
        retryable: false,
        message: 'Chu kỳ báo cáo năm nay đã cố định.',
      },
    };

    expect(Object.keys(ERROR_CATALOG).sort()).toEqual(
      Object.keys(expectations).sort(),
    );

    for (const [code, expectation] of Object.entries(expectations)) {
      const definition = ERROR_CATALOG[code as ErrorCode];
      expect(definition).toMatchObject(expectation);
    }
  });

  it('accepts only catalog codes and the shared error envelope shape', () => {
    expect(errorCodeSchema.safeParse('INVALID_CREDENTIALS').success).toBe(true);
    expect(errorCodeSchema.safeParse('UNKNOWN_ERROR').success).toBe(false);
    expect(
      errorEnvelopeSchema.safeParse({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests',
          details: { retryAfterSeconds: 60 },
        },
      }).success,
    ).toBe(true);
  });
});
