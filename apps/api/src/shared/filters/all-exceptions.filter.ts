import { Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';

import type { Response } from 'express';
import { ZodError } from 'zod';

import { AppError } from '../errors/app-error.js';
import { ErrorCode } from '../errors/error-code.js';
import type { ErrorResponse } from '../errors/error-response.js';

type PrismaKnownRequestError = Error & {
  name: 'PrismaClientKnownRequestError';
  code: string;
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
  [HttpStatus.SERVICE_UNAVAILABLE]: ErrorCode.SERVICE_UNAVAILABLE,
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const { status, body } = this.normalize(exception);
    const response = host.switchToHttp().getResponse<Response>();

    response.status(status).json(body);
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
            message: 'Validation failed',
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

    this.logger.error(
      'Unhandled exception',
      exception instanceof Error ? exception.stack : String(exception),
    );

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        error: {
          code: ErrorCode.INTERNAL_SERVER_ERROR,
          message: 'Internal server error',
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

    return {
      status,
      body: {
        error: {
          code,
          message: extractMessage(response, exception.message),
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
              code: ErrorCode.CONFLICT,
              message: 'A record with the same unique value already exists.',
            },
          },
        };
      case 'P2025':
        return {
          status: HttpStatus.NOT_FOUND,
          body: {
            error: {
              code: ErrorCode.NOT_FOUND,
              message: 'The requested record was not found.',
            },
          },
        };
      case 'P2003':
        return {
          status: HttpStatus.CONFLICT,
          body: {
            error: {
              code: ErrorCode.CONFLICT,
              message: 'The operation violates a related record constraint.',
            },
          },
        };
      default:
        this.logger.error(
          `Unhandled Prisma error ${exception.code}`,
          exception.stack,
        );
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          body: {
            error: {
              code: ErrorCode.INTERNAL_SERVER_ERROR,
              message: 'Internal server error',
            },
          },
        };
    }
  }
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

function extractMessage(response: string | object, fallback: string): string {
  if (typeof response === 'string') {
    return response;
  }

  if (Array.isArray(response)) {
    return response.every((item) => typeof item === 'string')
      ? response.join('; ')
      : fallback;
  }

  if (!('message' in response)) {
    return fallback;
  }

  const message = (response as { message?: unknown }).message;

  if (typeof message === 'string') {
    return message;
  }

  if (
    Array.isArray(message) &&
    message.every((item) => typeof item === 'string')
  ) {
    return message.join('; ');
  }

  return fallback;
}
