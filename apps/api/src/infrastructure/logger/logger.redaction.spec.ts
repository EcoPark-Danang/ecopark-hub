import { describe, expect, it } from 'vitest';

import {
  getLoggerRedactionPaths,
  redactLoggerValue,
} from './logger.redaction.js';

describe('logger redaction', () => {
  it('covers sensitive HTTP locations', () => {
    expect(getLoggerRedactionPaths()).toEqual(
      expect.arrayContaining([
        'req.headers.authorization',
        'req.headers.cookie',
        'req.body.password',
        'req.body.token',
        'req.body.invitationToken',
        'req.query.token',
        'idempotencyKey',
      ]),
    );
  });

  it('redacts nested sensitive fields and preserves safe fields', () => {
    expect(
      redactLoggerValue({
        requestId: 'request-123',
        password: 'secret',
        nested: {
          authorization: 'Bearer token',
          items: [{ resetToken: 'reset', value: 42 }],
          idempotencyKey: 'activation:secret',
        },
      }),
    ).toEqual({
      requestId: 'request-123',
      password: '[REDACTED]',
      nested: {
        authorization: '[REDACTED]',
        items: [{ resetToken: '[REDACTED]', value: 42 }],
        idempotencyKey: '[REDACTED]',
      },
    });
  });

  it('preserves safe error diagnostics while redacting error causes', () => {
    const error = new Error('request failed', {
      cause: { password: 'secret' },
    });

    expect(redactLoggerValue(error)).toMatchObject({
      name: 'Error',
      message: 'request failed',
      stack: expect.any(String),
      cause: { password: '[REDACTED]' },
    });
  });
});
