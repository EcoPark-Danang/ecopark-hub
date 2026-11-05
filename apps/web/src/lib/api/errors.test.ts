import { describe, expect, it } from 'vitest';

import { ApiError, parseApiErrorPayload, toApiError } from './errors';

describe('parseApiErrorPayload', () => {
  it('extracts a normalized error envelope', () => {
    expect(
      parseApiErrorPayload({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: { issues: [{ path: 'email', message: 'Invalid' }] },
        },
      }),
    ).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details: { issues: [{ path: 'email', message: 'Invalid' }] },
    });
  });

  it('rejects malformed envelopes', () => {
    expect(parseApiErrorPayload(null)).toBeNull();
    expect(parseApiErrorPayload({ error: {} })).toBeNull();
    expect(parseApiErrorPayload({ message: 'nope' })).toBeNull();
  });
});

describe('toApiError', () => {
  it('uses the envelope status and message', async () => {
    const response = new Response(
      JSON.stringify({
        error: { code: 'UNAUTHORIZED', message: 'Unauthorized' },
      }),
      { status: 401 },
    );

    await expect(toApiError(response)).resolves.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Unauthorized',
    });
  });

  it('falls back for non-json responses', async () => {
    const response = new Response('upstream exploded', { status: 502 });
    const error = await toApiError(response);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(502);
    expect(error.code).toBe('INVALID_RESPONSE');
    expect(error.message).not.toContain('upstream exploded');
  });

  it('does not treat an unknown 401 code as invalid login credentials', async () => {
    const response = new Response(
      JSON.stringify({ error: { code: 'FUTURE_CODE', message: 'unknown' } }),
      { status: 401 },
    );

    await expect(toApiError(response)).resolves.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });
  });
});
