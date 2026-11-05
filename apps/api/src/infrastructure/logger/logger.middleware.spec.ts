import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import { LoggerContextStore } from './logger.context.js';
import { RequestContextMiddleware } from './logger.middleware.js';

function createRequest(headers: Record<string, string> = {}) {
  return { headers, method: 'GET', path: '/api/health' } as unknown as Request;
}

describe('RequestContextMiddleware', () => {
  it('preserves a safe incoming request ID and returns it in the response', () => {
    const store = new LoggerContextStore();
    const middleware = new RequestContextMiddleware(store);
    const setHeader = vi.fn();
    const next = vi.fn(() => {
      expect(store.get()).toMatchObject({ requestId: 'request-123' });
    });

    middleware.use(
      createRequest({ 'x-request-id': 'request-123' }),
      { setHeader } as unknown as Response,
      next,
    );

    expect(setHeader).toHaveBeenCalledWith('x-request-id', 'request-123');
    expect(next).toHaveBeenCalledOnce();
  });

  it('replaces an absent or unsafe request ID with a generated ID', () => {
    const store = new LoggerContextStore();
    const middleware = new RequestContextMiddleware(store);
    const setHeader = vi.fn();

    middleware.use(
      createRequest({ 'x-request-id': 'bad value\nwith-control-character' }),
      { setHeader } as unknown as Response,
      vi.fn(),
    );

    const requestId = setHeader.mock.calls[0]?.[1];
    expect(requestId).toEqual(expect.any(String));
    expect(requestId).not.toContain('\n');
  });
});
