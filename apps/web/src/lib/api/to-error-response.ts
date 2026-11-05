import { NextResponse } from 'next/server';

import { ZodError } from 'zod';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import { ApiError, toErrorEnvelope } from './errors';

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: ERROR_CATALOG.VALIDATION_ERROR.message,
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
    const headers = new Headers();
    const retryAfterSeconds = error.details?.retryAfterSeconds;
    if (typeof retryAfterSeconds === 'number') {
      headers.set('Retry-After', String(Math.ceil(retryAfterSeconds)));
    }

    return NextResponse.json(toErrorEnvelope(error), {
      status: error.status,
      headers,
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
        message: ERROR_CATALOG.INTERNAL_SERVER_ERROR.message,
      },
    },
    { status: 500 },
  );
}
