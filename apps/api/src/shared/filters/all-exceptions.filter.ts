import {
  Catch,
  HttpException,
  HttpStatus,
  Inject,
  Optional,
} from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';

import type { Response } from 'express';
import { ZodError } from 'zod';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import { ApplicationLogger } from '@infrastructure/logger/application.logger.js';
import { LoggerContextStore } from '@infrastructure/logger/logger.context.js';

import { AppError } from '../errors/app-error.js';
import { ErrorCode } from '../errors/error-code.js';
import type { ErrorResponse } from '../errors/error-response.js';

type PrismaKnownRequestError = Error & {
  name: 'PrismaClientKnownRequestError';
  code: string;
  meta?: { target?: unknown };
};

type NormalizedError = {
  status: number;
  body: ErrorResponse;
};

const HTTP_STATUS_TO_ERROR_CODE: Record<number, ErrorCode> = {
  [HttpStatus.BAD_REQUEST]: ErrorCode.VALIDATION_ERROR,
  [HttpStatus.UNAUTHORIZED]: ErrorCode.UNAUTHORIZED,
  [HttpStatus.FORBIDDEN]: ErrorCode.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ErrorCode.NOT_FOUND,
  [HttpStatus.CONFLICT]: ErrorCode.CONFLICT,
  [HttpStatus.LOCKED]: ErrorCode.ACCOUNT_LOCKED,
  [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.RATE_LIMITED,
  [HttpStatus.BAD_GATEWAY]: ErrorCode.INVALID_RESPONSE,
  [HttpStatus.SERVICE_UNAVAILABLE]: ErrorCode.SERVICE_UNAVAILABLE,
  [HttpStatus.GATEWAY_TIMEOUT]: ErrorCode.TIMEOUT,
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(
    @Optional()
    @Inject(ApplicationLogger)
    private readonly logger?: Pick<ApplicationLogger, 'error'>,
    @Optional()
    @Inject(LoggerContextStore)
    private readonly requestContext?: LoggerContextStore,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    if (this.isUnexpected(exception)) {
      this.logger?.error(
        {
          error: exception,
          ...(this.requestContext?.get() ?? { requestId: 'unknown' }),
        },
        'Unhandled exception',
      );
    }
    const { status, body: normalizedBody } = this.normalize(exception);
    const response = host.switchToHttp().getResponse<Response>();
    const retryAfterSeconds =
      normalizedBody.error.details?.retryAfterSeconds ??
      (status === HttpStatus.TOO_MANY_REQUESTS
        ? parseRetryAfterSeconds(response.getHeader('Retry-After'))
        : undefined);
    const body: ErrorResponse =
      retryAfterSeconds === undefined ||
      normalizedBody.error.details?.retryAfterSeconds !== undefined
        ? normalizedBody
        : {
            error: {
              ...normalizedBody.error,
              details: {
                ...normalizedBody.error.details,
                retryAfterSeconds,
              },
            },
          };

    if (typeof retryAfterSeconds === 'number') {
      response.setHeader('Retry-After', String(Math.ceil(retryAfterSeconds)));
    }

    response.status(status).json(body);
  }

  private isUnexpected(exception: unknown): boolean {
    if (
      exception instanceof AppError ||
      exception instanceof ZodError ||
      exception instanceof HttpException
    ) {
      return false;
    }

    return !(
      isPrismaKnownRequestError(exception) &&
      ['P2002', 'P2025', 'P2003'].includes(exception.code)
    );
  }

  private normalize(exception: unknown): NormalizedError {
    if (exception instanceof AppError) {
      return {
        status: exception.status,
        body: {
          error: {
            code: exception.code,
            message: exception.message,
            ...(exception.details ? { details: exception.details } : {}),
          },
        },
      };
    }

    if (exception instanceof ZodError) {
      return {
        status: HttpStatus.BAD_REQUEST,
        body: {
          error: {
            code: ErrorCode.VALIDATION_ERROR,
            message: ERROR_CATALOG.VALIDATION_ERROR.message,
            details: {
              issues: exception.issues.map((issue) => ({
                path: issue.path.map(String).join('.'),
                message: issue.message,
              })),
            },
          },
        },
      };
    }

    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }

    if (isPrismaKnownRequestError(exception)) {
      return this.fromPrismaError(exception);
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        error: {
          code: ErrorCode.INTERNAL_SERVER_ERROR,
          message: ERROR_CATALOG.INTERNAL_SERVER_ERROR.message,
        },
      },
    };
  }

  private fromHttpException(exception: HttpException): NormalizedError {
    const status = exception.getStatus();
    const response = exception.getResponse();
    const code =
      HTTP_STATUS_TO_ERROR_CODE[status] ??
      (status >= HttpStatus.INTERNAL_SERVER_ERROR
        ? ErrorCode.INTERNAL_SERVER_ERROR
        : ErrorCode.VALIDATION_ERROR);

    const details = extractDetails(response);
    const definition = ERROR_CATALOG[code];

    return {
      status,
      body: {
        error: {
          code,
          message: definition.message,
          ...(details ? { details } : {}),
        },
      },
    };
  }

  private fromPrismaError(exception: PrismaKnownRequestError): NormalizedError {
    switch (exception.code) {
      case 'P2002':
        return {
          status: HttpStatus.CONFLICT,
          body: {
            error: {
              code: isTaxCodeConflict(exception)
                ? ErrorCode.TAX_CODE_TAKEN
                : ErrorCode.CONFLICT,
              message: isTaxCodeConflict(exception)
                ? ERROR_CATALOG.TAX_CODE_TAKEN.message
                : ERROR_CATALOG.CONFLICT.message,
            },
          },
        };
      case 'P2025':
        return {
          status: HttpStatus.NOT_FOUND,
          body: {
            error: {
              code: ErrorCode.NOT_FOUND,
              message: ERROR_CATALOG.NOT_FOUND.message,
            },
          },
        };
      case 'P2003':
        return {
          status: HttpStatus.CONFLICT,
          body: {
            error: {
              code: ErrorCode.CONFLICT,
              message: ERROR_CATALOG.CONFLICT.message,
            },
          },
        };
      default:
        this.logger?.error(
          {
            event: 'database.prisma.unmapped',
            errorCode: exception.code,
            error: exception,
          },
          'Unhandled Prisma error',
        );
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          body: {
            error: {
              code: ErrorCode.INTERNAL_SERVER_ERROR,
              message: ERROR_CATALOG.INTERNAL_SERVER_ERROR.message,
            },
          },
        };
    }
  }
}

function isTaxCodeConflict(error: PrismaKnownRequestError): boolean {
  const target = error.meta?.target;
  const text = Array.isArray(target) ? target.join(',') : String(target ?? '');
  return (
    text.includes('tax_code') || text.includes('businesses_tax_code_active_key')
  );
}

function parseRetryAfterSeconds(value: string | number | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const seconds = Number(rawValue);

  return Number.isFinite(seconds) && seconds >= 0
    ? Math.ceil(seconds)
    : undefined;
}

function isPrismaKnownRequestError(
  error: unknown,
): error is PrismaKnownRequestError {
  return (
    error instanceof Error &&
    error.name === 'PrismaClientKnownRequestError' &&
    'code' in error &&
    typeof (error as { code?: unknown }).code === 'string'
  );
}

function extractDetails(
  response: string | object,
): Record<string, unknown> | undefined {
  if (
    typeof response !== 'object' ||
    response === null ||
    !('details' in response)
  ) {
    return undefined;
  }

  const details = (response as { details?: unknown }).details;

  if (
    typeof details !== 'object' ||
    details === null ||
    Array.isArray(details)
  ) {
    return undefined;
  }

  return details as Record<string, unknown>;
}
