import {
  BadRequestException,
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';

import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { AppError } from '../errors/app-error.js';
import { ErrorCode } from '../errors/error-code.js';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

function createHost(): {
  host: ArgumentsHost;
  status: ReturnType<typeof vi.fn>;
  json: ReturnType<typeof vi.fn>;
  setHeader: ReturnType<typeof vi.fn>;
  getHeader: ReturnType<typeof vi.fn>;
} {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const setHeader = vi.fn();
  const getHeader = vi.fn();
  const response = { status, setHeader, getHeader } as unknown as Response;
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;

  return { host, status, json, setHeader, getHeader };
}

describe('AllExceptionsFilter', () => {
  it('serializes AppError with details', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();

    filter.catch(
      new AppError({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Dữ liệu không hợp lệ.',
        status: HttpStatus.BAD_REQUEST,
        details: { field: 'name' },
      }),
      host,
    );

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Dữ liệu không hợp lệ.',
        details: { field: 'name' },
      },
    });
  });

  it('preserves safe details from an HttpException', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();

    filter.catch(
      new ServiceUnavailableException({
        message: 'Database is unavailable',
        details: { database: 'down' },
      }),
      host,
    );

    expect(status).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.SERVICE_UNAVAILABLE,
        message: 'Hệ thống đang tạm thời không khả dụng.',
        details: { database: 'down' },
      },
    });
  });

  it('maps an array HttpException to the canonical validation message', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();

    filter.catch(new BadRequestException(['name: Required']), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Dữ liệu không hợp lệ.',
      },
    });
  });

  it('maps throttler exceptions to RATE_LIMITED instead of validation', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json, getHeader } = createHost();
    getHeader.mockReturnValue('60');

    filter.catch(
      new HttpException('ThrottlerException: Too Many Requests', 429),
      host,
    );

    expect(status).toHaveBeenCalledWith(HttpStatus.TOO_MANY_REQUESTS);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.RATE_LIMITED,
        message: 'Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.',
        details: { retryAfterSeconds: 60 },
      },
    });
  });

  it('adds Retry-After for structured retry metadata', () => {
    const filter = new AllExceptionsFilter();
    const { host, setHeader } = createHost();

    filter.catch(
      new AppError({
        code: ErrorCode.ACCOUNT_LOCKED,
        message: 'Tài khoản đang bị khóa tạm thời.',
        status: HttpStatus.LOCKED,
        details: { retryAfterSeconds: 60 },
      }),
      host,
    );

    expect(setHeader).toHaveBeenCalledWith('Retry-After', '60');
  });

  it('maps ZodError issues to VALIDATION_ERROR', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();
    const parsed = z.object({ name: z.string() }).safeParse({ name: 123 });

    expect(parsed.success).toBe(false);
    if (parsed.success) {
      return;
    }

    filter.catch(parsed.error, host);

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Dữ liệu không hợp lệ.',
        details: {
          issues: [{ path: 'name', message: expect.any(String) }],
        },
      },
    });
  });

  it('maps Prisma P2025 to NOT_FOUND', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();
    const error = new Error('not found');
    error.name = 'PrismaClientKnownRequestError';
    Object.assign(error, { code: 'P2025' });

    filter.catch(error, host);

    expect(status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.NOT_FOUND,
        message: 'Không tìm thấy dữ liệu yêu cầu.',
      },
    });
  });

  it('maps a tax-code unique violation to TAX_CODE_TAKEN', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();
    const error = new Error('unique');
    error.name = 'PrismaClientKnownRequestError';
    Object.assign(error, { code: 'P2002', meta: { target: ['tax_code'] } });

    filter.catch(error, host);

    expect(status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.TAX_CODE_TAKEN,
        message: 'Mã số thuế này đã được sử dụng.',
      },
    });
  });

  it('hides unknown error details', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();
    filter.catch(new Error('database password leaked'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.INTERNAL_SERVER_ERROR,
        message: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
      },
    });
  });

  it('logs an unexpected error once with request context', () => {
    const error = vi.fn();
    const filter = new AllExceptionsFilter(
      { error } as never,
      {
        get: () => ({ requestId: 'request-500', route: '/api/test' }),
      } as never,
    );
    const { host } = createHost();

    filter.catch(new Error('database password leaked'), host);

    expect(error).toHaveBeenCalledOnce();
    expect(error).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: 'request-500',
        error: expect.any(Error),
      }),
      'Unhandled exception',
    );
  });

  it('does not log expected AppError responses', () => {
    const error = vi.fn();
    const filter = new AllExceptionsFilter(
      { error } as never,
      { get: () => ({ requestId: 'request-400' }) } as never,
    );
    const { host } = createHost();

    filter.catch(
      new AppError({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Dữ liệu không hợp lệ.',
        status: HttpStatus.BAD_REQUEST,
      }),
      host,
    );

    expect(error).not.toHaveBeenCalled();
  });
});
