import { ApiResponse } from '@nestjs/swagger';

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
