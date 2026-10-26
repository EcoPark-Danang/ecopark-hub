import { NextResponse } from 'next/server';

import { ZodError } from 'zod';

import { ApiError, toErrorEnvelope } from './errors';

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Dữ liệu không hợp lệ.',
          details: {
            issues: error.issues.map((issue) => ({
              path: issue.path.map(String).join('.'),
              message: issue.message,
            })),
          },
        },
      },
      { status: 400 },
    );
  }

  if (error instanceof ApiError) {
    return NextResponse.json(toErrorEnvelope(error), {
      status: error.status,
    });
  }

  console.error(
    'Unhandled BFF error',
    error instanceof Error ? error.name : 'unknown',
  );

  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Đã xảy ra lỗi. Vui lòng thử lại sau.',
      },
    },
    { status: 500 },
  );
}
