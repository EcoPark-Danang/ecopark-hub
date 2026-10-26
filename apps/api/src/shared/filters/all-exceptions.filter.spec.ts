import {
  BadRequestException,
  HttpStatus,
  Logger,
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
} {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const response = { status } as unknown as Response;
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;

  return { host, status, json };
}

describe('AllExceptionsFilter', () => {
  it('serializes AppError with details', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();

    filter.catch(
      new AppError({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Validation failed',
        status: HttpStatus.BAD_REQUEST,
        details: { field: 'name' },
      }),
      host,
    );

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Validation failed',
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
        message: 'Database is unavailable',
        details: { database: 'down' },
      },
    });
  });

  it('maps an array HttpException message to a single message', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();

    filter.catch(new BadRequestException(['name: Required']), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: 'name: Required',
      },
    });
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
        message: 'Validation failed',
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
        message: 'The requested record was not found.',
      },
    });
  });

  it('hides unknown error details', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    filter.catch(new Error('database password leaked'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.INTERNAL_SERVER_ERROR,
        message: 'Internal server error',
      },
    });
  });
});
