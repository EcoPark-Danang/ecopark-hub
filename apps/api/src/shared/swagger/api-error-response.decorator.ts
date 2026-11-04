import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import type { ErrorCode } from '../errors/error-code.js';

type ApiErrorResponseOptions = {
  status: number;
  description: string;
  code: ErrorCode;
  example?: Record<string, unknown>;
};

export function ApiErrorResponse({
  status,
  description,
  code,
  example,
}: ApiErrorResponseOptions): MethodDecorator & ClassDecorator {
  return ApiResponse({
    status,
    description,
    schema: {
      example: example ?? {
        error: {
          code,
          message: description,
        },
      },
      properties: {
        error: {
          type: 'object',
          properties: {
            code: { type: 'string', example: code },
            message: { type: 'string', example: description },
            details: { type: 'object' },
          },
          required: ['code', 'message'],
        },
      },
      required: ['error'],
      type: 'object',
    },
  });
}

export function ApiCommonErrorResponses(): ClassDecorator & MethodDecorator {
  const responses: Array<[number, ErrorCode]> = [
    [400, 'VALIDATION_ERROR'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [409, 'CONFLICT'],
    [423, 'ACCOUNT_LOCKED'],
    [429, 'RATE_LIMITED'],
    [500, 'INTERNAL_SERVER_ERROR'],
    [502, 'INVALID_RESPONSE'],
    [503, 'SERVICE_UNAVAILABLE'],
    [504, 'TIMEOUT'],
  ];

  return applyDecorators(
    ...responses.map(([status, code]) =>
      ApiErrorResponse({
        status,
        code,
        description: ERROR_CATALOG[code].message,
      }),
    ),
  );
}
