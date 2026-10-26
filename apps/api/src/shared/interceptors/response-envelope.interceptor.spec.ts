import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import 'reflect-metadata';
import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { envelope, isEnveloped } from '../dto/api-response.js';
import { ResponseEnvelopeInterceptor } from './response-envelope.interceptor.js';
import { SKIP_ENVELOPE } from './skip-envelope.decorator.js';

type ContextOptions = {
  statusCode?: number;
  handler?: () => void;
  path?: string;
};

function createContext({
  statusCode = 200,
  handler = () => undefined,
  path = '/api/health',
}: ContextOptions = {}): ExecutionContext {
  const response = { statusCode };
  const request = { path };

  return {
    getHandler: () => handler,
    getClass: () => class TestController {},
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

function createNext<T>(value: T): CallHandler<T> {
  return { handle: () => of(value) };
}

describe('ResponseEnvelopeInterceptor', () => {
  it('wraps raw controller data in the standard envelope', async () => {
    const interceptor = new ResponseEnvelopeInterceptor(new Reflector());

    const result = await firstValueFrom(
      interceptor.intercept(createContext(), createNext({ id: 1 })),
    );

    expect(result).toMatchObject({ data: { id: 1 } });
    expect(isEnveloped(result)).toBe(true);
  });

  it('preserves an existing envelope', async () => {
    const interceptor = new ResponseEnvelopeInterceptor(new Reflector());
    const payload = envelope([{ id: 1 }], {
      pagination: {
        type: 'offset',
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
      },
    });

    const result = await firstValueFrom(
      interceptor.intercept(createContext(), createNext(payload)),
    );

    expect(result).toBe(payload);
  });

  it('does not wrap a 204 response', async () => {
    const interceptor = new ResponseEnvelopeInterceptor(new Reflector());

    const result = await firstValueFrom(
      interceptor.intercept(
        createContext({ statusCode: 204 }),
        createNext(undefined),
      ),
    );

    expect(result).toBeUndefined();
    expect(isEnveloped(result)).toBe(false);
  });

  it('does not wrap a handler marked with @SkipEnvelope()', async () => {
    const interceptor = new ResponseEnvelopeInterceptor(new Reflector());
    const handler = () => undefined;
    Reflect.defineMetadata(SKIP_ENVELOPE, true, handler);

    const result = await firstValueFrom(
      interceptor.intercept(createContext({ handler }), createNext({ id: 1 })),
    );

    expect(result).toEqual({ id: 1 });
    expect(isEnveloped(result)).toBe(false);
  });

  it('does not wrap Swagger document paths', async () => {
    const interceptor = new ResponseEnvelopeInterceptor(new Reflector());

    const result = await firstValueFrom(
      interceptor.intercept(
        createContext({ path: '/api/docs-json' }),
        createNext({ openapi: '3.0.0' }),
      ),
    );

    expect(result).toEqual({ openapi: '3.0.0' });
    expect(isEnveloped(result)).toBe(false);
  });
});
